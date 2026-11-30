import { useEffect, useState } from 'react';
import { AlertTriangle, Bell, CalendarDays, CheckCircle2, Package, Syringe } from 'lucide-react';
import { api, getErrorMessage } from '../api';

const dateText = (value) => value ? new Date(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Action needed';
const icons = { care: Syringe, appointment: CalendarDays, inventory: Package };

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/reminders').then(({ data }) => setReminders(data.reminders || [])).catch((err) => setError(getErrorMessage(err))).finally(() => setLoading(false));
  }, []);
  const overdueCount = reminders.filter((item) => item.overdue).length;
  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">A LITTLE NUDGE, RIGHT ON TIME</span><h1>Smart reminders</h1><p>Upcoming care, appointments and stock levels gathered in one helpful list.</p></div><div className="reminder-count"><Bell size={18}/><strong>{reminders.length}</strong><span>TO REVIEW</span></div></section>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader"/>Checking your reminders...</div> : <>
      <div className="reminder-summary"><div><strong>{overdueCount}</strong><span>Needs attention</span></div><div><strong>{reminders.length - overdueCount}</strong><span>Coming up</span></div><div><strong>30 days</strong><span>Reminder window</span></div></div>
      {reminders.length ? <div className="reminder-list">{reminders.map((item) => { const Icon = icons[item.kind] || Bell; return <article className={`reminder-card ${item.overdue ? 'reminder-overdue' : ''}`} key={item.id}><div className="reminder-icon"><Icon size={19}/></div><div className="reminder-content"><div className="reminder-heading"><strong>{item.title}</strong><span className={`status-pill ${item.overdue ? 'status-cancelled' : 'status-completed'}`}>{item.overdue ? 'Needs attention' : 'Upcoming'}</span></div><p>{[item.horse, item.detail].filter(Boolean).join(' · ')}</p><small>{dateText(item.dueDate)}</small></div></article>; })}</div> : <div className="empty-state"><div className="empty-illustration"><CheckCircle2 size={34}/></div><h3>All caught up</h3><p>No due care, upcoming visits or low-stock items were found for the next 30 days.</p></div>}
    </>}
  </div>;
}
