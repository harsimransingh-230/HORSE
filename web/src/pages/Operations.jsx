import { useEffect, useMemo, useState } from 'react';
import { Activity, CalendarDays, Edit3, Package, Plus, Search, Trash2, Utensils, Wallet, Dumbbell, AlertTriangle } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import Modal from '../components/Modal';

const today = new Date().toISOString().slice(0, 10);
const configs = {
  nutrition: {
    title: 'Nutrition & feeding', endpoint: '/feeding-plans', eyebrow: 'EVERY BITE, THOUGHTFULLY PLANNED', description: 'Keep feeding routines, portions and food notes together for every horse.', icon: Utensils,
    fields: [
      { key: 'horse', label: 'Horse', type: 'horse', required: true }, { key: 'foodName', label: 'Food / supplement', required: true, placeholder: 'e.g. Timothy hay' },
      { key: 'amount', label: 'Amount', type: 'number', required: true, placeholder: 'e.g. 4' }, { key: 'unit', label: 'Unit', placeholder: 'kg' },
      { key: 'frequency', label: 'Frequency', type: 'select', options: ['Once daily', 'Twice daily', 'Three times daily', 'Free choice', 'As advised'] },
      { key: 'feedingTime', label: 'Feeding time', type: 'time' }, { key: 'endDate', label: 'Plan end date', type: 'date' }, { key: 'notes', label: 'Notes', type: 'textarea', full: true }
    ],
    blank: { horse: '', foodName: '', amount: '', unit: 'kg', frequency: 'Twice daily', feedingTime: '08:00', startDate: today, endDate: '', notes: '', active: true }
  },
  training: {
    title: 'Training & exercise', endpoint: '/training-sessions', eyebrow: 'STRONGER, ONE SESSION AT A TIME', description: 'Log riding, groundwork and conditioning sessions to understand progress over time.', icon: Dumbbell,
    fields: [
      { key: 'horse', label: 'Horse', type: 'horse', required: true }, { key: 'activity', label: 'Activity', required: true, placeholder: 'e.g. Flatwork practice' },
      { key: 'date', label: 'Session date', type: 'date', required: true }, { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number' },
      { key: 'intensity', label: 'Intensity', type: 'select', options: ['Light', 'Moderate', 'Intense'] }, { key: 'distanceKm', label: 'Distance (km)', type: 'number' },
      { key: 'trainer', label: 'Trainer', placeholder: 'Trainer name' }, { key: 'notes', label: 'Session notes', type: 'textarea', full: true }
    ],
    blank: { horse: '', activity: '', date: today, durationMinutes: '30', intensity: 'Moderate', distanceKm: '0', trainer: '', notes: '' }
  },
  expenses: {
    title: 'Expenses & payments', endpoint: '/expenses', eyebrow: 'KEEP THE STABLE BUDGET IN VIEW', description: 'Track feed, veterinary, boarding and equipment costs in one place.', icon: Wallet,
    fields: [
      { key: 'description', label: 'Expense description', required: true, placeholder: 'e.g. Monthly hay delivery', full: true },
      { key: 'category', label: 'Category', type: 'select', options: ['Feed', 'Veterinary', 'Medication', 'Equipment', 'Training', 'Boarding', 'Transport', 'Other'] },
      { key: 'amount', label: 'Amount (₹)', type: 'number', required: true, placeholder: '0' },
      { key: 'date', label: 'Date', type: 'date', required: true }, { key: 'paymentStatus', label: 'Payment status', type: 'select', options: ['Paid', 'Pending'] },
      { key: 'horse', label: 'Related horse (optional)', type: 'horse', optional: true }, { key: 'vendor', label: 'Vendor / provider', placeholder: 'Business or person' }, { key: 'notes', label: 'Notes', type: 'textarea', full: true }
    ],
    blank: { description: '', category: 'Feed', amount: '', date: today, paymentStatus: 'Paid', horse: '', vendor: '', notes: '' }
  },
  inventory: {
    title: 'Stable inventory', endpoint: '/inventory', eyebrow: 'KNOW WHAT IS ON THE SHELF', description: 'Manage supplies and see which items need reordering before you run out.', icon: Package,
    fields: [
      { key: 'name', label: 'Item name', required: true, placeholder: 'e.g. Timothy hay bales' },
      { key: 'category', label: 'Category', type: 'select', options: ['Feed', 'Medicine', 'Equipment', 'Grooming', 'Bedding', 'Other'] },
      { key: 'quantity', label: 'Quantity', type: 'number', required: true }, { key: 'unit', label: 'Unit', placeholder: 'bales, bottles, pieces...' },
      { key: 'reorderLevel', label: 'Reorder when at', type: 'number' }, { key: 'costPerUnit', label: 'Cost per unit (₹)', type: 'number' },
      { key: 'supplier', label: 'Supplier', placeholder: 'Supplier name' }, { key: 'expiryDate', label: 'Expiry date', type: 'date' }, { key: 'notes', label: 'Notes', type: 'textarea', full: true }
    ],
    blank: { name: '', category: 'Feed', quantity: '0', unit: 'units', reorderLevel: '1', costPerUnit: '0', supplier: '', expiryDate: '', notes: '' }
  }
};

const dateText = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function Operations({ type }) {
  const config = configs[type] || configs.nutrition;
  const Icon = config.icon;
  const [items, setItems] = useState([]);
  const [horses, setHorses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(config.blank);

  const load = async () => {
    try {
      const [result, horseResult] = await Promise.all([api.get(config.endpoint), api.get('/horses')]);
      setItems(result.data.items || []);
      setHorses(horseResult.data.horses || []);
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { setItems([]); setLoading(true); setForm(config.blank); load(); }, [type]);

  const openCreate = () => { setEditing(null); setForm({ ...config.blank, horse: horses[0]?._id || '' }); setOpen(true); };
  const openEdit = (item) => {
    const next = { ...config.blank };
    config.fields.forEach(({ key }) => { next[key] = key === 'horse' ? (item.horse?._id || '') : (item[key] ?? next[key] ?? ''); });
    setEditing(item._id); setForm(next); setOpen(true);
  };
  const change = (event) => setForm((old) => ({ ...old, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    const payload = { ...form };
    ['amount', 'quantity', 'reorderLevel', 'costPerUnit', 'durationMinutes', 'distanceKm'].forEach((key) => {
      if (payload[key] !== undefined && payload[key] !== '') payload[key] = Number(payload[key]);
    });
    if (payload.horse === '') delete payload.horse;
    if (payload.endDate === '') payload.endDate = null;
    if (payload.expiryDate === '') payload.expiryDate = null;
    try {
      if (editing) await api.put(`${config.endpoint}/${editing}`, payload);
      else await api.post(config.endpoint, payload);
      setOpen(false); await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };
  const remove = async (item) => {
    const label = item.foodName || item.activity || item.description || item.name;
    if (!window.confirm(`Delete “${label}”?`)) return;
    try { await api.delete(`${config.endpoint}/${item._id}`); await load(); }
    catch (err) { setError(getErrorMessage(err)); }
  };
  const filtered = useMemo(() => items.filter((item) => JSON.stringify(item).toLowerCase().includes(query.toLowerCase())), [items, query]);
  const lowStock = type === 'inventory' ? items.filter((item) => Number(item.quantity) <= Number(item.reorderLevel)).length : 0;
  const totalExpenses = type === 'expenses' ? items.reduce((sum, item) => sum + Number(item.amount || 0), 0) : 0;

  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">{config.eyebrow}</span><h1>{config.title}</h1><p>{config.description}</p></div><button className="button button-primary" onClick={openCreate} disabled={type !== 'inventory' && !horses.length}><Plus size={17} /> Add {type === 'nutrition' ? 'plan' : type === 'training' ? 'session' : type === 'expenses' ? 'expense' : 'item'}</button></section>
    <section className="operation-summary-grid">
      <article className="operation-summary"><div className="operation-icon"><Icon size={20} /></div><span>RECORDS</span><strong>{items.length}</strong><small>Saved in your stable workspace</small></article>
      {type === 'inventory' && <article className="operation-summary"><div className="operation-icon warning"><AlertTriangle size={20} /></div><span>LOW STOCK</span><strong>{lowStock}</strong><small>Items at or below reorder level</small></article>}
      {type === 'expenses' && <article className="operation-summary"><div className="operation-icon"><Wallet size={20} /></div><span>RECORDED TOTAL</span><strong>{money(totalExpenses)}</strong><small>All expenses in this list</small></article>}
      {type === 'training' && <article className="operation-summary"><div className="operation-icon"><Activity size={20} /></div><span>TRAINING MINUTES</span><strong>{items.reduce((sum, item) => sum + Number(item.durationMinutes || 0), 0)}</strong><small>Total duration logged</small></article>}
      {type === 'nutrition' && <article className="operation-summary"><div className="operation-icon"><CalendarDays size={20} /></div><span>ACTIVE PLANS</span><strong>{items.filter((item) => item.active !== false).length}</strong><small>Current feeding routines</small></article>}
    </section>
    <div className="toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records..." /></div><span className="result-count">{filtered.length} records</span></div>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader" />Loading your records...</div> : filtered.length ? <div className="operation-grid">{filtered.map((item) => {
      const title = item.foodName || item.activity || item.description || item.name;
      const low = type === 'inventory' && Number(item.quantity) <= Number(item.reorderLevel);
      return <article className="operation-card" key={item._id}>
        <div className="operation-card-top"><div className="operation-card-icon"><Icon size={18} /></div><div className="operation-actions"><button className="icon-button" title="Edit" onClick={() => openEdit(item)}><Edit3 size={15} /></button><button className="icon-button danger-icon" title="Delete" onClick={() => remove(item)}><Trash2 size={15} /></button></div></div>
        <h3>{title}</h3>
        <p>{item.horse?.name ? `${item.horse.name} · ` : ''}{item.category || item.type || item.frequency || item.intensity || 'Stable record'}</p>
        <div className="operation-card-meta">
          {type === 'nutrition' && <><span>{item.amount} {item.unit} · {item.frequency}</span><span>Feeding time {item.feedingTime || '—'}</span></>}
          {type === 'training' && <><span>{dateText(item.date)} · {item.durationMinutes || 0} min</span><span>{item.intensity || 'Moderate'} intensity{item.trainer ? ` · ${item.trainer}` : ''}</span></>}
          {type === 'expenses' && <><span>{money(item.amount)} · {item.paymentStatus || 'Paid'}</span><span>{dateText(item.date)}{item.vendor ? ` · ${item.vendor}` : ''}</span></>}
          {type === 'inventory' && <><span className={low ? 'low-stock-text' : ''}>{item.quantity} {item.unit} available {low ? '· Reorder soon' : ''}</span><span>Reorder level {item.reorderLevel ?? 1}{item.supplier ? ` · ${item.supplier}` : ''}</span></>}
        </div>
        {item.notes && <div className="operation-notes">{item.notes}</div>}
        {type === 'inventory' && low && <span className="low-stock-pill"><AlertTriangle size={12} /> Low stock</span>}
      </article>;
    })}</div> : <div className="empty-state"><div className="empty-illustration">{type === 'nutrition' ? '🌾' : type === 'training' ? '🏇' : type === 'expenses' ? '₹' : '📦'}</div><h3>No records yet</h3><p>{type === 'inventory' ? 'Add your first supply to start tracking stock.' : 'Add a record to keep your stable organised.'}</p><button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add first record</button></div>}

    {open && <Modal title={`${editing ? 'Edit' : 'Add'} ${type === 'nutrition' ? 'feeding plan' : type === 'training' ? 'training session' : type === 'expenses' ? 'expense' : 'inventory item'}`} onClose={() => setOpen(false)} wide><form className="form-grid" onSubmit={submit}>
      {config.fields.map((field) => <label key={field.key} className={`field ${field.full ? 'full-field' : ''}`}>{field.label}
        {field.type === 'horse' ? <select name={field.key} value={form[field.key] || ''} onChange={change} required={field.required}><option value="">{field.optional ? 'No horse selected' : 'Select horse'}</option>{horses.map((horse) => <option key={horse._id} value={horse._id}>{horse.name}</option>)}</select>
          : field.type === 'select' ? <select name={field.key} value={form[field.key] ?? ''} onChange={change}>{field.options.map((option) => <option key={option}>{option}</option>)}</select>
            : field.type === 'textarea' ? <textarea name={field.key} rows="3" value={form[field.key] ?? ''} onChange={change} placeholder="Add useful details..." />
              : <input type={field.type || 'text'} name={field.key} value={form[field.key] ?? ''} onChange={change} placeholder={field.placeholder || ''} required={field.required} min={field.type === 'number' ? '0' : undefined} step={field.type === 'number' ? 'any' : undefined} />}
      </label>)}
      <div className="form-actions full-field"><button type="button" className="button button-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Save record'}</button></div>
    </form></Modal>}
  </div>;
}
