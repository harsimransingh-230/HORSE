import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, HeartPulse, Save, Stethoscope } from 'lucide-react';
import { api, getErrorMessage } from '../api';

const dateText = (value) => value ? new Date(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function Vet() {
  const [data, setData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [horses, setHorses] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');
  const [expandedHorse, setExpandedHorse] = useState('');
  const [horseRecords, setHorseRecords] = useState({});
  const [loadingHorse, setLoadingHorse] = useState('');

  const load = async () => {
    try {
      const [summary, visitData, horseData] = await Promise.all([api.get('/vet/overview'), api.get('/vet/appointments'), api.get('/vet/horses')]);
      setData(summary.data); setAppointments(visitData.data.appointments || []); setHorses(horseData.data.horses || []);
      setNotes(Object.fromEntries((visitData.data.appointments || []).map((item) => [item._id, item.vetNotes || ''])));
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const toggleHorseRecords = async (horse) => {
    if (expandedHorse === horse._id) { setExpandedHorse(''); return; }
    setExpandedHorse(horse._id);
    if (horseRecords[horse._id]) return;
    setLoadingHorse(horse._id);
    try {
      const { data: result } = await api.get(`/vet/horses/${horse._id}/records`);
      setHorseRecords((old) => ({ ...old, [horse._id]: result.records || [] }));
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoadingHorse(''); }
  };

  const updateVisit = async (item, updates) => {
    setSavingId(item._id); setError('');
    try {
      const { data: result } = await api.patch(`/vet/appointments/${item._id}`, updates);
      setAppointments((old) => old.map((visit) => visit._id === item._id ? result.appointment : visit));
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSavingId(''); }
  };

  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">CLINICAL WORKSPACE</span><h1>Veterinarian desk</h1><p>Your assigned visits, patient context and care notes in one view.</p></div><button className="button button-ghost" onClick={load}><Stethoscope size={16}/> Refresh visits</button></section>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader"/>Loading your workspace...</div> : <>
      <section className="admin-stat-grid vet-stat-grid">
        <div className="admin-stat-card"><div className="stat-icon sage"><CalendarDays size={19}/></div><span>Upcoming visits</span><strong>{data?.stats?.upcoming || 0}</strong></div>
        <div className="admin-stat-card"><div className="stat-icon peach"><HeartPulse size={19}/></div><span>Assigned horses</span><strong>{data?.stats?.assignedHorses || 0}</strong></div>
        <div className="admin-stat-card"><div className="stat-icon lavender"><CheckCircle2 size={19}/></div><span>Completed visits</span><strong>{data?.stats?.completed || 0}</strong></div>
      </section>
      <section className="panel vet-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Assigned appointments</h3></div><span className="result-count">{appointments.length} visits</span></div>
        {appointments.length ? appointments.map((item) => <article className="vet-visit-card" key={item._id}>
          <div className="vet-visit-date"><strong>{new Date(item.date).getDate()}</strong><span>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' })}</span></div>
          <div className="vet-visit-main"><div className="vet-visit-heading"><div><span className="eyebrow">{item.type} · {item.time || '09:00'}</span><h3>{item.title}</h3></div><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></div>
            <div className="appointment-meta"><span><strong>Horse</strong> {item.horse?.name || '—'} ({item.horse?.breed || 'Breed not set'})</span><span><strong>Owner</strong> {item.owner?.name || '—'}</span></div>
            {item.notes && <p className="appointment-notes">Owner notes: {item.notes}</p>}
            <label className="field vet-note-field">Veterinarian notes<textarea rows="2" value={notes[item._id] ?? ''} onChange={(event) => setNotes((old) => ({ ...old, [item._id]: event.target.value }))} placeholder="Clinical notes, recommendations or follow-up..."/></label>
            <div className="vet-card-actions"><button className="button button-ghost small-button" onClick={() => updateVisit(item, { vetNotes: notes[item._id] || '' })} disabled={savingId === item._id}><Save size={14}/> Save notes</button>{item.status !== 'Completed' && <button className="button button-primary small-button" onClick={() => updateVisit(item, { status: 'Completed', vetNotes: notes[item._id] || '' })} disabled={savingId === item._id}><CheckCircle2 size={14}/> Mark completed</button>}</div>
          </div>
        </article>) : <div className="empty-state"><div className="empty-illustration">🩺</div><h3>No assigned appointments</h3><p>When an owner or administrator assigns a visit to your account, it will appear here.</p></div>}
      </section>
      <section className="panel vet-panel"><div className="panel-heading"><div><span className="eyebrow">PATIENT LIST</span><h3>Horses assigned to you</h3></div><span className="result-count">{horses.length} horses</span></div><div className="vet-horse-grid">{horses.map((horse) => <article className="vet-horse-card" key={horse._id}><div className="horse-avatar">🐎</div><div className="vet-horse-info"><strong>{horse.name}</strong><span>{horse.breed} · {horse.sex}</span><small>Owner: {horse.owner?.name || '—'}</small><button className="text-link vet-history-toggle" onClick={() => toggleHorseRecords(horse)}>{expandedHorse === horse._id ? 'Hide medical history' : 'View medical history'}</button>{expandedHorse === horse._id && <div className="vet-history-list">{loadingHorse === horse._id ? <small>Loading records...</small> : (horseRecords[horse._id] || []).length ? horseRecords[horse._id].map((record) => <div className="vet-history-item" key={record._id}><strong>{record.title}</strong><span>{record.type} · {dateText(record.date)}</span>{record.nextDueDate && <small>Next due: {dateText(record.nextDueDate)}</small>}</div>) : <small>No medical records are available for this horse.</small>}</div>}</div></article>)}</div></section>
    </>}
  </div>;
}
