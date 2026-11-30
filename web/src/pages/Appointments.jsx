import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, Edit3, MapPin, Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import Modal from '../components/Modal';

const dateToday = new Date().toISOString().slice(0, 10);
const blank = { horse: '', assignedVet: '', title: '', type: 'Veterinarian', date: dateToday, time: '09:00', location: '', status: 'Scheduled', notes: '' };
const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [horses, setHorses] = useState([]);
  const [vets, setVets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [filter, setFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [appointmentsResponse, horsesResponse, vetsResponse] = await Promise.all([api.get('/appointments'), api.get('/horses'), api.get('/directory/vets')]);
      setAppointments(appointmentsResponse.data.appointments); setHorses(horsesResponse.data.horses); setVets(vetsResponse.data.vets || []); setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm({ ...blank, horse: horses[0]?._id || '' }); setModalOpen(true); };
  const openEdit = (item) => { setEditing(item._id); setForm({ horse: item.horse?._id || '', assignedVet: item.assignedVet?._id || '', title: item.title, type: item.type, date: item.date?.slice(0, 10) || dateToday, time: item.time || '09:00', location: item.location || '', status: item.status || 'Scheduled', notes: item.notes || '' }); setModalOpen(true); };
  const updateField = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError('');
    try { if (editing) await api.put(`/appointments/${editing}`, form); else await api.post('/appointments', form); setModalOpen(false); await load(); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete appointment “${item.title}”?`)) return;
    try { await api.delete(`/appointments/${item._id}`); await load(); } catch (err) { setError(getErrorMessage(err)); }
  };
  const filtered = useMemo(() => appointments.filter((item) => filter === 'All' || item.status === filter), [appointments, filter]);

  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">GOOD CARE IS PLANNED CARE</span><h1>Appointments</h1><p>Make time for the people and routines that keep your horses thriving.</p></div><button className="button button-primary" onClick={openCreate} disabled={!horses.length}><Plus size={17} /> Schedule visit</button></section>
    <div className="appointment-highlight"><div className="highlight-symbol"><CalendarDays size={24} /></div><div><strong>Make every visit count.</strong><span>Keep vet check-ups, farrier visits and training sessions all in one place.</span></div><div className="highlight-count"><strong>{appointments.filter((a) => a.status === 'Scheduled' && new Date(a.date) >= new Date()).length}</strong><span>UPCOMING</span></div></div>
    <div className="filter-row"><div className="filter-tabs">{['All', 'Scheduled', 'Completed', 'Cancelled'].map((v) => <button key={v} className={filter === v ? 'selected' : ''} onClick={() => setFilter(v)}>{v}</button>)}</div><span className="result-count">{filtered.length} appointments</span></div>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader" />Loading appointments...</div> : filtered.length ? <div className="appointment-cards">{filtered.map((item) => <article className="appointment-card" key={item._id}><div className="appointment-date-block"><span>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</span><strong>{new Date(item.date).getDate()}</strong><small>{new Date(item.date).toLocaleDateString('en-IN', { weekday: 'short' })}</small></div><div className="appointment-card-main"><div className="appointment-card-title"><div><span className="eyebrow">{item.type}</span><h3>{item.title}</h3></div><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span></div><div className="appointment-meta"><span><strong>Horse</strong> {item.horse?.name || '—'}</span><span><Clock3 size={14} /> {item.time || '09:00'}</span>{item.location && <span><MapPin size={14} /> {item.location}</span>}</div>{item.assignedVet?.name && <p className="appointment-notes">Veterinarian: {item.assignedVet.name}</p>}{item.notes && <p className="appointment-notes">{item.notes}</p>}</div><div className="appointment-actions"><button className="icon-button" title="Edit" onClick={() => openEdit(item)}><Edit3 size={16} /></button><button className="icon-button danger-icon" title="Delete" onClick={() => remove(item)}><Trash2 size={16} /></button></div></article>)}</div> : <div className="empty-state"><div className="empty-illustration">🗓️</div><h3>No appointments here</h3><p>{filter === 'All' ? 'Schedule your next visit and keep your stable running smoothly.' : `You do not have any ${filter.toLowerCase()} appointments.`}</p>{filter === 'All' && horses.length > 0 && <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Schedule first visit</button>}{!horses.length && <p className="helper-note">Add a horse profile before scheduling a visit.</p>}</div>}

    {modalOpen && <Modal title={editing ? 'Edit appointment' : 'Schedule an appointment'} onClose={() => setModalOpen(false)} wide><form className="form-grid" onSubmit={submit}>
      <label className="field">Horse *<select name="horse" value={form.horse} onChange={updateField} required><option value="">Select horse</option>{horses.map((horse) => <option key={horse._id} value={horse._id}>{horse.name}</option>)}</select></label>
      <label className="field">Appointment type<select name="type" value={form.type} onChange={updateField}>{['Veterinarian', 'Farrier', 'Dental', 'Vaccination', 'Training', 'Other'].map((v) => <option key={v}>{v}</option>)}</select></label>
      <label className="field full-field">Title *<input name="title" value={form.title} onChange={updateField} required placeholder="e.g. Routine health check" /></label>
      <label className="field">Date *<input type="date" name="date" value={form.date} onChange={updateField} required /></label>
      <label className="field">Time<input type="time" name="time" value={form.time} onChange={updateField} /></label>
      <label className="field">Location<input name="location" value={form.location} onChange={updateField} placeholder="Clinic or stable yard" /></label>
      <label className="field">Assign veterinarian<select name="assignedVet" value={form.assignedVet} onChange={updateField}><option value="">Not assigned</option>{vets.map((vet) => <option key={vet._id} value={vet._id}>{vet.name}{vet.clinicName ? ` · ${vet.clinicName}` : ''}</option>)}</select></label>
      {editing && <label className="field">Status<select name="status" value={form.status} onChange={updateField}>{['Scheduled', 'Completed', 'Cancelled'].map((v) => <option key={v}>{v}</option>)}</select></label>}
      <label className="field full-field">Notes<textarea name="notes" rows="3" value={form.notes} onChange={updateField} placeholder="Anything to remember before the visit..." /></label>
      <div className="form-actions full-field"><button type="button" className="button button-ghost" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Schedule visit'}</button></div>
    </form></Modal>}
  </div>;
}
