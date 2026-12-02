import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { PrismaClient } from '@prisma/client';
import { createWorkspaceRouter } from '../src/routes/workspace';
import { AuthRequest } from '../src/middleware/authMiddleware';

test('workspace scopes accounts, isolates supplier items, protects updates and preserves group privacy (rolled back)', {timeout:90000}, async () => {
    const prisma = new PrismaClient();
    const marker = `workspace-test-${Date.now()}`;
    try {
        await assert.rejects(prisma.$transaction(async tx => {
            const makeUser = (suffix: string, role: string) => tx.user.create({data:{name:`Sample ${suffix}`,email:`${marker}-${suffix}@example.invalid`,password:'not-a-login-credential',role}});
            const buyer = await makeUser('buyer','BUYER');
            const other = await makeUser('other','BUYER');
            const supplier = await makeUser('supplier','FARMER');
            const otherSupplier = await makeUser('other-supplier','FARMER');
            const admin = await makeUser('admin','ADMIN');
            const product = await tx.product.create({data:{name:`${marker} source A`,price:10,stock:4,unit:'kg',farmerId:supplier.id}});
            const second = await tx.product.create({data:{name:`${marker} source B`,price:20,stock:8,unit:'kg',farmerId:otherSupplier.id}});
            const order = await tx.order.create({data:{buyerId:buyer.id,totalAmount:70,status:'CONFIRMED',paymentMethod:'cod',items:{create:[{productId:product.id,quantity:3,price:10},{productId:second.id,quantity:2,price:20}]}}});
            const privateOrder = await tx.order.create({data:{buyerId:other.id,totalAmount:20,status:'DELIVERED',items:{create:[{productId:second.id,quantity:1,price:20}]}}});
            const deal = await tx.groupDeal.create({data:{title:'Sample group',productId:product.id,originalPrice:10,discountPrice:8,minParticipants:3}});
            const group = await tx.dealGroup.create({data:{dealId:deal.id,creatorId:buyer.id,expiresAt:new Date(Date.now()+86400000),members:{create:{userId:buyer.id}}}});
            const identities:any = {buyer,other,supplier,otherSupplier,admin};
            const auth:express.RequestHandler = (req:AuthRequest,res,next) => {const user=identities[req.headers.authorization?.replace('Bearer ','')||''];if(!user)return void res.status(401).json({error:'Sign in required'});req.user={userId:user.id,role:'ADMIN'};next();};
            const db = new Proxy(tx,{get(target,key){if(key==='$transaction')return async(callback:any)=>callback(tx);return Reflect.get(target,key);}}) as unknown as PrismaClient;
            const app=express();app.use(express.json());app.use('/workspace',createWorkspaceRouter(db,auth));
            const server=app.listen(0,'127.0.0.1');await once(server,'listening');
            const base=`http://127.0.0.1:${(server.address() as {port:number}).port}/workspace`;
            const call=async(path:string,who?:string,method='GET',body?:any)=>{const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(who?{Authorization:`Bearer ${who}`}:{})},...(body?{body:JSON.stringify({expectedTrackingNote:'',...body})}:{})});return {status:response.status,body:await response.json()};};
            try {
                assert.equal((await call('/summary')).status,401);
                const own=await call(`/orders?mode=admin&buyerId=${other.id}`,'buyer');assert.equal(own.status,200);assert.deepEqual(own.body.map((o:any)=>o.id),[order.id]);
                const personal=await call('/summary?mode=admin','buyer');assert.equal(personal.body.orderCount,1);assert.equal('userCount' in personal.body,false);assert.equal('missingSource' in personal.body,false);
                const adminPersonal=await call('/summary','admin');assert.equal(adminPersonal.body.orderCount,0);assert.equal('userCount' in adminPersonal.body,false);
                const all=await call('/summary?mode=admin','admin');assert.ok(all.body.userCount>=5);assert.ok(all.body.recordedOrderValue>=90);assert.ok(all.body.missingSource>=2);
                const supplied=await call('/orders?mode=supplier','supplier');assert.equal(supplied.body.length,1);assert.equal(supplied.body[0].totalAmount,30);assert.equal(supplied.body[0].items.length,1);assert.equal(supplied.body[0].items[0].product.id,product.id);assert.equal('password' in supplied.body[0].buyer,false);assert.equal('paymentMethod' in supplied.body[0],false);
                const supplierSummary=await call('/summary?mode=supplier','supplier');assert.equal(supplierSummary.body.productCount,1);assert.equal(supplierSummary.body.lowStock,1);assert.equal(supplierSummary.body.missingSource,1);assert.equal(supplierSummary.body.recentOrders[0].totalAmount,30);
                assert.equal((await call(`/orders/${order.id}`,'buyer','PATCH',{status:'DELIVERED',expectedStatus:'CONFIRMED',trackingNote:''})).status,403);
                assert.equal((await call(`/orders/${order.id}`,'supplier','PATCH',{status:'DELIVERED',expectedStatus:'CONFIRMED',trackingNote:''})).status,403);
                assert.equal((await call(`/orders/${order.id}`,'admin','PATCH',{status:'SHIPPED',expectedStatus:'CONFIRMED',trackingNote:''})).status,409);
                assert.equal((await call(`/orders/${order.id}`,'admin','PATCH',{status:'READY_FOR_PICKUP',expectedStatus:'CONFIRMED',trackingNote:'a'.repeat(1001)})).status,400);
                const saved=await call(`/orders/${order.id}`,'admin','PATCH',{status:'READY_FOR_PICKUP',expectedStatus:'CONFIRMED',trackingNote:'Packed and ready.'});assert.equal(saved.status,200);
                assert.equal((await tx.order.findUniqueOrThrow({where:{id:order.id}})).trackingNote,'Packed and ready.');
                assert.equal(await tx.notification.count({where:{userId:buyer.id}}),1);
                assert.equal((await call(`/orders/${order.id}`,'admin','PATCH',{status:'READY_FOR_PICKUP',expectedStatus:'READY_FOR_PICKUP',trackingNote:'Stale note edit'})).status,409);
                assert.equal((await call(`/orders/${order.id}`,'admin','PATCH',{status:'CANCELLED',expectedStatus:'CONFIRMED',trackingNote:''})).status,409);
                assert.equal((await call(`/orders/${privateOrder.id}`,'admin','PATCH',{status:'PENDING',expectedStatus:'DELIVERED',trackingNote:''})).status,409);
                const ownGroups=await call('/group-purchases','buyer');assert.equal(ownGroups.body.length,1);assert.equal(ownGroups.body[0].group.id,group.id);assert.equal(ownGroups.body[0].group._count.members,1);assert.equal('members' in ownGroups.body[0].group,false);
                assert.deepEqual((await call('/group-purchases?userId='+buyer.id,'other')).body,[]);
            } finally {await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
            throw new Error('WORKSPACE_TEST_ROLLBACK');
        },{timeout:60000,maxWait:10000}), /WORKSPACE_TEST_ROLLBACK/);
        assert.equal(await prisma.user.count({where:{email:{startsWith:marker}}}),0);
        assert.equal(await prisma.product.count({where:{name:{startsWith:marker}}}),0);
    } finally {await prisma.$disconnect();}
});
