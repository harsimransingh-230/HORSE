import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Horses from './pages/Horses';
import Care from './pages/Care';
import Appointments from './pages/Appointments';
import Operations from './pages/Operations';
import Admin from './pages/Admin';
import Vet from './pages/Vet';
import Reminders from './pages/Reminders';
import Assistant from './pages/Assistant';
import { Login, Register } from './pages/Auth';

function RoleRedirect() {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return <Navigate to={user?.role === 'ADMIN' ? '/admin' : user?.role === 'VET' ? '/vet' : '/'} replace />;
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<ProtectedRoute roles={['OWNER']} />}>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/horses" element={<Horses />} />
        <Route path="/care" element={<Care />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/nutrition" element={<Operations type="nutrition" />} />
        <Route path="/training" element={<Operations type="training" />} />
        <Route path="/expenses" element={<Operations type="expenses" />} />
        <Route path="/inventory" element={<Operations type="inventory" />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/assistant" element={<Assistant />} />
      </Route>
    </Route>
    <Route element={<ProtectedRoute roles={['ADMIN']} />}>
      <Route element={<Layout />}><Route path="/admin" element={<Admin />} /></Route>
    </Route>
    <Route element={<ProtectedRoute roles={['VET']} />}>
      <Route element={<Layout />}><Route path="/vet" element={<Vet />} /></Route>
    </Route>
    <Route path="*" element={<RoleRedirect />} />
  </Routes>;
}
