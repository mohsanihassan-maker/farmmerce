import { useState } from 'react';
import { Search, Users, ArrowRight, X } from 'lucide-react';
import { api } from '../../api';
import { DataState } from './Overview';
import { useWorkspaceData, date } from './data';

interface Person { id: number; name: string; email: string; role: string; phone?: string; address?: string; createdAt: string; profile?: { farmName?: string; location?: string; bio?: string }; }
export default function PeoplePanel({ currentUserId, sample }: { currentUserId: number; sample?: Person[] }) {
  const state = useWorkspaceData<Person[]>('/admin/users', sample);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [selected, setSelected] = useState<Person | null>(null);
  const [nextRole, setNextRole] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [review, setReview] = useState(false);
  const people = (state.data || []).filter(person => `${person.name} ${person.email} ${person.profile?.farmName || ''}`.toLowerCase().includes(query.toLowerCase()) && (role === 'all' || person.role === role));
  const select = (person: Person) => {setSelected(person);setNextRole(person.role);setError('');setReview(false);};
  const save = async () => {
    if (!selected || sample) return;
    setBusy(true);setError('');
    try { const response = await api.put(`/admin/users/${selected.id}/role`,{role:nextRole});const body=await response.json();if(!response.ok)throw new Error(body.error || 'Role was not changed.');setSelected(null);setReview(false);state.retry(); }
    catch(err) {setError(err instanceof Error?err.message:'Role was not changed.');}
    finally {setBusy(false);}
  };
  return <div><div className="ws-page-intro ws-page-intro-small"><div><p className="ws-eyebrow">People behind the market</p><h2>Your community.</h2><p>Find customers, suppliers and the people running Farmmerce.</p></div></div><div className="ws-filters"><label className="ws-search"><Search size={17}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search name, email or farm" aria-label="Search people"/></label><label className="ws-select-label">Role<select value={role} onChange={event=>setRole(event.target.value)}><option value="all">All roles</option>{['BUYER','FARMER','DELIVERY','ADMIN'].map(value=><option key={value}>{value}</option>)}</select></label></div><DataState {...state}/>{selected && <section className="ws-panel ws-person-detail" aria-label={`Profile for ${selected.name}`}><div className="ws-section-top"><h3>{selected.name}</h3><button aria-label="Close profile" onClick={()=>setSelected(null)}><X size={18}/></button></div><dl><div><dt>Email</dt><dd>{selected.email}</dd></div><div><dt>Phone</dt><dd>{selected.phone || 'Not provided'}</dd></div><div><dt>Address</dt><dd>{selected.address || 'Not provided'}</dd></div><div><dt>Joined</dt><dd>{date(selected.createdAt)}</dd></div>{selected.profile?.farmName && <div><dt>Farm / business</dt><dd>{selected.profile.farmName} · {selected.profile.location || 'Area not provided'}</dd></div>}</dl><div className="ws-person-role"><label>Account role<select value={nextRole} onChange={event=>{setNextRole(event.target.value);setReview(false);}} disabled={busy || selected.id===currentUserId}>{['BUYER','FARMER','DELIVERY','ADMIN'].map(value=><option key={value}>{value}</option>)}</select></label>{selected.id===currentUserId ? <p>Your own administrator role is protected from changes here.</p> : review ? <div className="ws-confirm"><p>Change {selected.name} from {selected.role} to {nextRole}? {nextRole==='ADMIN'?'This grants access to platform administration and private customer information.':''}</p><button className="ws-primary" disabled={busy || !!sample} onClick={save}>{busy?'Saving…':sample?'Preview · saving disabled':'Confirm role change'}</button><button className="ws-secondary" disabled={busy} onClick={()=>setReview(false)}>Cancel</button></div> : <button className="ws-primary" disabled={nextRole===selected.role || !!sample} onClick={()=>setReview(true)}>Review role change<ArrowRight size={15}/></button>}{error && <p className="ws-form-error" role="alert">{error}</p>}</div></section>}{state.data && <><p className="ws-results">{people.length} people</p><div className="ws-panel ws-people-list">{people.length?people.map(person=><button key={person.id} aria-expanded={selected?.id===person.id} onClick={()=>select(person)}><span className="ws-avatar">{person.name[0]}</span><span><strong>{person.name}</strong><small>{person.email}</small></span><span className="ws-status">{person.role==='FARMER'?'Supplier':person.role.toLowerCase()}</span><ArrowRight size={16}/></button>):<div className="ws-empty"><Users size={27}/><h3>No matching people</h3><p>Try a different name or role.</p></div>}</div></>}</div>;
}
