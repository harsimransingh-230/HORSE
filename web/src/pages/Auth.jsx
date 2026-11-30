import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Heart, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const update = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try { await login(form); navigate('/', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  return <AuthShell mode="login"><form className="auth-form" onSubmit={submit}><div className="auth-heading"><span className="eyebrow">WELCOME BACK</span><h1>Your stable,<br /><em>right where you left it.</em></h1><p>Sign in to keep every little detail of their care close.</p></div>
    {error && <div className="notice error-notice">{error}</div>}
    <label className="auth-field"><span>Email address</span><div className="auth-input"><Mail size={17} /><input type="email" name="email" value={form.email} onChange={update} required placeholder="you@example.com" autoComplete="email" /></div></label>
    <label className="auth-field"><span>Password</span><div className="auth-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={update} required placeholder="Your password" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password"><Eye size={17} /></button></div></label>
    <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in to Horse Haven'} <ArrowRight size={17} /></button>
    <p className="auth-switch">New to Horse Haven? <Link to="/register">Create an account</Link></p>
    <div className="demo-note"><strong>Demo accounts (run backend seed first)</strong><span>Owner: demo@horsecare.com · HorseCare@123</span><span>Admin: admin@horsecare.com · HorseAdmin@123</span><span>Vet: vet@horsecare.com · HorseVet@123</span></div>
  </form></AuthShell>;
}

export function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const update = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try { await register(form); navigate('/', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  return <AuthShell mode="register"><form className="auth-form" onSubmit={submit}><div className="auth-heading"><span className="eyebrow">A LOVELY PLACE TO BEGIN</span><h1>Make room for<br /><em>good horse care.</em></h1><p>Create your account and bring your stable into one organised home.</p></div>
    {error && <div className="notice error-notice">{error}</div>}
    <label className="auth-field"><span>Your name</span><div className="auth-input"><UserRound size={17} /><input name="name" value={form.name} onChange={update} required minLength="2" placeholder="Alex Morgan" autoComplete="name" /></div></label>
    <label className="auth-field"><span>Email address</span><div className="auth-input"><Mail size={17} /><input type="email" name="email" value={form.email} onChange={update} required placeholder="you@example.com" autoComplete="email" /></div></label>
    <label className="auth-field"><span>Password</span><div className="auth-input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={update} required minLength="8" placeholder="At least 8 characters" autoComplete="new-password" /><button type="button" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
    <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Creating account...' : 'Create my account'} <ArrowRight size={17} /></button>
    <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
  </form></AuthShell>;
}

function AuthShell({ children, mode }) {
  return <div className="auth-shell"><div className="auth-visual"><div className="auth-brand"><div className="brand-mark"><Heart size={21} fill="currentColor" /></div><div><strong>horse haven</strong><span>CARE, MADE SIMPLE</span></div></div><div className="auth-visual-copy"><span className="eyebrow">A LITTLE MORE PEACE OF MIND</span><h2>Because they<br />deserve <em>the best.</em></h2><p>Thoughtful tools for the people who care for horses. Keep the important things together, and enjoy more of the moments that matter.</p><div className="visual-points"><span><Heart size={15} /> Made for horse people</span><span><LockKeyhole size={15} /> Your records, kept private</span></div></div><div className="auth-landscape"><div className="auth-sun" /><div className="auth-hill one" /><div className="auth-hill two" /><div className="auth-horse">🐎</div><div className="auth-quote">“Great care is built from little things.”</div></div><div className="auth-visual-foot">HORSE HAVEN <span>·</span> CARE WELL, EVERY DAY</div></div><div className="auth-content"><div className="auth-mobile-brand"><Heart size={18} fill="currentColor" /> horse haven</div>{children}<div className="auth-content-foot">By continuing, you agree to use Horse Haven responsibly and keep your account secure.</div></div></div>;
}
