import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { PrismaClient } from '@prisma/client';
import { createTraceRouter } from '../src/routes/trace';
import { AuthRequest } from '../src/middleware/authMiddleware';
import { batchInput, eventInput, publicBatch } from '../src/utils/traceability';

const valid = { productId: 1, originName: 'Test source', originArea: 'Test region', harvestDate: '2025-01-01', quantity: '5.125', unit: 'kg' };
test('validates trace data and redacts private audit identifiers', () => {
    assert.equal(batchInput(valid).quantity, 5.125);
    for (const quantity of ['-1','0','NaN','Infinity','1.0001']) assert.throws(() => batchInput({ ...valid, quantity }));
    assert.throws(() => batchInput({ ...valid, harvestDate: '2025-02-30' }));
    assert.throws(() => batchInput({ ...valid, bestBefore: '2024-12-31' }));
    assert.throws(() => batchInput({ ...valid, harvestDate: '2999-01-01' }));
    assert.throws(() => eventInput({ stage: 'CORRECTION', occurredAt: '2025-01-02T10:00:00Z', location: 'Test' }));
    assert.throws(() => eventInput({ stage: 'VERIFIED_ORGANIC', occurredAt: '2025-01-02T10:00:00Z', location: 'Test' }));
    const publicRecord = publicBatch({ id:'batch', createdBy:33, events:[{ id:'event', actorId:33, actorRole:'ADMIN', note:'A public note' }] });
    assert.equal(publicRecord.events[0].recordedBy, 'Farmmerce team');
    assert.equal('actorId' in publicRecord.events[0], false);
    assert.equal('createdBy' in publicRecord, false);
});

test('batch lifecycle, ownership, privacy and immutable corrections against real storage (rolled back)', {timeout:90000}, async () => {
    const prisma = new PrismaClient();
    const marker = `trace-test-${Date.now()}`;
    try {
        await assert.rejects(prisma.$transaction(async tx => {
            const owner=await tx.user.create({data:{email:`${marker}-owner@example.invalid`,password:'not-a-login-credential',name:'Trace test supplier',role:'FARMER'}});
            const other=await tx.user.create({data:{email:`${marker}-other@example.invalid`,password:'not-a-login-credential',name:'Other trace test supplier',role:'FARMER'}});
            const buyer=await tx.user.create({data:{email:`${marker}-buyer@example.invalid`,password:'not-a-login-credential',name:'Trace test buyer',role:'BUYER'}});
            const admin=await tx.user.create({data:{email:`${marker}-admin@example.invalid`,password:'not-a-login-credential',name:'Trace test admin',role:'ADMIN'}});
            const product=await tx.product.create({data:{name:`${marker} — not for sale`,price:1,unit:'kg',stock:0,farmerId:owner.id}});
            const identities:any={owner,other,buyer,admin};
            const auth:express.RequestHandler=(req:AuthRequest,res,next)=>{const user=identities[req.headers.authorization?.replace('Bearer ','')||''];if(!user)return void res.status(401).json({error:'Authentication required'});req.user={userId:user.id,role:'ADMIN'};next();};
            const db=new Proxy(tx,{get(target,key){if(key==='$transaction')return async(callback:any)=>callback(tx);return Reflect.get(target,key);}}) as unknown as PrismaClient;
            const app=express();app.use(express.json());app.use('/trace',createTraceRouter(db,auth));
            const server=app.listen(0,'127.0.0.1');await once(server,'listening');
            const address=server.address() as {port:number};const base=`http://127.0.0.1:${address.port}/trace`;
            const call=async(path:string,method='GET',body?:any,who?:string)=>{const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(who?{Authorization:`Bearer ${who}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:response.status,body:response.headers.get('content-type')?.includes('application/json')?await response.json():await response.text()};};
            try {
                const input={...valid,productId:product.id,actorId:admin.id,actorRole:'ADMIN',publishedAt:new Date().toISOString()};
                assert.equal((await call('/batches','POST',input)).status,401);
                assert.equal((await call('/batches','POST',input,'buyer')).status,403);
                assert.equal((await call('/batches','POST',input,'other')).status,404);
                const created=await call('/batches','POST',input,'owner');assert.equal(created.status,201);
                const batch=created.body;assert.equal(batch.publishedAt,null);assert.equal(batch.createdBy,owner.id);assert.equal(batch.events[0].actorRole,'FARMER');
                assert.equal((await call(`/batches/${batch.id}`)).status,404);
                assert.equal((await call(`/batches/${batch.id}`,'PATCH',{...input,originArea:'Corrected test region'},'owner')).status,200);
                assert.equal((await call(`/batches/${batch.id}/publish`,'POST',{},'other')).status,404);
                const otherProducts=await call('/manage/products','GET',undefined,'other');assert.equal(otherProducts.body.some((p:any)=>p.id===product.id),false);
                const initial=await call(`/${product.traceabilityId}`);assert.equal(initial.body.batches.length,0);assert.deepEqual(initial.body.journey,[]);assert.equal('co2Saved' in initial.body,false);
                assert.equal((await call(`/batches/${batch.id}/events`,'POST',{stage:'PACKED',occurredAt:'2999-01-01T10:00:00Z',location:'Test packing point'},'owner')).status,400);
                assert.equal((await call(`/batches/${batch.id}/events`,'POST',{stage:'PACKED',occurredAt:'2024-01-01T10:00:00Z',location:'Test'},'owner')).status,400);
                const event=await call(`/batches/${batch.id}/events`,'POST',{stage:'PACKED',occurredAt:'2025-01-02T10:00:00Z',location:'Test packing point',note:'Packed into labelled crates',actorId:admin.id,actorRole:'ADMIN'},'owner');assert.equal(event.status,201);assert.equal(event.body.actorId,owner.id);
                assert.equal((await call(`/batches/${batch.id}/publish`,'POST',{},'owner')).status,200);
                assert.equal((await call(`/batches/${batch.id}/publish`,'POST',{},'owner')).status,200);
                assert.equal(await tx.traceEvent.count({where:{batchId:batch.id,stage:'PUBLISHED'}}),1);
                assert.equal((await call(`/batches/${batch.id}`,'PATCH',{...input,originArea:'Attempt after publication'},'owner')).status,409);
                const publicResult=await call(`/batches/${batch.code}`);assert.equal(publicResult.status,200);assert.equal(publicResult.body.batch.code,batch.code);assert.equal(publicResult.body.batch.originArea,'Corrected test region');
                assert.equal('actorId' in publicResult.body.batch.events[0],false);assert.equal('createdBy' in publicResult.body.batch,false);assert.equal('email' in publicResult.body.farm,false);
                assert.equal((await call(`/batches/${batch.id}/status`,'PATCH',{status:'ON_HOLD',note:'Investigating handling condition'},'owner')).status,200);
                assert.equal((await call(`/batches/${batch.id}`)).body.batch.status,'ON_HOLD');
                assert.equal((await call(`/batches/${batch.id}/status`,'PATCH',{status:'WITHDRAWN',note:'This test batch is withdrawn'},'admin')).status,200);
                assert.equal((await call(`/batches/${batch.id}/status`,'PATCH',{status:'ACTIVE',note:'Try to reopen'},'owner')).status,409);
                assert.equal((await call(`/batches/${batch.id}/events`,'POST',{stage:'DISPATCHED',occurredAt:'2025-01-03T10:00:00Z',location:'Test'},'owner')).status,409);
                assert.equal((await call(`/batches/${batch.id}/events`,'POST',{stage:'CORRECTION',occurredAt:'2025-01-03T10:00:00Z',location:'Test',note:'Correction to the earlier handling note'},'owner')).status,201);
                const final=await call(`/batches/${batch.id}`);assert.equal(final.body.batch.status,'WITHDRAWN');assert.ok(final.body.batch.events.some((e:any)=>e.id===event.body.id));assert.ok(final.body.batch.events.some((e:any)=>e.stage==='CORRECTION'));
                assert.equal((await call(`/batches/${batch.id}`,'DELETE',undefined,'owner')).status,404);
            } finally { await new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve())); }
            throw new Error('TRACE_TEST_ROLLBACK');
        },{timeout:60000,maxWait:10000}), /TRACE_TEST_ROLLBACK/);
        assert.equal(await prisma.user.count({where:{email:{startsWith:marker}}}),0);
        assert.equal(await prisma.product.count({where:{name:{startsWith:marker}}}),0);
    } finally {await prisma.$disconnect();}
});
