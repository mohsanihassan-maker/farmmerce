import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { PrismaClient } from '@prisma/client';
import { createOrderRouter } from '../src/routes/orders';
import { createFulfilmentRouter } from '../src/routes/fulfilment';
import { AuthRequest } from '../src/middleware/authMiddleware';
import { lagosToday, deliveryDate, earliestDelivery } from '../src/utils/deliveryDates';

test('delivery dates use Lagos calendar days and respect product readiness',()=>{
    const now=new Date('2026-10-28T23:30:00Z');assert.equal(lagosToday(now),'2026-10-29');
    assert.throws(()=>deliveryDate('2026-10-28',false,now));assert.throws(()=>deliveryDate('2026-02-30',true));assert.throws(()=>deliveryDate('2026-11-02T10:00:00Z'));
    assert.equal(earliestDelivery([{availableFrom:new Date('2026-11-01')},{availableFrom:new Date('2026-11-04')}],'TOGETHER','2026-10-29'),'2026-11-04');
    assert.equal(earliestDelivery([{availableFrom:null},{availableFrom:new Date('2026-11-04')}],'SPLIT','2026-10-29'),'2026-10-29');
});

test('checkout persists delivery choices, allocates quantities safely and completes only all delivered items (rolled back)',{timeout:120000},async()=>{
    const prisma=new PrismaClient();const marker=`delivery-test-${Date.now()}`;
    const today=lagosToday();const laterValue=new Date(`${today}T00:00:00Z`);laterValue.setUTCDate(laterValue.getUTCDate()+3);const later=laterValue.toISOString().slice(0,10);
    try{
        await assert.rejects(prisma.$transaction(async tx=>{
            const user=(name:string,role:string)=>tx.user.create({data:{name,email:`${marker}-${name}@example.invalid`,password:'not-a-login-credential',role}});
            const buyer=await user('buyer','BUYER'),other=await user('other','BUYER'),supplier=await user('supplier','FARMER'),otherSupplier=await user('otherSupplier','FARMER'),admin=await user('admin','ADMIN');
            const ready=await tx.product.create({data:{name:`${marker} ready`,price:100,stock:20,unit:'kg',farmerId:supplier.id}});
            const future=await tx.product.create({data:{name:`${marker} future`,price:200,stock:20,unit:'bag',availableFrom:laterValue,farmerId:otherSupplier.id}});
            const identities:any={buyer,other,supplier,otherSupplier,admin};
            const auth:express.RequestHandler=(req:AuthRequest,res,next)=>{const account=identities[req.headers.authorization?.replace('Bearer ','')||''];if(!account)return void res.status(401).json({error:'Sign in required'});req.user={userId:account.id,role:account.role};next();};
            const db=new Proxy(tx,{get(target,key){if(key==='$transaction')return async(callback:any)=>callback(tx);return Reflect.get(target,key);}}) as unknown as PrismaClient;
            const app=express();app.use(express.json());app.use('/orders',auth,createOrderRouter(db));app.use('/fulfilment',createFulfilmentRouter(db,auth));const server=app.listen(0,'127.0.0.1');await once(server,'listening');
            const base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;
            const call=async(path:string,who?:string,method='GET',body?:any)=>{const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(who?{Authorization:`Bearer ${who}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:response.status,body:await response.json()};};
            const input={items:[{productId:ready.id,quantity:2},{productId:future.id,quantity:2}],shippingAddress:'Test address',paymentMethod:'cod',deliveryDate:today,deliveryPreference:'SPLIT'};
            try{
                assert.equal((await call('/orders',undefined,'POST',input)).status,401);
                assert.equal((await call('/orders','buyer','POST',{...input,buyerId:other.id})).status,403);
                assert.equal((await call('/orders','buyer','POST',{...input,items:[{productId:ready.id,quantity:-1}]})).status,400);
                assert.equal((await call('/orders','buyer','POST',{...input,deliveryDate:'2026-02-30'})).status,400);
                assert.equal((await call('/orders','buyer','POST',{...input,deliveryPreference:'TOGETHER'})).status,409);
                assert.equal((await tx.product.findUniqueOrThrow({where:{id:ready.id}})).stock,20);
                const together=await call('/orders','buyer','POST',{...input,deliveryPreference:'TOGETHER',deliveryDate:later});assert.equal(together.status,201);assert.equal(together.body.deliveryPreference,'TOGETHER');assert.equal(together.body.deliveryDate.slice(0,10),later);
                const created=await call('/orders','buyer','POST',input);assert.equal(created.status,201);assert.equal(Number(created.body.totalAmount),600);assert.equal(created.body.buyerId,buyer.id);
                const id=created.body.id;const endpoint=`/fulfilment/orders/${id}`;
                assert.equal((await call(endpoint)).status,401);assert.equal((await call(endpoint,'other')).status,404);
                const availability=await call(`/fulfilment/availability?productIds=${ready.id},${future.id}`);assert.equal(availability.status,200);assert.equal(availability.body.products.find((p:any)=>p.id===future.id).availableFrom.slice(0,10),later);
                const plan=(await call(endpoint,'admin')).body;const first=plan.items.find((item:any)=>item.product.id===ready.id),second=plan.items.find((item:any)=>item.product.id===future.id);
                const supplied=(await call(endpoint,'supplier')).body;assert.equal(supplied.items.length,1);assert.equal(supplied.items[0].product.id,ready.id);
                assert.equal((await call(endpoint+'/deliveries','buyer','POST',{scheduledDate:today,items:[{orderItemId:first.id,quantity:1}]})).status,403);
                assert.equal((await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:second.id,quantity:2}]})).status,409);
                const scheduled=await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:first.id,quantity:1}],timeWindow:'10am–2pm'});assert.equal(scheduled.status,201);
                const status=(deliveryId:string,value:string,expectedStatus:string)=>call(`${endpoint}/deliveries/${deliveryId}/status`,'admin','PATCH',{status:value,expectedStatus});
                assert.equal((await status(scheduled.body.id,'CANCELLED','SCHEDULED')).status,200);
                const replacement=await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:first.id,quantity:2}]});assert.equal(replacement.status,201);
                assert.equal((await call(`/orders/${id}/status`,'admin','PUT',{status:'CONFIRMED'})).status,200);
                assert.equal((await call(`/orders/${id}/status`,'admin','PUT',{status:'DELIVERED'})).status,409);
                assert.equal((await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:first.id,quantity:1}]})).status,409);
                assert.equal((await status(replacement.body.id,'DELIVERED','SCHEDULED')).status,400);
                assert.equal((await status(replacement.body.id,'DISPATCHED','SCHEDULED')).status,200);assert.equal((await status(replacement.body.id,'DELIVERED','DISPATCHED')).status,200);
                assert.notEqual((await tx.order.findUniqueOrThrow({where:{id}})).status,'DELIVERED');
                assert.equal((await call(`/fulfilment/products/${future.id}/availability`,'supplier','PATCH',{availableFrom:null})).status,404);
                assert.equal((await call(`/fulfilment/products/${future.id}/availability`,'admin','PATCH',{availableFrom:null})).status,200);
                const last=await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:second.id,quantity:2}]});assert.equal(last.status,201);
                assert.equal((await status(last.body.id,'DISPATCHED','SCHEDULED')).status,200);assert.equal((await status(last.body.id,'DELIVERED','DISPATCHED')).status,200);
                assert.equal((await tx.order.findUniqueOrThrow({where:{id}})).status,'DELIVERED');assert.ok(await tx.notification.count({where:{userId:buyer.id}})>0);
                assert.equal((await call(endpoint+'/deliveries','admin','POST',{scheduledDate:today,items:[{orderItemId:first.id,quantity:1}]})).status,409);
                const togetherPlan=(await call(`/fulfilment/orders/${together.body.id}`,'admin')).body;
                assert.equal((await call(`/fulfilment/orders/${together.body.id}/deliveries`,'admin','POST',{scheduledDate:later,items:[{orderItemId:togetherPlan.items[0].id,quantity:1}]})).status,409);
                const all=await call(`/fulfilment/orders/${together.body.id}/deliveries`,'admin','POST',{scheduledDate:later,items:togetherPlan.items.map((item:any)=>({orderItemId:item.id,quantity:item.quantity}))});assert.equal(all.status,201);
                assert.equal((await call(`/fulfilment/orders/${together.body.id}/deliveries/${all.body.id}/status`,'admin','PATCH',{status:'DISPATCHED',expectedStatus:'SCHEDULED'})).status,409);
                const insufficient=await call('/orders','buyer','POST',{...input,items:[{productId:ready.id,quantity:999}]});assert.equal(insufficient.status,409);
            }finally{await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
            throw new Error('DELIVERY_TEST_ROLLBACK');
        },{timeout:90000,maxWait:10000}),/DELIVERY_TEST_ROLLBACK/);
        assert.equal(await prisma.user.count({where:{email:{startsWith:marker}}}),0);
        assert.equal(await prisma.product.count({where:{name:{startsWith:marker}}}),0);
    }finally{await prisma.$disconnect();}
});
