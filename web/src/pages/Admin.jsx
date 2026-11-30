import { useEffect, useState } from 'react';
import { Activity, CalendarDays, ClipboardList, DollarSign, Eye, HeartPulse, Package, Search, ShieldCheck, Users } from 'lucide-react';
import { api, getErrorMessage } from '../api';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
const dateText = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [horses, setHorses] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [stats, userData, horseData, appointmentData] = await Promise.all([
        api.get('/admin/overview'), api.get('/admin/users'), api.get('/admin/horses'), api.get('/admin/appointments')
      ]);
      setOverview(stats.data); setUsers(userData.data.users || []); setHorses(horseData.data.horses || []); setAppointments(appointmentData.data.appointments || []); setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const updateUser = async (id, updates) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}`, updates);
      setUsers((old) => old.map((user) => user._id === id ? data.user : user));
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
  };
  const visibleUsers = users.filter((user) => `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query.toLowerCase()));
  const stats = overview?.stats || {};

  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">HORSE HAVEN · PLATFORM CONTROL</span><h1>Admin console</h1><p>Manage access, monitor activity and keep the platform running smoothly.</p></div><button className="button button-ghost" onClick={load}><Activity size={16} /> Refresh data</button></section>
    <div className="admin-tabs">{[['overview','Overview'],['users','Users'],['horses','Horses'],['appointments','Appointments']].map(([key,label]) => <button key={key} className={tab === key ? 'selected' : ''} onClick={() => { setTab(key); setQuery(''); }}>{label}</button>)}</div>
    {error && <div className="notice error-notice">{error}</div>}
    {loading ? <div className="loading-state"><div className="loader" />Loading platform data...</div> : <>
      {tab === 'overview' && <>
        <section className="admin-stat-grid">
          <AdminStat label="Total users" value={stats.users} icon={Users} tone="sage" />
          <AdminStat label="Horse owners" value={stats.owners} icon={HeartPulse} tone="peach" />
          <AdminStat label="Veterinarians" value={stats.vets} icon={ShieldCheck} tone="lavender" />
          <AdminStat label="Registered horses" value={stats.horses} icon={Activity} tone="sage" />
          <AdminStat label="Care records" value={stats.careRecords} icon={ClipboardList} tone="peach" />
          <AdminStat label="Upcoming visits" value={stats.pendingAppointments} icon={CalendarDays} tone="lavender" />
          <AdminStat label="Recorded expenses" value={money(stats.totalExpenses)} icon={DollarSign} tone="sage" />
          <AdminStat label="Low-stock items" value={stats.lowStockCount} icon={Package} tone="peach" />
        </section>
        <div className="admin-panels"><section className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">LATEST SIGN-UPS</span><h3>Recent users</h3></div><button className="text-link" onClick={() => setTab('users')}>Manage users <Eye size={14} /></button></div>{(overview?.recentUsers || []).map((user) => <div className="admin-list-row" key={user._id}><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div className="admin-row-main"><strong>{user.name}</strong><span>{user.email}</span></div><span className={`role-pill role-${user.role?.toLowerCase()}`}>{user.role}</span></div>)}</section>
          <section className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">STABLE ACTIVITY</span><h3>Recent appointments</h3></div><button className="text-link" onClick={() => setTab('appointments')}>View all <Eye size={14} /></button></div>{(overview?.recentAppointments || []).map((item) => <div className="admin-list-row" key={item._id}><div className="operation-icon"><CalendarDays size={17}/></div><div className="admin-row-main"><strong>{item.title}</strong><span>{item.horse?.name || 'Horse'} · {item.owner?.name || 'Owner'} · {dateText(item.date)}</span></div><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></div>)}</section></div>
      </>}
      {tab === 'users' && <section className="panel table-panel"><div className="panel-heading"><div><span className="eyebrow">ACCESS CONTROL</span><h3>Manage users</h3></div><span className="result-count">{visibleUsers.length} users</span></div><div className="search-box table-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or role..."/></div><div className="table-scroll"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead><tbody>{visibleUsers.map((user) => <tr key={user._id}><td><strong>{user.name}</strong><small>{user.email}</small></td><td><select className="compact-select" value={user.role} onChange={(event) => updateUser(user._id, { role: event.target.value })}><option>OWNER</option><option>VET</option><option>ADMIN</option></select></td><td><span className={`status-pill ${user.isActive ? 'status-completed' : 'status-cancelled'}`}>{user.isActive ? 'Active' : 'Blocked'}</span></td><td>{dateText(user.createdAt)}</td><td><button className={`button ${user.isActive ? 'button-ghost' : 'button-primary'} small-button`} onClick={() => updateUser(user._id, { isActive: !user.isActive })}>{user.isActive ? 'Block access' : 'Activate'}</button></td></tr>)}</tbody></table></div></section>}
      {tab === 'horses' && <section className="panel table-panel"><div className="panel-heading"><div><span className="eyebrow">ALL REGISTERED PROFILES</span><h3>Horse directory</h3></div><span className="result-count">{horses.length} horses</span></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Horse</th><th>Breed</th><th>Owner</th><th>Weight</th><th>Created</th></tr></thead><tbody>{horses.map((horse) => <tr key={horse._id}><td><strong>{horse.name}</strong><small>{horse.sex} · {horse.color || 'Colour not set'}</small></td><td>{horse.breed}</td><td>{horse.owner?.name || '—'}<small>{horse.owner?.email || ''}</small></td><td>{horse.weightKg ? `${horse.weightKg} kg` : '—'}</td><td>{dateText(horse.createdAt)}</td></tr>)}</tbody></table></div></section>}
      {tab === 'appointments' && <section className="panel table-panel"><div className="panel-heading"><div><span className="eyebrow">PLATFORM SCHEDULE</span><h3>All appointments</h3></div><span className="result-count">{appointments.length} visits</span></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Visit</th><th>Horse / Owner</th><th>Veterinarian</th><th>Date</th><th>Status</th></tr></thead><tbody>{appointments.map((item) => <tr key={item._id}><td><strong>{item.title}</strong><small>{item.type}</small></td><td>{item.horse?.name || '—'}<small>{item.owner?.name || '—'}</small></td><td>{item.assignedVet?.name || 'Not assigned'}</td><td>{dateText(item.date)}</td><td><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></td></tr>)}</tbody></table></div></section>}
    </>}
  </div>;
}

function AdminStat({ label, value, icon: Icon, tone }) {
  return <article className="admin-stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><span>{label}</span><strong>{value ?? 0}</strong></article>;
}
