import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowUpRight, Plus, RefreshCw, Printer, Copy, Package, AlertCircle } from 'lucide-react';
import { api } from '../api';
import type { TraceProduct } from '../types/traceability';
import { TRACE_STAGES, traceDate } from '../types/traceability';

const handlingStages=['HARVESTED','RECEIVED','QUALITY_CHECKED','PACKED','STORED','DISPATCHED','AVAILABLE','CORRECTION'];
const localNow=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
async function readResponse(response:Response) {const value=await response.json();if(!response.ok)throw new Error(value.error||'The record could not be saved.');return value;}

export default function TraceabilityPanel({ sample }: { sample?: TraceProduct[] }) {
  const [products,setProducts]=useState<TraceProduct[]>(sample||[]);
  const [productId,setProductId]=useState(sample?.[0]?String(sample[0].id):'');
  const [batchId,setBatchId]=useState('');
  const [loading,setLoading]=useState(!sample);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [createOpen,setCreateOpen]=useState(false);
  const [editingDraft,setEditingDraft]=useState(false);
  const draftRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{if(createOpen)draftRef.current?.querySelector<HTMLInputElement>('input')?.focus();},[createOpen,editingDraft]);
  const product=products.find(item=>String(item.id)===productId);
  const batch=product?.traceBatches.find(item=>item.id===batchId)||product?.traceBatches[0];
  const publicLink=batch?`${window.location.origin}/trace/batch/${batch.id}`:'';
  const previewHost=['localhost','127.0.0.1'].includes(window.location.hostname);
  async function load(preferBatch?:string) {
    if(sample){if(preferBatch)setBatchId(preferBatch);return;}
    const data=await readResponse(await api.get('/trace/manage/products'));
    setProducts(data);setProductId(current=>data.some((p:TraceProduct)=>String(p.id)===current)?current:String(data[0]?.id||''));
    if(preferBatch)setBatchId(preferBatch);
  }
  useEffect(()=>{if(sample)return;let active=true;api.get('/trace/manage/products').then(readResponse).then(data=>{if(active){setProducts(data);setProductId(String(data[0]?.id||''));}}).catch(reason=>{if(active)setError(reason.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[sample]);
  async function run(key:string,task:()=>Promise<any>,success:string) {
    if(busy)return;setBusy(key);setError('');setMessage('');
    try {const result=await task();await load(key==='create'?result.id:undefined);setMessage(success);return true;} catch(reason){setError((reason as Error).message);return false;} finally{setBusy('');}
  }
  async function createBatch(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();const form=event.currentTarget;const fields=Object.fromEntries(new FormData(form));
    if(sample&&product){
      const newId=editingDraft&&batch?batch.id:`FM-2026-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
      const nextBatch={
        id:newId,code:newId,originName:String(fields.originName||'Sample Farm'),originArea:String(fields.originArea||'Ogun State'),
        harvestDate:fields.harvestDate?new Date(String(fields.harvestDate)).toISOString():new Date().toISOString(),
        bestBefore:fields.bestBefore?new Date(String(fields.bestBefore)).toISOString():null,
        quantity:fields.quantity?Number(fields.quantity):250,unit:String(fields.unit||product.unit||'kg'),
        status:'ACTIVE' as const,publishedAt:null,createdAt:new Date().toISOString(),
        events:[...(editingDraft&&batch?batch.events:[]),{id:`ev-${Date.now()}`,stage:editingDraft?'DRAFT_UPDATED':'BATCH_REGISTERED',occurredAt:new Date().toISOString(),recordedAt:new Date().toISOString(),location:String(fields.originArea||'Ogun State'),note:editingDraft?'Draft source details updated before publication.':'Source details recorded. This is a declaration, not independent certification.',actorRole:'FARMER'}]
      };
      setProducts(prev=>prev.map(p=>p.id!==product.id?p:{...p,traceBatches:editingDraft&&batch?p.traceBatches.map(b=>b.id===batch.id?nextBatch:b):[nextBatch,...p.traceBatches]}));
      setBatchId(newId);setCreateOpen(false);setEditingDraft(false);setMessage(editingDraft?'Draft updated. Review the source before publishing.':'Batch draft created. Review the details before publishing.');form.reset();return;
    }
    const values={...fields,productId:Number(productId)};
    const saved=await run(editingDraft?'edit':'create',()=> (editingDraft&&batch?api.patch(`/trace/batches/${batch.id}`,values):api.post('/trace/batches',values)).then(readResponse),editingDraft?'Draft updated. Review the source before publishing.':'Batch draft created. Review the details before publishing.');
    if(saved){setCreateOpen(false);setEditingDraft(false);form.reset();}
  }
  async function addEvent(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!batch)return;const form=event.currentTarget;const fields=Object.fromEntries(new FormData(form));
    if(sample&&product){
      const ev={id:`ev-${Date.now()}`,stage:String(fields.stage||'RECEIVED'),occurredAt:new Date(String(fields.occurredAt||new Date())).toISOString(),recordedAt:new Date().toISOString(),location:String(fields.location||'Fulfilment hub'),note:fields.note?String(fields.note):null,actorRole:'FARMER'};
      setProducts(prev=>prev.map(p=>p.id!==product.id?p:{...p,traceBatches:p.traceBatches.map(b=>b.id!==batch.id?b:{...b,events:[...b.events,ev]})}));
      setMessage('Handling record added. Earlier events have been preserved.');form.reset();return;
    }
    if(await run('event',()=>api.post(`/trace/batches/${batch.id}/events`,{...fields,occurredAt:new Date(String(fields.occurredAt)).toISOString()}).then(readResponse),'Handling record added. Earlier events have been preserved.'))form.reset();
  }
  async function changeStatus(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!batch)return;const form=event.currentTarget;const fields=Object.fromEntries(new FormData(form));
    if(sample&&product){
      const nextStatus=String(fields.status||'ON_HOLD') as 'ACTIVE'|'ON_HOLD'|'WITHDRAWN';
      const ev={id:`ev-${Date.now()}`,stage:nextStatus==='ON_HOLD'?'ON_HOLD':nextStatus==='WITHDRAWN'?'WITHDRAWN':'RELEASED',occurredAt:new Date().toISOString(),recordedAt:new Date().toISOString(),location:batch.originArea,note:String(fields.note||'Status updated'),actorRole:'FARMER'};
      setProducts(prev=>prev.map(p=>p.id!==product.id?p:{...p,traceBatches:p.traceBatches.map(b=>b.id!==batch.id?b:{...b,status:nextStatus,events:[...b.events,ev]})}));
      setMessage('Batch status updated and recorded in its history.');form.reset();return;
    }
    if(await run('status',()=>api.patch(`/trace/batches/${batch.id}/status`,fields).then(readResponse),'Batch status updated and recorded in its history.'))form.reset();
  }
  return <div className="trace-manager">
    <div className="trace-manager-heading"><div><p className="brand-kicker">Source, batch & handling records</p><h2>Traceability workspace</h2><p>Create a source record for each physical batch, then record its handling journey.</p></div><button disabled={Boolean(busy)} onClick={()=>run('refresh',()=>Promise.resolve(null),'Records refreshed.')}><RefreshCw size={15}/>Refresh</button></div>
    {error&&<div className="trace-feedback trace-error" role="alert"><AlertCircle size={18}/>{error}</div>}{message&&<p className="trace-feedback" role="status">{message}</p>}
    {loading?<div className="trace-state">Loading your products and records…</div>:products.length===0?<div className="trace-state"><Package/><h3>No products available to trace yet.</h3><p>Add a product listing first. Suppliers see their own products; admins see the platform catalogue.</p></div>:<>
      <div className="trace-product-select"><label htmlFor="trace-product">Product to manage</label><select id="trace-product" value={productId} onChange={event=>{setProductId(event.target.value);setBatchId('');setCreateOpen(false);setEditingDraft(false);setError('');setMessage('');}}>{products.map(item=><option key={item.id} value={item.id}>{item.name} — {item.farmer.name}</option>)}</select><button onClick={()=>{setEditingDraft(false);setCreateOpen(!createOpen);}} aria-expanded={createOpen}><Plus size={16}/>{createOpen?'Close draft form':'Register a batch'}</button></div>
      {createOpen&&<form ref={draftRef} key={editingDraft?`edit-${batch?.id}`:`new-${productId}`} className="trace-editor" onSubmit={createBatch}><div><p className="brand-kicker">Step 1 · Register the source</p><h3>{editingDraft?'Correct your private draft.':'A batch, not the whole listing.'}</h3><p>Use one record for a single harvest, production run or received consignment. The batch starts as a private draft.</p></div><div className="trace-form-grid"><label>Farm / source name<input name="originName" defaultValue={editingDraft?batch?.originName:''} required maxLength={160} placeholder="The actual farm or source"/></label><label>Origin area<input name="originArea" defaultValue={editingDraft?batch?.originArea:''} required maxLength={160} placeholder="Community, town or region"/></label><label>Harvest / production date<input type="date" name="harvestDate" defaultValue={editingDraft?batch?.harvestDate?.slice(0,10)||'':''} max={new Date().toISOString().slice(0,10)}/></label><label>Best-before date, if supplied<input type="date" name="bestBefore" defaultValue={editingDraft?batch?.bestBefore?.slice(0,10)||'':''}/></label><label>Batch quantity, if known<input type="number" name="quantity" defaultValue={editingDraft?batch?.quantity??'':''} min="0.001" max="999999999" step="0.001"/></label><label>Unit<input name="unit" required maxLength={30} defaultValue={editingDraft?batch?.unit:product?.unit||'kg'}/></label></div><p className="trace-form-hint">Only record details you can substantiate. Use a general origin area, not a private home address.</p><button type="submit" disabled={Boolean(busy)}>{busy==='create'||busy==='edit'?'Saving…':editingDraft?'Save draft corrections':'Create private batch draft'}</button></form>}
      {product&&<div className="trace-management-grid"><aside className="trace-batch-sidebar"><p className="brand-kicker">{product.traceBatches.length} batch records</p>{product.traceBatches.length===0?<p>No batches registered. Start with “Register a batch”.</p>:product.traceBatches.map(item=><button key={item.id} className={batch?.id===item.id?'selected':''} onClick={()=>{setBatchId(item.id);setCreateOpen(false);setEditingDraft(false);setError('');setMessage('');}}><strong>{item.code}</strong><span>{item.originName}</span><small>{item.publishedAt?'Published':'Private draft'} · {item.status.replaceAll('_',' ').toLowerCase()}</small></button>)}<Link to={`/trace/${product.traceabilityId}`} target="_blank">Product source page <ArrowUpRight size={14}/></Link></aside>
      {batch?<div className="trace-batch-work"><div className="trace-work-heading"><div><p className="brand-kicker">{batch.publishedAt?'Published buyer record':'Private draft'}</p><h3>{batch.code}</h3></div><span className="trace-status">{batch.status.replaceAll('_',' ')}</span></div>
        <dl className="trace-facts"><div><dt>Source</dt><dd>{batch.originName}</dd></div><div><dt>Area</dt><dd>{batch.originArea}</dd></div><div><dt>Harvest / produced</dt><dd>{traceDate(batch.harvestDate)}</dd></div><div><dt>Quantity</dt><dd>{batch.quantity===null?'Not recorded':`${Number(batch.quantity).toLocaleString()} ${batch.unit}`}</dd></div></dl>
        {!batch.publishedAt?<section className="trace-publish">{batch.status!=='WITHDRAWN'&&<button className="trace-edit-draft" type="button" onClick={()=>{setEditingDraft(true);setCreateOpen(true);}}>Edit draft details</button>}<h4>Ready to share this source record?</h4><p>Publishing makes the source and handling history public. Later corrections are added to the history; withdrawn batches remain identifiable.</p><button disabled={Boolean(busy)} onClick={()=>{if(sample&&product){const now=new Date().toISOString();setProducts(prev=>prev.map(p=>p.id!==product.id?p:{...p,traceBatches:p.traceBatches.map(b=>b.id!==batch.id?b:{...b,publishedAt:now,events:[...b.events,{id:`ev-${Date.now()}`,stage:'PUBLISHED',occurredAt:now,recordedAt:now,location:b.originArea,note:'Batch record made available to buyers.',actorRole:'FARMER'}]})}));setMessage('Published. The buyer page and QR label are ready.');return;}run('publish',()=>api.post(`/trace/batches/${batch.id}/publish`,{}).then(readResponse),'Published. The buyer page and QR label are ready.');}}>{busy==='publish'?'Publishing…':'Publish buyer record'}</button></section>:<section className="trace-label-tools"><QRCodeSVG value={publicLink} size={108} level="M" marginSize={2}/><div><h4>Label this specific batch.</h4><p>{previewHost?'Local preview: use your live website before printing labels for customers.':'The code opens this batch’s public source record.'}</p><div><Link to={`/trace/batch/${batch.id}`} target="_blank">View buyer page <ArrowUpRight size={14}/></Link><button onClick={()=>window.print()}><Printer size={14}/>Print QR label</button><button onClick={async()=>{try{await navigator.clipboard.writeText(publicLink);setMessage('Batch link copied.');}catch{setError('Could not copy the link. Open the buyer page to copy its address.');}}}><Copy size={14}/>Copy link</button></div></div></section>}
        <form className="trace-editor" onSubmit={addEvent} key={`event-${batch.id}`}><div><p className="brand-kicker">Step 2 · Record handling</p><h3>Add to the batch history.</h3><p>Events cannot be edited or deleted here. Use a correction note to explain an earlier mistake.</p></div><div className="trace-form-grid"><label>Handling stage<select name="stage" defaultValue={batch.status==='WITHDRAWN'?'CORRECTION':'RECEIVED'}>{handlingStages.filter(stage=>batch.status!=='WITHDRAWN'||stage==='CORRECTION').map(stage=><option key={stage} value={stage}>{TRACE_STAGES[stage]}</option>)}</select></label><label>When it happened<input type="datetime-local" name="occurredAt" required defaultValue={localNow()} max={localNow()}/></label><label className="trace-wide">Public location<input name="location" required maxLength={160} placeholder="Farm, packing point or collection hub"/></label><label className="trace-wide">Handling / correction note<textarea name="note" rows={3} maxLength={1000} placeholder="Facts about this handling step. Do not include personal contact details."/></label></div><button type="submit" disabled={Boolean(busy)}>{busy==='event'?'Saving…':'Add handling record'}</button></form>
        {batch.status!=='WITHDRAWN'&&<form className="trace-status-form" onSubmit={changeStatus} key={`status-${batch.id}`}><h4>Batch status</h4><p>Use hold or withdrawal if there is an issue. Withdrawal cannot be reversed in this workspace.</p><div><label className="sr-only" htmlFor="batch-next-status">New batch status</label><select id="batch-next-status" name="status" defaultValue={batch.status==='ACTIVE'?'ON_HOLD':'ACTIVE'}>{['ACTIVE','ON_HOLD','WITHDRAWN'].filter(status=>status!==batch.status).map(status=><option key={status}>{status}</option>)}</select><label className="sr-only" htmlFor="batch-status-reason">Reason for status change</label><input id="batch-status-reason" name="note" required maxLength={1000} placeholder="Reason for the change"/><button disabled={Boolean(busy)}>Update status</button></div></form>}
        <section className="trace-work-timeline"><h3>Recorded history</h3><ol className="trace-timeline">{batch.events.map(item=><li key={item.id}><span className="trace-event-dot"/><div><time>{traceDate(item.occurredAt,true)}</time><h4>{TRACE_STAGES[item.stage]||item.stage}</h4><p>{item.location}</p>{item.note&&<p className="trace-event-note">{item.note}</p>}<small>{item.actorRole==='ADMIN'?'Farmmerce team':'Supplier'} · logged {traceDate(item.recordedAt,true)}</small></div></li>)}</ol></section>
        {batch.publishedAt&&<div className="trace-print-label"><h2>Farmmerce</h2><h3>{product.name}</h3><QRCodeSVG value={publicLink} size={180} level="M" marginSize={2}/><strong>{batch.code}</strong><p>{batch.originName} · {batch.originArea}</p><p>{batch.status.replaceAll('_',' ')} · Harvest / production: {traceDate(batch.harvestDate)}</p><small>Scan for recorded source and handling history. Supplier declaration; not independent certification.</small></div>}
      </div>:<div className="trace-state"><Package/><p>Register a batch to start recording the source and handling journey.</p></div>}</div>}
    </>}
  </div>;
}
