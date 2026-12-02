import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, Package, Search, Shield, AlertCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductImage from '../components/ProductImage';
import { API_URL } from '../config';
import type { PublicTraceRecord } from '../types/traceability';
import { TRACE_STAGES, traceDate } from '../types/traceability';

export default function TracePage() {
  const {id,batchId}=useParams();
  const navigate=useNavigate();
  const [record,setRecord]=useState<PublicTraceRecord|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [code,setCode]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    setRecord(null);setError('');
    if(!id&&!batchId) {setLoading(false);return;}
    const controller=new AbortController(); let active=true;
    setLoading(true);
    fetch(`${API_URL}/trace/${batchId?`batches/${encodeURIComponent(batchId)}`:encodeURIComponent(id!)}`,{signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok) throw new Error(data.error||'Record not available.');return data;})
      .then(data=>{if(active)setRecord(data);})
      .catch(reason=>{if(active)setError(reason.name==='AbortError'?'The request timed out. Please try again.':reason.message||'Could not load this record.');})
      .finally(()=>{if(active)setLoading(false);});
    const timer=window.setTimeout(()=>controller.abort(),12000);
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
  },[id,batchId,retry]);
  const batch=record?.batch;
  const batches=record?.batches||[];
  const submit=(event:React.FormEvent)=>{event.preventDefault();const value=code.trim();if(value)navigate(value.toUpperCase().startsWith('FM-')?`/trace/batch/${encodeURIComponent(value.toUpperCase())}`:`/trace/${encodeURIComponent(value)}`);};
  return <div className="trace-public-page"><Navbar/><main className="trace-public-main">
    <Link to="/market" className="trace-back"><ArrowLeft size={15}/>Back to marketplace</Link>
    <div className="trace-public-heading"><p className="brand-kicker">From the source, on the record</p><h1>Know your <em>harvest.</em></h1><p>Scan a batch label or enter its code to explore the source and handling history recorded by the supplier or Farmmerce team.</p></div>
    <form className="trace-lookup" onSubmit={submit}><Search size={19}/><label className="sr-only" htmlFor="trace-code">Batch or product code</label><input id="trace-code" value={code} onChange={event=>setCode(event.target.value)} placeholder="Enter a batch or product code (e.g. FM-2026-OFADA01)" required maxLength={100}/><button type="submit" aria-label="Look up source record"><ArrowRight size={20}/></button></form>
    <div className="flex flex-wrap items-center gap-2 mb-8 text-xs text-[#5d6b5e]">
      <span className="font-bold uppercase tracking-wider text-[10px] text-[#51634a]">Inspect sample record:</span>
      {[
        ['FM-2026-OFADA01', 'Ofada Rice Batch (FM-2026-OFADA01)'],
        ['FM-2026-ROMA02', 'Jos Roma Tomatoes Batch (FM-2026-ROMA02)'],
        ['FM-PROD-OFADA', 'Product Source Listing (FM-PROD-OFADA)']
      ].map(([sampleCode, label]) => (
        <button
          key={sampleCode}
          type="button"
          onClick={() => {
            setCode(sampleCode);
            navigate(sampleCode.startsWith('FM-2026-') ? `/trace/batch/${sampleCode}` : `/trace/${sampleCode}`);
          }}
          className="px-3 py-1.5 rounded bg-[#eaf0e0] hover:bg-[#173f32] text-[#173f32] hover:text-[#fffef9] border border-[#cdd8c1] font-semibold transition-colors cursor-pointer"
        >
          {label}
        </button>
      ))}
    </div>
    {loading&&<div className="trace-state" role="status">Finding the source record…</div>}
    {error&&<div className="trace-state trace-error" role="alert"><AlertCircle/><h2>Record not available</h2><p>{error}</p><button onClick={()=>setRetry(value=>value+1)}>Try again</button><p>Check the code with your supplier. Unpublished records are private.</p></div>}
    {record&&<>
      <section className="trace-product-summary"><ProductImage src={record.imageUrl||undefined} alt={record.productName}/><div><p className="brand-kicker">{record.category||'Marketplace product'}</p><h2>{record.productName}</h2><p>Sold by {record.farm.name}</p>{record.farm.location&&<p><MapPin size={14}/>{record.farm.location}</p>}<small>Product reference: {record.traceabilityId}</small></div></section>
      {batch?<>
        <section className={`trace-batch-banner ${batch.status.toLowerCase()}`}><div><span className="brand-kicker">Batch record</span><h2>{batch.code}</h2></div><span className="trace-status">{batch.status==='ACTIVE'?'Active record':batch.status==='ON_HOLD'?'On hold':'Withdrawn'}</span></section>
        {batch.status!=='ACTIVE'&&<div className="trace-caution" role="status"><AlertCircle size={19}/><p>{batch.status==='WITHDRAWN'?'The supplier or Farmmerce team has withdrawn this batch. Contact your seller before using or accepting items from it.':'This batch is on hold. Contact your seller for clarification before accepting it.'}</p></div>}
        {batch.events.some(event=>event.stage==='CORRECTION')&&<p className="trace-caution">This batch has correction notes. Read the recorded history for changes to earlier declarations.</p>}
        <section className="trace-facts"><div><span>Declared farm / source</span><strong>{batch.originName}</strong></div><div><span>Origin area</span><strong>{batch.originArea}</strong></div><div><span>Harvest / production date</span><strong>{traceDate(batch.harvestDate)}</strong></div><div><span>Batch quantity</span><strong>{batch.quantity===null?'Not recorded':`${Number(batch.quantity).toLocaleString()} ${batch.unit}`}</strong></div><div><span>Best-before date, if supplied</span><strong>{traceDate(batch.bestBefore)}</strong></div><div><span>First published</span><strong>{traceDate(batch.publishedAt)}</strong></div></section>
        {batch.bestBefore&&new Date(`${batch.bestBefore.slice(0,10)}T23:59:59`).getTime()<Date.now()&&<p className="trace-caution">The reported best-before date has passed.</p>}
        <div className="trace-record-grid"><section><p className="brand-kicker">Recorded handling history</p><h2>The journey of this batch.</h2><ol className="trace-timeline">{batch.events.map(event=><li key={event.id}><span className="trace-event-dot"/><div><time>{traceDate(event.occurredAt,true)}</time><h3>{TRACE_STAGES[event.stage]||event.stage}</h3><p>{event.location}</p>{event.note&&<p className="trace-event-note">{event.note}</p>}<small>{event.recordedBy||'Supplier'} · logged {traceDate(event.recordedAt,true)}</small></div></li>)}</ol></section><aside className="trace-record-note"><Shield size={26} strokeWidth={1.2}/><h3>A record of what was reported.</h3><p>These details are supplied by the seller or Farmmerce team. A QR code identifies the record; it does not independently certify quality, organic status or food safety.</p><p>Corrections are added to the history. Existing batch events are kept.</p><QRCodeSVG value={`${window.location.origin}/trace/batch/${batch.id}`} size={112} level="M" marginSize={2}/><small>Share this batch record</small></aside></div>
      </>:<section className="trace-product-batches"><div className="brand-section-heading"><div><p className="brand-kicker">Published source records</p><h2>Choose the batch on your label.</h2></div></div>{batches.length?<div className="trace-batch-links">{batches.map(item=><Link to={`/trace/batch/${item.id}`} key={item.id}><Package size={22}/><div><strong>{item.code}</strong><p>{item.originName} · {item.originArea}</p><small>{traceDate(item.harvestDate)} · {item.status.replaceAll('_',' ').toLowerCase()}</small></div><ArrowRight size={19}/></Link>)}</div>:<div className="trace-state"><Package size={28}/><h3>No published batch records yet.</h3><p>The listing exists, but its supplier has not published a batch history. Ask for the batch code on your pack. We do not infer a harvest or handling journey.</p></div>}{Boolean(record.journey?.length)&&<details className="trace-legacy"><summary>Earlier product-level records</summary><p>These older records are attached to the product listing, not a specific batch.</p>{record.journey!.map((step,i)=><div key={i}><strong>{step.stage}</strong><span>{traceDate(step.date)} · {step.location}</span>{step.description&&<p>{step.description}</p>}</div>)}</details>}</section>}
    </>}
    {!record&&!loading&&!error&&<div className="trace-state"><Package size={30}/><h2>Every batch has its own story.</h2><p>Look for a Farmmerce batch code beginning FM- on your label. Product listings may have several batches; use your pack's code for the relevant record.</p></div>}
  </main><Footer/></div>;
}
