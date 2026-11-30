import { useEffect, useState } from 'react';
import { Activity, CalendarClock, ClipboardList, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import Modal from '../components/Modal';

const blank = { horse: '', type: 'Vaccination', title: '', date: new Date().toISOString().slice(0, 10), nextDueDate: '', provider: '', cost: '', notes: '' };
const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function Care() {
  const [records, setRecords] = useState([]);
  const [horses, setHorses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [recordResponse, horseResponse] = await Promise.all([api.get('/care-records'), api.get('/horses')]);
      setRecords(recordResponse.data.records); setHorses(horseResponse.data.horses); setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm({ ...blank, horse: horses[0]?._id || '' }); setModalOpen(true); };
  const openEdit = (record) => {
    setEditing(record._id);
    setForm({ horse: record.horse?._id || '', type: record.type, title: record.title, date: record.date?.slice(0, 10) || '', nextDueDate: record.nextDueDate?.slice(0, 10) || '', provider: record.provider || '', cost: record.cost ?? '', notes: record.notes || '' });
    setModalOpen(true);
  };
  const updateField = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    const payload = { ...form, cost: form.cost === '' ? 0 : Number(form.cost), nextDueDate: form.nextDueDate || null };
    try {
      if (editing) await api.put(`/care-records/${editing}`, payload); else await api.post('/care-records', payload);
      setModalOpen(false); await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };
  const remove = async (record) => {
    if (!window.confirm(`Delete “${record.title}”?`)) return;
    try { await api.delete(`/care-records/${record._id}`); await load(); }
    catch (err) { setError(getErrorMessage(err)); }
  };
  const filtered = records.filter((record) => `${record.title} ${record.type} ${record.horse?.name || ''} ${record.provider || ''}`.toLowerCase().includes(query.toLowerCase()));

  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">THE LITTLE THINGS MATTER</span><h1>Care records</h1><p>Vaccinations, check-ups, farrier visits and all the good care in between.</p></div><button className="button button-primary" onClick={openCreate} disabled={!horses.length}><Plus size={17} /> Add care record</button></section>
    <div className="care-summary-strip"><div><div className="strip-icon"><ClipboardList size={19} /></div><div><strong>{records.length}</strong><span>Total records</span></div></div><div><div className="strip-icon peach"><CalendarClock size={19} /></div><div><strong>{records.filter((r) => r.nextDueDate && new Date(r.nextDueDate) >= new Date()).length}</strong><span>Scheduled follow-ups</span></div></div><div><div className="strip-icon lavender"><Activity size={19} /></div><div><strong>{new Set(records.map((r) => r.horse?._id).filter(Boolean)).size}</strong><span>Horses with records</span></div></div></div>
    <div className="toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search care, horse or provider..." /></div><span className="result-count">{filtered.length} records</span></div>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader" />Loading care history...</div> : filtered.length ? <div className="panel table-panel"><div className="table-scroll"><table className="data-table"><thead><tr><th>CARE ACTIVITY</th><th>HORSE</th><th>DATE</th><th>NEXT DUE</th><th>PROVIDER</th><th>COST</th><th /></tr></thead><tbody>{filtered.map((record) => <tr key={record._id}><td><div className="table-title"><span className={`type-dot type-${record.type.toLowerCase().replace(' ', '-')}`} /><div><strong>{record.title}</strong><span>{record.type}</span></div></div></td><td>{record.horse?.name || '—'}</td><td>{dateLabel(record.date)}</td><td>{record.nextDueDate ? <span className="due-chip">{dateLabel(record.nextDueDate)}</span> : '—'}</td><td>{record.provider || '—'}</td><td>{record.cost ? `₹${Number(record.cost).toLocaleString('en-IN')}` : '—'}</td><td><div className="row-actions"><button className="icon-button" title="Edit" onClick={() => openEdit(record)}><Edit3 size={16} /></button><button className="icon-button danger-icon" title="Delete" onClick={() => remove(record)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div></div> : <div className="empty-state"><div className="empty-illustration">🌿</div><h3>{query ? 'No care records found' : 'A healthy habit starts here'}</h3><p>{query ? 'Try searching for another activity.' : 'Save vaccinations, visits and important health notes for your horses.'}</p>{!query && horses.length > 0 && <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add first record</button>}{!horses.length && <p className="helper-note">Add a horse profile before creating a care record.</p>}</div>}

    {modalOpen && <Modal title={editing ? 'Edit care record' : 'Add care record'} onClose={() => setModalOpen(false)} wide><form className="form-grid" onSubmit={submit}>
      <label className="field">Horse *<select name="horse" value={form.horse} onChange={updateField} required><option value="">Select horse</option>{horses.map((horse) => <option key={horse._id} value={horse._id}>{horse.name}</option>)}</select></label>
      <label className="field">Care type<select name="type" value={form.type} onChange={updateField}>{['Vaccination', 'Medication', 'Vet check', 'Dental', 'Farrier', 'Deworming', 'Other'].map((v) => <option key={v}>{v}</option>)}</select></label>
      <label className="field full-field">Activity title *<input name="title" value={form.title} onChange={updateField} required placeholder="e.g. Annual flu vaccination" /></label>
      <label className="field">Date completed *<input type="date" name="date" value={form.date} onChange={updateField} required /></label>
      <label className="field">Next due date<input type="date" name="nextDueDate" value={form.nextDueDate} onChange={updateField} /></label>
      <label className="field">Vet / provider<input name="provider" value={form.provider} onChange={updateField} placeholder="e.g. Dr. Emma Reed" /></label>
      <label className="field">Cost (₹)<input type="number" min="0" step="0.01" name="cost" value={form.cost} onChange={updateField} placeholder="0" /></label>
      <label className="field full-field">Notes<textarea name="notes" rows="3" value={form.notes} onChange={updateField} placeholder="Treatment details, observations or instructions..." /></label>
      <div className="form-actions full-field"><button type="button" className="button button-ghost" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Save care record'}</button></div>
    </form></Modal>}
  </div>;
}
