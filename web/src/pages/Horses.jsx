import { useEffect, useState } from 'react';
import { Edit3, Heart, Plus, Search, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import Modal from '../components/Modal';

const blankHorse = { name: '', breed: '', sex: 'Mare', birthDate: '', color: '', weightKg: '', photoUrl: '', notes: '' };

export default function Horses() {
  const [horses, setHorses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankHorse);
  const [saving, setSaving] = useState(false);

  const loadHorses = async () => {
    try { const { data } = await api.get('/horses'); setHorses(data.horses); setError(''); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadHorses(); }, []);

  const openCreate = () => { setEditing(null); setForm(blankHorse); setModalOpen(true); };
  const openEdit = (horse) => {
    setEditing(horse._id);
    setForm({ name: horse.name || '', breed: horse.breed || '', sex: horse.sex || 'Unknown', birthDate: horse.birthDate ? horse.birthDate.slice(0, 10) : '', color: horse.color || '', weightKg: horse.weightKg ?? '', photoUrl: horse.photoUrl || '', notes: horse.notes || '' });
    setModalOpen(true);
  };
  const updateField = (event) => setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    const payload = { ...form, weightKg: form.weightKg === '' ? null : Number(form.weightKg), birthDate: form.birthDate || null };
    try {
      if (editing) await api.put(`/horses/${editing}`, payload);
      else await api.post('/horses', payload);
      setModalOpen(false); await loadHorses();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };
  const removeHorse = async (horse) => {
    if (!window.confirm(`Delete ${horse.name}? Its care records and appointments will remain in the database, but the horse profile will be removed.`)) return;
    try { await api.delete(`/horses/${horse._id}`); await loadHorses(); }
    catch (err) { setError(getErrorMessage(err)); }
  };

  const filtered = horses.filter((horse) => `${horse.name} ${horse.breed} ${horse.color}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">THE HEART OF YOUR STABLE</span><h1>Meet your horses</h1><p>Every personality, every detail, all in one happy place.</p></div><button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add a horse</button></section>
    <div className="toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, breed or colour..." /></div><span className="result-count">{filtered.length} {filtered.length === 1 ? 'horse' : 'horses'}</span></div>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader" />Loading your horses...</div> : filtered.length ? <div className="horse-grid">{filtered.map((horse, index) => <article className="horse-card" key={horse._id}><div className={`horse-card-art horse-tone-${index % 4}`}>{horse.photoUrl ? <img src={horse.photoUrl} alt={horse.name} /> : <span>🐎</span>}<span className="horse-tag">{horse.sex || 'Horse'}</span><div className="horse-card-actions"><button className="icon-button" title="Edit horse" onClick={() => openEdit(horse)}><Edit3 size={16} /></button><button className="icon-button danger-icon" title="Delete horse" onClick={() => removeHorse(horse)}><Trash2 size={16} /></button></div></div><div className="horse-card-body"><div className="horse-name-row"><h3>{horse.name}</h3><Heart size={16} /></div><p className="horse-breed">{horse.breed || 'Breed not specified'} <span>·</span> {horse.color || 'Colour not specified'}</p><div className="horse-facts"><div><span>WEIGHT</span><strong>{horse.weightKg ? `${horse.weightKg} kg` : 'Not set'}</strong></div><div><span>DATE OF BIRTH</span><strong>{horse.birthDate ? new Date(horse.birthDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'Not set'}</strong></div></div>{horse.notes && <p className="horse-notes">{horse.notes}</p>}</div></article>)}</div> : <div className="empty-state"><div className="empty-illustration">🐴</div><h3>{query ? 'No horses found' : 'Your stable starts here'}</h3><p>{query ? 'Try a different search.' : 'Add your first horse to start keeping their care organised.'}</p>{!query && <button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add your first horse</button>}</div>}

    {modalOpen && <Modal title={editing ? 'Edit horse profile' : 'Add a new horse'} onClose={() => setModalOpen(false)} wide><form className="form-grid" onSubmit={submit}>
      <label className="field full-field">Horse name *<input name="name" value={form.name} onChange={updateField} required placeholder="e.g. Willow" /></label>
      <label className="field">Breed<input name="breed" value={form.breed} onChange={updateField} placeholder="e.g. Arabian" /></label>
      <label className="field">Sex<select name="sex" value={form.sex} onChange={updateField}>{['Mare', 'Stallion', 'Gelding', 'Filly', 'Colt', 'Unknown'].map((v) => <option key={v}>{v}</option>)}</select></label>
      <label className="field">Date of birth<input type="date" name="birthDate" value={form.birthDate} onChange={updateField} /></label>
      <label className="field">Colour<input name="color" value={form.color} onChange={updateField} placeholder="e.g. Chestnut" /></label>
      <label className="field">Weight (kg)<input type="number" min="0" name="weightKg" value={form.weightKg} onChange={updateField} placeholder="e.g. 450" /></label>
      <label className="field">Photo URL<input type="url" name="photoUrl" value={form.photoUrl} onChange={updateField} placeholder="https://..." /></label>
      <label className="field full-field">Notes<textarea name="notes" rows="3" value={form.notes} onChange={updateField} placeholder="Personality, feeding notes, preferences..." /></label>
      <div className="form-actions full-field"><button type="button" className="button button-ghost" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Add horse'}</button></div>
    </form></Modal>}
  </div>;
}
