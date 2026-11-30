import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, CalendarDays, ChevronRight, CircleHelp, ClipboardList, Heart, LayoutDashboard,
  LogOut, Menu, Package, Utensils, Dumbbell, Wallet, ShieldCheck, Users, Stethoscope, X, Bell, Bot
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const ownerLinks = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/horses', label: 'My horses', icon: Users },
  { to: '/care', label: 'Health records', icon: ClipboardList },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/nutrition', label: 'Nutrition plans', icon: Utensils },
  { to: '/training', label: 'Training log', icon: Dumbbell },
  { to: '/expenses', label: 'Expenses', icon: Wallet },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/reminders', label: 'Smart reminders', icon: Bell },
  { to: '/assistant', label: 'AI care assistant', icon: Bot }
];
const roleLinks = {
  ADMIN: [{ to: '/admin', label: 'Admin console', icon: ShieldCheck, end: true }],
  VET: [{ to: '/vet', label: 'Vet workspace', icon: Stethoscope, end: true }]
};
const pageTitles = {
  '/': 'Overview', '/horses': 'My horses', '/care': 'Health records', '/appointments': 'Appointments',
  '/nutrition': 'Nutrition plans', '/training': 'Training log', '/expenses': 'Expenses', '/inventory': 'Inventory', '/reminders': 'Smart reminders', '/assistant': 'AI care assistant',
  '/admin': 'Admin console', '/vet': 'Veterinarian workspace'
};

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Horse Haven';
  const links = user?.role === 'OWNER' ? ownerLinks : roleLinks[user?.role] || ownerLinks;
  const roleLabel = user?.role === 'ADMIN' ? 'PLATFORM ADMIN' : user?.role === 'VET' ? 'VETERINARIAN' : 'HORSE OWNER';
  const signOut = () => { logout(); navigate('/login'); };

  return <div className="app-shell">
    {menuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Heart size={21} fill="currentColor" /></div><div><strong>horse haven</strong><span>CARE, MADE SIMPLE</span></div><button className="sidebar-close icon-button" onClick={() => setMenuOpen(false)}><X size={19} /></button></div>
      <div className="side-label">{user?.role === 'OWNER' ? 'MY STABLE' : 'WORKSPACE'}</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-tip"><div className="tip-icon"><ShieldCheck size={18} /></div><strong>{user?.role === 'ADMIN' ? 'Platform overview' : user?.role === 'VET' ? 'Care with context' : 'Care with confidence'}</strong><p>{user?.role === 'ADMIN' ? 'Manage platform access and monitor stable activity.' : user?.role === 'VET' ? 'Review only the horses and visits assigned to you.' : 'Keep every health note and important date in one calm place.'}</p></div>
      <div className="sidebar-bottom"><button className="nav-link" onClick={() => navigate(user?.role === 'OWNER' ? '/appointments' : user?.role === 'ADMIN' ? '/admin' : '/vet')}><CircleHelp size={18} /><span>Help & workspace</span></button><div className="profile-mini"><div className="avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'H'}</div><div className="profile-details"><strong>{user?.name || 'Horse Haven user'}</strong><span>{roleLabel}</span></div><button className="icon-button logout-button" title="Sign out" onClick={signOut}><LogOut size={17} /></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div><span className="breadcrumb">HORSE HAVEN <span>/</span></span><strong>{title}</strong></div><div className="topbar-actions"><span className="today-pill"><span className="pulse-dot" /> {roleLabel}</span><div className="avatar top-avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'H'}</div></div></header>
      <div className="page-wrap"><Outlet /></div>
      <footer className="footer">Made for the love of horses <Heart size={13} fill="currentColor" /> <span>Horse Haven · Care well, every day</span></footer>
    </main>
  </div>;
}
