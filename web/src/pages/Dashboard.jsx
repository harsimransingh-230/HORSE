import { useEffect, useState } from 'react';
import { Activity, ArrowRight, CalendarClock, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, HeartPulse, Plus, Sparkles, Users, Wallet } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard').then(({ data: result }) => setData(result)).catch((err) => setError(getErrorMessage(err))).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state"><div className="loader" />Loading your stable...</div>;
  if (error) return <div className="notice error-notice">{error} <button onClick={() => window.location.reload()}>Try again</button></div>;

  const stats = data?.stats || {};
  return (
    <div className="page-content">
      <section className="welcome-row"><div><span className="eyebrow">MONDAY, MADE MANAGEABLE</span><h1>Good to see you, {user?.name?.split(' ')[0] || 'friend'} <span className="wave">✳</span></h1><p>Here's a little look at how your herd is doing today.</p></div><button className="button button-primary" onClick={() => navigate('/horses')}><Plus size={17} /> Add a horse</button></section>

      <section className="hero-panel"><div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> YOUR STABLE AT A GLANCE</span><h2>Healthy horses.<br /><em>Happier days.</em></h2><p>All the little things that make a big difference, thoughtfully organised in one place.</p><button className="hero-link" onClick={() => navigate('/care')}>Explore care records <ArrowRight size={16} /></button></div><div className="hero-art"><div className="sun-orb" /><div className="hill hill-back" /><div className="hill hill-front" /><div className="hero-horse">🐎</div><div className="hero-stamp"><HeartPulse size={16} /> CARE IS LOVE</div></div></section>

      <section className="stats-grid">
        <StatCard label="Horses in your care" value={stats.horseCount ?? 0} note="Your lovely herd" icon={Users} tone="sage" />
        <StatCard label="Care activities" value={stats.careCount ?? 0} note="Records kept up to date" icon={ClipboardList} tone="peach" />
        <StatCard label="Upcoming visits" value={stats.upcomingCount ?? 0} note="Scheduled appointments" icon={CalendarClock} tone="lavender" />
      </section>

      <section className="dashboard-columns">
        <article className="panel appointments-panel"><div className="panel-heading"><div><span className="eyebrow">COMING UP</span><h3>Next appointments</h3></div><Link className="text-link" to="/appointments">View calendar <ArrowRight size={15} /></Link></div>
          {data?.upcomingAppointments?.length ? <div className="appointment-list">{data.upcomingAppointments.map((item) => <div className="appointment-row" key={item._id}><div className="date-tile"><strong>{new Date(item.date).getDate()}</strong><span>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' })}</span></div><div className="appointment-info"><strong>{item.title}</strong><span>{item.horse?.name || 'Horse'} · {item.type}</span></div><div className="appointment-time">{item.time || '09:00'}<span>{item.location || 'Location not set'}</span></div></div>)}</div> : <div className="empty-inline"><CalendarDays size={23} /><strong>No upcoming visits</strong><span>Enjoy a quiet week, or add your next appointment.</span><button className="button button-light" onClick={() => navigate('/appointments')}>Add appointment</button></div>}
        </article>
        <article className="panel care-panel"><div className="panel-heading"><div><span className="eyebrow">STAY ON TRACK</span><h3>Care due soon</h3></div><Link className="icon-link" to="/care"><ArrowRight size={17} /></Link></div>
          {data?.dueCare?.length ? <div className="due-list">{data.dueCare.map((item) => <div className="due-row" key={item._id}><div className="due-icon"><Activity size={17} /></div><div className="due-info"><strong>{item.title}</strong><span>{item.horse?.name || 'Horse'}</span></div><span className="due-date">{dateLabel(item.nextDueDate)}</span></div>)}</div> : <div className="calm-empty"><div className="calm-check"><CheckCircle2 size={24} /></div><strong>You're all caught up</strong><span>No care tasks due in the next 7 days.</span></div>}
        </article>
      </section>

      <section className="bottom-banner"><div className="banner-icon"><HeartPulse size={21} /></div><div><strong>A little care goes a long way.</strong><span>Keep health notes, visits, and important dates close at hand.</span></div><button onClick={() => navigate('/care')}>Manage care <ChevronRight size={16} /></button></section>
    </div>
  );
}
