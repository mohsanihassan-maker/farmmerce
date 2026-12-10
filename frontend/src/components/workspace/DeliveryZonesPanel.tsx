import { useEffect, useState, type FormEvent } from 'react';
import { MapPin, Plus, Trash2, Check, Pencil, X } from 'lucide-react';
import { api } from '../../api';
import { DataState } from './Overview';
import { money, useWorkspaceData } from './data';

interface AdminZone {
  id: number;
  name: string;
  state: string;
  fee: number;
  active: boolean;
}

interface AdminZonesPayload {
  zones: AdminZone[];
  freeDeliveryThreshold: number | null;
}

export default function DeliveryZonesPanel() {
  const state = useWorkspaceData<AdminZonesPayload>('/admin/delivery-zones');
  const [thresholdInput, setThresholdInput] = useState('');
  const [thresholdBusy, setThresholdBusy] = useState(false);
  const [thresholdMsg, setThresholdMsg] = useState('');
  const [thresholdError, setThresholdError] = useState('');

  const [newZone, setNewZone] = useState({ name: '', state: '', fee: '' });
  const [createBusy, setCreateBusy] = useState(false);
  const [zoneError, setZoneError] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState({ name: '', state: '', fee: '' });
  const [rowBusyId, setRowBusyId] = useState<number | null>(null);

  useEffect(() => {
    if (state.data) {
      setThresholdInput(state.data.freeDeliveryThreshold === null ? '0' : String(state.data.freeDeliveryThreshold));
    }
  }, [state.data]);

  const saveThreshold = async (event: FormEvent) => {
    event.preventDefault();
    setThresholdBusy(true);
    setThresholdMsg('');
    setThresholdError('');
    try {
      const value = thresholdInput.trim() === '' ? 0 : Number(thresholdInput);
      const response = await api.put('/admin/delivery-threshold', { threshold: value });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not update free delivery threshold.');
      setThresholdMsg(
        body.freeDeliveryThreshold
          ? `Free delivery enabled for orders ${money(body.freeDeliveryThreshold)} and above.`
          : 'Free delivery threshold disabled.'
      );
      state.retry();
    } catch (err) {
      setThresholdError(err instanceof Error ? err.message : 'Could not update free delivery threshold.');
    } finally {
      setThresholdBusy(false);
    }
  };

  const createZone = async (event: FormEvent) => {
    event.preventDefault();
    setCreateBusy(true);
    setZoneError('');
    try {
      const response = await api.post('/admin/delivery-zones', {
        name: newZone.name,
        state: newZone.state,
        fee: Number(newZone.fee)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not add delivery zone.');
      setNewZone({ name: '', state: '', fee: '' });
      state.retry();
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : 'Could not add delivery zone.');
    } finally {
      setCreateBusy(false);
    }
  };

  const startEdit = (zone: AdminZone) => {
    setEditingId(zone.id);
    setEditDraft({ name: zone.name, state: zone.state, fee: String(zone.fee) });
    setZoneError('');
  };

  const saveEdit = async (id: number) => {
    setRowBusyId(id);
    setZoneError('');
    try {
      const response = await api.patch(`/admin/delivery-zones/${id}`, {
        name: editDraft.name,
        state: editDraft.state,
        fee: Number(editDraft.fee)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not update delivery zone.');
      setEditingId(null);
      state.retry();
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : 'Could not update delivery zone.');
    } finally {
      setRowBusyId(null);
    }
  };

  const toggleActive = async (zone: AdminZone) => {
    setRowBusyId(zone.id);
    setZoneError('');
    try {
      const response = await api.patch(`/admin/delivery-zones/${zone.id}`, { active: !zone.active });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not update zone status.');
      state.retry();
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : 'Could not update zone status.');
    } finally {
      setRowBusyId(null);
    }
  };

  const deleteZone = async (zone: AdminZone) => {
    setRowBusyId(zone.id);
    setZoneError('');
    try {
      const response = await api.delete(`/admin/delivery-zones/${zone.id}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Could not delete delivery zone.');
      state.retry();
    } catch (err) {
      setZoneError(err instanceof Error ? err.message : 'Could not delete delivery zone.');
    } finally {
      setRowBusyId(null);
    }
  };

  const zones = state.data?.zones || [];
  const inputClass = 'w-full px-3 py-2.5 bg-[#FAF8F5] border border-[#cbd6bf] rounded-md text-xs text-[#173f32] outline-none focus:bg-white focus:border-[#577741]';

  return (
    <div className="space-y-6">
      <div className="ws-page-intro ws-page-intro-small">
        <div>
          <p className="ws-eyebrow">Fulfilment pricing</p>
          <h2>Delivery zones &amp; fees.</h2>
          <p>Set fixed per-trip delivery fees by area and control when orders qualify for free delivery.</p>
        </div>
      </div>

      <DataState {...state} />

      {state.data && (
        <>
          {/* Section 1: Free delivery threshold */}
          <section className="ws-panel p-6">
            <h3 className="text-base font-semibold text-[#173f32] mb-1">Free delivery threshold</h3>
            <p className="text-xs text-[#6e7e64] mb-4">
              Orders whose item subtotal meets or exceeds this amount get free delivery. Enter 0 to disable free delivery.
            </p>
            <form onSubmit={saveThreshold} className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#5e6e54] min-w-[200px]">
                Threshold amount (₦)
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={thresholdInput}
                  onChange={e => setThresholdInput(e.target.value)}
                  className={inputClass}
                />
              </label>
              <button type="submit" className="ws-primary" disabled={thresholdBusy}>
                <Check size={15} />
                {thresholdBusy ? 'Saving…' : 'Save threshold'}
              </button>
            </form>
            {thresholdMsg && <p className="mt-3 text-xs font-semibold text-[#456834]">{thresholdMsg}</p>}
            {thresholdError && <p role="alert" className="ws-form-error text-xs">{thresholdError}</p>}
          </section>

          {/* Section 2: Add delivery zone */}
          <section className="ws-panel p-6">
            <h3 className="text-base font-semibold text-[#173f32] mb-1">Add delivery zone</h3>
            <p className="text-xs text-[#6e7e64] mb-4">
              Buyers choose from active zones at checkout. Separate deliveries are priced per trip.
            </p>
            <form onSubmit={createZone} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#5e6e54] sm:col-span-2">
                Zone name
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. Lagos Mainland"
                  value={newZone.name}
                  onChange={e => setNewZone(prev => ({ ...prev, name: e.target.value }))}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#5e6e54]">
                State
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="e.g. Lagos"
                  value={newZone.state}
                  onChange={e => setNewZone(prev => ({ ...prev, state: e.target.value }))}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-[#5e6e54]">
                Fee per trip (₦)
                <input
                  type="number"
                  required
                  min={0}
                  step={100}
                  placeholder="2000"
                  value={newZone.fee}
                  onChange={e => setNewZone(prev => ({ ...prev, fee: e.target.value }))}
                  className={inputClass}
                />
              </label>
              <div className="sm:col-span-4">
                <button type="submit" className="ws-primary" disabled={createBusy}>
                  <Plus size={15} />
                  {createBusy ? 'Adding…' : 'Add zone'}
                </button>
              </div>
            </form>
            {zoneError && <p role="alert" className="ws-form-error text-xs mt-2">{zoneError}</p>}
          </section>

          {/* Section 3: Existing delivery zones */}
          <section className="ws-panel overflow-hidden">
            <div className="ws-section-top p-6 pb-4">
              <h3>Configured zones ({zones.length})</h3>
            </div>
            {zones.length === 0 ? (
              <div className="ws-empty p-8">
                <MapPin size={28} />
                <h3>No delivery zones yet</h3>
                <p>Add your first delivery zone above so buyers can check out.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#e3e7d8]">
                {zones.map(zone => {
                  const isEditing = editingId === zone.id;
                  const busy = rowBusyId === zone.id;
                  return (
                    <div key={zone.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                      {isEditing ? (
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            aria-label="Zone name"
                            value={editDraft.name}
                            onChange={e => setEditDraft(prev => ({ ...prev, name: e.target.value }))}
                            className={inputClass}
                          />
                          <input
                            type="text"
                            aria-label="State"
                            value={editDraft.state}
                            onChange={e => setEditDraft(prev => ({ ...prev, state: e.target.value }))}
                            className={inputClass}
                          />
                          <input
                            type="number"
                            aria-label="Fee per trip"
                            min={0}
                            step={100}
                            value={editDraft.fee}
                            onChange={e => setEditDraft(prev => ({ ...prev, fee: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <strong className="text-sm font-semibold text-[#173f32]">{zone.name}</strong>
                            <span className="text-xs text-[#6e7e64]">{zone.state}</span>
                            <span className={`ws-status ${zone.active ? 'ws-status-delivered' : 'ws-status-cancelled'}`}>
                              {zone.active ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <p className="text-xs text-[#577741] font-semibold mt-1">{money(zone.fee)} per trip</p>
                        </div>
                      )}

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {isEditing ? (
                          <>
                            <button type="button" className="ws-primary" disabled={busy} onClick={() => saveEdit(zone.id)}>
                              <Check size={14} /> Save
                            </button>
                            <button type="button" className="ws-secondary" disabled={busy} onClick={() => setEditingId(null)}>
                              <X size={14} /> Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="ws-secondary" disabled={busy} onClick={() => startEdit(zone)}>
                              <Pencil size={13} /> Edit
                            </button>
                            <button type="button" className="ws-secondary" disabled={busy} onClick={() => toggleActive(zone)}>
                              {zone.active ? 'Pause' : 'Activate'}
                            </button>
                            <button type="button" className="ws-secondary" disabled={busy} aria-label={`Delete ${zone.name}`} onClick={() => deleteZone(zone)}>
                              <Trash2 size={13} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
