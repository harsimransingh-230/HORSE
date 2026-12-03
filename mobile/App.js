import React, { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import * as SplashScreen from 'expo-splash-screen';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal as RNModal, Platform, Pressable,
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions
} from 'react-native';
import { apiRequest, clearToken, getToken, saveToken } from './api';

const nativeSplashStartedAt = Date.now();
SplashScreen.preventAutoHideAsync().catch(() => {});

// React Native Firebase is a native module and is not present in Expo Go.
// Load it only when phone authentication is used so the rest of the app can
// still start in Expo Go (and in browser previews).
const loadFirebaseAuth = () => import('@react-native-firebase/auth');

const C = {
  bg: '#F4F6F0', paper: '#FFFFFF', ink: '#2D4034', muted: '#87948A',
  green: '#315A47', greenDark: '#244635', greenSoft: '#EAF1E8',
  line: '#E8ECE4', peach: '#F8EDE4', lavender: '#EFEDF6', sand: '#F5F0E6',
  danger: '#B75E51', gold: '#A27B4F'
};

const TABS = [
  { key: 'home', label: 'Home', icon: '⌂' },
  { key: 'horses', label: 'Horses', icon: '♞' },
  { key: 'care', label: 'Care', icon: '♡' },
  { key: 'appointments', label: 'Visits', icon: '▦' },
  { key: 'track', label: 'Track', icon: '⌖' },
  { key: 'more', label: 'More', icon: '•••' }
];
const ADMIN_TABS = [{ key: 'admin', label: 'Admin', icon: '◆' }];
const VET_TABS = [{ key: 'vet', label: 'Vet desk', icon: '✚' }];

const dateLabel = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const shortDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';

export default function App() {
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('home');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [phoneStep, setPhoneStep] = useState('closed');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [phoneConfirmation, setPhoneConfirmation] = useState(null);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneOtpExpiresAt, setPhoneOtpExpiresAt] = useState(0);
  const [phoneResendAt, setPhoneResendAt] = useState(0);
  const [phoneClock, setPhoneClock] = useState(Date.now());
  const [dashboard, setDashboard] = useState(null);
  const [horses, setHorses] = useState([]);
  const [records, setRecords] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [feedingPlans, setFeedingPlans] = useState([]);
  const [trainingSessions, setTrainingSessions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [vets, setVets] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [vetOverview, setVetOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formType, setFormType] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [initialForm, setInitialForm] = useState({});
  const [accountOpen, setAccountOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const remainingSplashTime = Math.max(0, 4000 - (Date.now() - nativeSplashStartedAt));
    const timer = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), remainingSplashTime);
    return () => clearTimeout(timer);
  }, []);

  const loadData = useCallback(async (showLoader = true, role = user?.role || 'OWNER') => {
    if (showLoader) setLoading(true);
    try {
      if (role === 'ADMIN') {
        const [summary, userData] = await Promise.all([apiRequest('/admin/overview'), apiRequest('/admin/users')]);
        setAdminOverview(summary); setAdminUsers(userData.users || []); setTab('admin');
        return;
      }
      if (role === 'VET') {
        const [summary, visitData, horseData] = await Promise.all([apiRequest('/vet/overview'), apiRequest('/vet/appointments'), apiRequest('/vet/horses')]);
        setVetOverview(summary); setAppointments(visitData.appointments || []); setHorses(horseData.horses || []); setTab('vet');
        return;
      }
      const [dash, horseData, careData, appointmentData, feedingData, trainingData, expenseData, inventoryData, reminderData, vetData, activityData] = await Promise.all([
        apiRequest('/dashboard'), apiRequest('/horses'), apiRequest('/care-records'), apiRequest('/appointments'),
        apiRequest('/feeding-plans'), apiRequest('/training-sessions'), apiRequest('/expenses'), apiRequest('/inventory'), apiRequest('/reminders'), apiRequest('/directory/vets'), apiRequest('/activities')
      ]);
      setDashboard(dash); setHorses(horseData.horses || []); setRecords(careData.records || []); setAppointments(appointmentData.appointments || []);
      setFeedingPlans(feedingData.items || []); setTrainingSessions(trainingData.items || []); setExpenses(expenseData.items || []); setInventory(inventoryData.items || []); setReminders(reminderData.reminders || []); setVets(vetData.vets || []); setActivities(activityData.activities || []);
    } catch (error) {
      Alert.alert('Could not load your workspace', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.role]);

  useEffect(() => {
    (async () => {
      try {
        const saved = await getToken();
        if (!saved) return;
        const result = await apiRequest('/auth/me');
        setToken(saved);
        setUser(result.user);
        await loadData(false, result.user.role);
      } catch {
        await clearToken();
      } finally {
        setBooting(false);
      }
    })();
  }, [loadData]);

  const handleAuth = async () => {
    setAuthError('');
    if (!authForm.email.trim() || !authForm.password) return setAuthError('Enter your email and password.');
    if (authMode === 'register' && authForm.name.trim().length < 2) return setAuthError('Enter your name.');
    if (authMode === 'register' && authForm.password.length < 8) return setAuthError('Password must contain at least 8 characters.');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const result = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(authForm) });
      await finishSignIn(result);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const finishSignIn = async (result) => {
    await saveToken(result.token);
    setToken(result.token);
    setUser(result.user);
    setAuthForm({ name: '', email: '', password: '' });
    setPhoneStep('closed');
    setPhoneConfirmation(null);
    await loadData(false, result.user.role);
  };

  const beginPhoneVerification = async () => {
    setPhoneError('');
    const normalized = phoneNumber.trim().replace(/[\s()-]/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
      setPhoneError('Enter your number in international format, including + and country code.');
      return;
    }
    setPhoneNumber(normalized);
    setPhoneLoading(true);
    try {
      const { getAuth, signInWithPhoneNumber } = await loadFirebaseAuth();
      const confirmation = await signInWithPhoneNumber(getAuth(), normalized);
      setPhoneConfirmation(confirmation);
      setPhoneOtp('');
      setPhoneOtpExpiresAt(Date.now() + 5 * 60 * 1000);
      setPhoneResendAt(Date.now() + 60 * 1000);
      setPhoneStep('otp');
    } catch (error) {
      setPhoneError(error.message?.includes('Native module')
        ? 'Phone sign-in needs the Horse Haven development build. Install that build instead of opening the app in Expo Go.'
        : error.message || 'Could not send a verification code. Check the number and try again.');
    } finally {
      setPhoneLoading(false);
    }
  };

  const verifyPhoneCode = async () => {
    setPhoneError('');
    if (phoneClock >= phoneOtpExpiresAt) { setPhoneError('This code has expired. Request a new code to continue.'); return; }
    if (phoneOtp.length !== 6) { setPhoneError('Enter all 6 digits from the text message.'); return; }
    setPhoneLoading(true);
    try {
      const credential = await phoneConfirmation.confirm(phoneOtp);
      const firebaseToken = await credential.user.getIdToken();
      const result = await apiRequest('/auth/phone', {
        method: 'POST',
        body: JSON.stringify({ name: phoneName.trim() }),
        headers: { Authorization: `Bearer ${firebaseToken}` }
      });
      await finishSignIn(result);
      setPhoneName('');
    } catch (error) {
      setPhoneError(error.message || 'That code could not be verified. Try again or request a new code.');
    } finally {
      setPhoneLoading(false);
    }
  };

  const resendPhoneCode = async () => {
    if (phoneClock < phoneResendAt || phoneLoading) return;
    setPhoneError('');
    setPhoneLoading(true);
    try {
      const { getAuth, signInWithPhoneNumber } = await loadFirebaseAuth();
      const confirmation = await signInWithPhoneNumber(getAuth(), phoneNumber);
      setPhoneConfirmation(confirmation);
      setPhoneOtp('');
      setPhoneOtpExpiresAt(Date.now() + 5 * 60 * 1000);
      setPhoneResendAt(Date.now() + 60 * 1000);
    } catch (error) {
      setPhoneError(error.message?.includes('Native module')
        ? 'Phone sign-in needs the Horse Haven development build. Install that build instead of opening the app in Expo Go.'
        : error.message || 'Could not resend the code. Please wait a moment and try again.');
    } finally {
      setPhoneLoading(false);
    }
  };

  useEffect(() => {
    if (phoneStep !== 'otp') return undefined;
    const timer = setInterval(() => setPhoneClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [phoneStep]);

  const closePhoneSignIn = () => {
    setPhoneStep('closed'); setPhoneError(''); setPhoneOtp(''); setPhoneConfirmation(null);
  };

  const signOut = () => Alert.alert('Sign out?', 'You can sign back in any time.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: async () => {
      await clearToken(); setToken(null); setUser(null); setDashboard(null); setActivities([]);
      setHorses([]); setRecords([]); setAppointments([]); setFeedingPlans([]); setTrainingSessions([]); setExpenses([]); setInventory([]); setReminders([]); setVets([]); setAdminOverview(null); setAdminUsers([]); setVetOverview(null); setTab('home');
    } }
  ]);

  const updatePassword = async () => {
    setPasswordError('');
    if (!passwordForm.currentPassword || !passwordForm.newPassword) return setPasswordError('Enter your current and new password.');
    if (passwordForm.newPassword.length < 8) return setPasswordError('New password must contain at least 8 characters.');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return setPasswordError('The new passwords do not match.');
    setPasswordSaving(true);
    try {
      const result = await apiRequest('/auth/password', { method: 'PATCH', body: JSON.stringify({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword }) });
      setPasswordOpen(false); setAccountOpen(false); setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      Alert.alert('Password changed', result.message || 'Your password has been updated.');
    } catch (error) { setPasswordError(error.message); }
    finally { setPasswordSaving(false); }
  };

  const openForm = (type, item = null) => {
    if (!horses.length && ['care', 'appointment', 'feeding', 'training'].includes(type)) {
      Alert.alert('Add a horse first', 'Create a horse profile before adding care or appointments.');
      return;
    }
    setFormType(type);
    setEditingId(item?._id || null);
    if (type === 'horse') {
      setInitialForm(item ? {
        name: item.name || '', breed: item.breed || '', sex: item.sex || 'Mare',
        birthDate: item.birthDate?.slice(0, 10) || '', color: item.color || '',
        weightKg: item.weightKg == null ? '' : String(item.weightKg), photoUrl: item.photoUrl || '', notes: item.notes || ''
      } : { name: '', breed: '', sex: 'Mare', birthDate: '', color: '', weightKg: '', photoUrl: '', notes: '' });
    } else if (type === 'care') {
      setInitialForm(item ? {
        horse: item.horse?._id || '', type: item.type || 'Vaccination', title: item.title || '',
        date: item.date?.slice(0, 10) || '', nextDueDate: item.nextDueDate?.slice(0, 10) || '',
        provider: item.provider || '', cost: String(item.cost ?? ''), notes: item.notes || ''
      } : { horse: horses[0]?._id || '', type: 'Vaccination', title: '', date: new Date().toISOString().slice(0, 10), nextDueDate: '', provider: '', cost: '', notes: '' });
    } else if (type === 'appointment') {
      setInitialForm(item ? {
        horse: item.horse?._id || '', assignedVet: item.assignedVet?._id || '', title: item.title || '', type: item.type || 'Veterinarian',
        date: item.date?.slice(0, 10) || '', time: item.time || '09:00', location: item.location || '',
        status: item.status || 'Scheduled', notes: item.notes || ''
      } : { horse: horses[0]?._id || '', assignedVet: '', title: '', type: 'Veterinarian', date: new Date().toISOString().slice(0, 10), time: '09:00', location: '', status: 'Scheduled', notes: '' });
    } else if (type === 'feeding') {
      setInitialForm(item ? { horse: item.horse?._id || '', foodName: item.foodName || '', amount: String(item.amount ?? ''), unit: item.unit || 'kg', frequency: item.frequency || 'Twice daily', feedingTime: item.feedingTime || '08:00', notes: item.notes || '' } : { horse: horses[0]?._id || '', foodName: '', amount: '', unit: 'kg', frequency: 'Twice daily', feedingTime: '08:00', notes: '' });
    } else if (type === 'training') {
      setInitialForm(item ? { horse: item.horse?._id || '', activity: item.activity || '', date: item.date?.slice(0, 10) || '', durationMinutes: String(item.durationMinutes ?? 30), intensity: item.intensity || 'Moderate', distanceKm: String(item.distanceKm ?? 0), trainer: item.trainer || '', notes: item.notes || '' } : { horse: horses[0]?._id || '', activity: '', date: new Date().toISOString().slice(0, 10), durationMinutes: '30', intensity: 'Moderate', distanceKm: '0', trainer: '', notes: '' });
    } else if (type === 'expense') {
      setInitialForm(item ? { horse: item.horse?._id || '', description: item.description || '', category: item.category || 'Feed', amount: String(item.amount ?? ''), date: item.date?.slice(0, 10) || '', paymentStatus: item.paymentStatus || 'Paid', vendor: item.vendor || '', notes: item.notes || '' } : { horse: horses[0]?._id || '', description: '', category: 'Feed', amount: '', date: new Date().toISOString().slice(0, 10), paymentStatus: 'Paid', vendor: '', notes: '' });
    } else if (type === 'inventory') {
      setInitialForm(item ? { name: item.name || '', category: item.category || 'Feed', quantity: String(item.quantity ?? 0), unit: item.unit || 'units', reorderLevel: String(item.reorderLevel ?? 1), costPerUnit: String(item.costPerUnit ?? 0), supplier: item.supplier || '', notes: item.notes || '' } : { name: '', category: 'Feed', quantity: '0', unit: 'units', reorderLevel: '1', costPerUnit: '0', supplier: '', notes: '' });
    }
  };

  const closeForm = () => { setFormType(null); setEditingId(null); };
  const saveForm = async (values) => {
    const endpoints = { horse: '/horses', care: '/care-records', appointment: '/appointments', feeding: '/feeding-plans', training: '/training-sessions', expense: '/expenses', inventory: '/inventory' };
    const payload = { ...values };
    if (formType === 'horse') { payload.weightKg = values.weightKg === '' ? null : Number(values.weightKg); payload.birthDate = values.birthDate || null; }
    if (formType === 'care') { payload.cost = values.cost === '' ? 0 : Number(values.cost); payload.nextDueDate = values.nextDueDate || null; }
    ['amount', 'durationMinutes', 'distanceKm', 'quantity', 'reorderLevel', 'costPerUnit'].forEach((key) => { if (payload[key] !== undefined) payload[key] = payload[key] === '' ? 0 : Number(payload[key]); });
    if (payload.horse === '') delete payload.horse;
    if (payload.assignedVet === '') delete payload.assignedVet;
    const endpoint = `${endpoints[formType]}${editingId ? `/${editingId}` : ''}`;
    await apiRequest(endpoint, { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    closeForm();
    await loadData(false);
  };

  const deleteItem = (type, item) => Alert.alert('Delete this item?', `“${item.name || item.title || item.foodName || item.activity || item.description}” will be removed.`, [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => {
      const endpoint = ({ horse: '/horses', care: '/care-records', appointment: '/appointments', feeding: '/feeding-plans', training: '/training-sessions', expense: '/expenses', inventory: '/inventory' })[type];
      try { await apiRequest(`${endpoint}/${item._id}`, { method: 'DELETE' }); await loadData(false); }
      catch (error) { Alert.alert('Could not delete', error.message); }
    } }
  ]);

  if (booting) return <LaunchScreen />;
  if (!token && phoneStep === 'otp') return <OtpScreen value={phoneOtp} onChange={setPhoneOtp} error={phoneError} loading={phoneLoading} onVerify={verifyPhoneCode} onBack={() => setPhoneStep('phone')} phone={phoneNumber} expiresIn={Math.max(0, Math.ceil((phoneOtpExpiresAt - phoneClock) / 1000))} resendIn={Math.max(0, Math.ceil((phoneResendAt - phoneClock) / 1000))} onResend={resendPhoneCode} />;
  if (!token && phoneStep === 'phone') return <PhoneEntryScreen name={phoneName} setName={setPhoneName} phone={phoneNumber} setPhone={setPhoneNumber} error={phoneError} loading={phoneLoading} onContinue={beginPhoneVerification} onBack={closePhoneSignIn} />;
  if (!token) return <AuthScreen
    mode={authMode} setMode={setAuthMode} form={authForm} setForm={setAuthForm}
    error={authError} loading={authLoading} onSubmit={handleAuth} onPhone={() => { setPhoneError(''); setPhoneStep('phone'); }}
  />;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
      <View style={s.header}>
        <View style={s.brandLine}><View style={s.brandIcon}><Text style={s.brandHeart}>♥</Text></View><View><Text style={s.brandName}>horse haven</Text><Text style={s.brandCaption}>CARE, MADE SIMPLE</Text></View></View>
        <Pressable onPress={() => { setAccountOpen(true); setPasswordOpen(false); }} style={s.avatar} accessibilityRole="button" accessibilityLabel="Account options"><Text style={s.avatarText}>{user?.name?.slice(0, 1)?.toUpperCase() || 'H'}</Text></Pressable>
      </View>
      <View style={s.screenTitleRow}><View><Text style={s.screenKicker}>{user?.role === 'ADMIN' ? 'PLATFORM CONTROL' : user?.role === 'VET' ? 'CLINICAL WORKSPACE' : tab === 'home' ? 'YOUR STABLE, AT A GLANCE' : 'HORSE HAVEN WORKSPACE'}</Text><Text style={s.screenTitle}>{user?.role === 'ADMIN' ? 'Admin console' : user?.role === 'VET' ? 'Vet desk' : tab === 'home' ? `Hello, ${user?.name?.split(' ')[0] || 'friend'}` : TABS.find((item) => item.key === tab)?.label}</Text></View><Pressable onPress={() => { setRefreshing(true); loadData(false); }} style={s.refreshButton}><Text style={s.refreshText}>↻</Text></Pressable></View>
      {loading ? <View style={s.loadingBox}><ActivityIndicator color={C.green} /><Text style={s.mutedText}>Loading your stable...</Text></View> : <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {user?.role === 'ADMIN' && <AdminMobileScreen data={adminOverview} users={adminUsers} onRefresh={() => loadData(false, 'ADMIN')} />}
        {user?.role === 'VET' && <VetMobileScreen data={vetOverview} appointments={appointments} horses={horses} onUpdate={async (item, updates) => { try { await apiRequest(`/vet/appointments/${item._id}`, { method: 'PATCH', body: JSON.stringify(updates) }); await loadData(false, 'VET'); } catch (error) { Alert.alert('Could not update visit', error.message); } }} />}
        {user?.role === 'OWNER' && tab === 'home' && <HomeScreen user={user} dashboard={dashboard} horses={horses} records={records} appointments={appointments} onTab={setTab} onAdd={() => openForm('horse')} />}
        {user?.role === 'OWNER' && tab === 'horses' && <HorsesScreen horses={horses} onAdd={() => openForm('horse')} onEdit={(item) => openForm('horse', item)} onDelete={(item) => deleteItem('horse', item)} />}
        {user?.role === 'OWNER' && tab === 'care' && <CareScreen records={records} horses={horses} onAdd={() => openForm('care')} onEdit={(item) => openForm('care', item)} onDelete={(item) => deleteItem('care', item)} />}
        {user?.role === 'OWNER' && tab === 'appointments' && <AppointmentsScreen appointments={appointments} horses={horses} onAdd={() => openForm('appointment')} onEdit={(item) => openForm('appointment', item)} onDelete={(item) => deleteItem('appointment', item)} />}
        {user?.role === 'OWNER' && <View style={{ display: tab === 'track' ? 'flex' : 'none' }}><ActivityTracker horses={horses} activities={activities} onSaved={(activity) => setActivities((items) => [activity, ...items])} onDeleted={(id) => setActivities((items) => items.filter((activity) => activity._id !== id))} /></View>}
        {user?.role === 'OWNER' && tab === 'more' && <MoreScreen feedingPlans={feedingPlans} trainingSessions={trainingSessions} expenses={expenses} inventory={inventory} reminders={reminders} onAdd={openForm} onEdit={openForm} onDelete={deleteItem} />}
        <Text style={s.footerText}>Made for the love of horses  ♥</Text>
      </ScrollView>}
      <View style={s.tabBar}>{(user?.role === 'ADMIN' ? ADMIN_TABS : user?.role === 'VET' ? VET_TABS : TABS).map((item) => <Pressable key={item.key} onPress={() => setTab(item.key)} style={[s.tabItem, tab === item.key && s.tabItemActive]}><Text style={[s.tabIcon, tab === item.key && s.tabIconActive]}>{item.icon}</Text><Text style={[s.tabLabel, tab === item.key && s.tabLabelActive]}>{item.label}</Text></Pressable>)}</View>
      <FormSheet visible={!!formType} type={formType} initial={initialForm} editing={!!editingId} horses={horses} vets={vets} onClose={closeForm} onSave={saveForm} />
      <AccountSheet visible={accountOpen} passwordOpen={passwordOpen} setPasswordOpen={setPasswordOpen} user={user} onClose={() => { setAccountOpen(false); setPasswordOpen(false); setPasswordError(''); }} onSignOut={() => { setAccountOpen(false); signOut(); }} passwordForm={passwordForm} setPasswordForm={setPasswordForm} passwordError={passwordError} passwordSaving={passwordSaving} onUpdatePassword={updatePassword} />
    </SafeAreaView>
  );
}

function ActivityTracker({ horses, activities, onSaved, onDeleted }) {
  const [selectedHorse, setSelectedHorse] = useState('');
  const [route, setRoute] = useState([]);
  const [tracking, setTracking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const watcher = React.useRef(null);
  const startedAt = React.useRef(null);
  const runningSince = React.useRef(null);
  const elapsedBeforePause = React.useRef(0);
  const routeRef = React.useRef([]);

  useEffect(() => () => { watcher.current?.remove(); }, []);
  useEffect(() => {
    if (!tracking || paused) return undefined;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - runningSince.current) / 1000) + elapsedBeforePause.current), 1000);
    return () => clearInterval(timer);
  }, [tracking, paused]);

  const beginGps = async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') throw new Error('Allow location access to record a GPS ride.');
    const first = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.BestForNavigation });
    const initial = { latitude: first.coords.latitude, longitude: first.coords.longitude, altitude: first.coords.altitude, speed: Math.max(0, first.coords.speed || 0), accuracy: first.coords.accuracy, timestamp: new Date(first.timestamp).toISOString() };
    routeRef.current = [initial]; setRoute([initial]);
    const now = Date.now(); startedAt.current = now; runningSince.current = now; elapsedBeforePause.current = 0; setElapsed(0); setPaused(false); setTracking(true); setError('');
    watcher.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3 }, (location) => {
      const point = { latitude: location.coords.latitude, longitude: location.coords.longitude, altitude: location.coords.altitude, speed: Math.max(0, location.coords.speed || 0), accuracy: location.coords.accuracy, timestamp: new Date(location.timestamp).toISOString() };
      const previous = routeRef.current[routeRef.current.length - 1];
      if (point.accuracy > 50 || !previous) return;
      const seconds = Math.max(0.1, (Date.parse(point.timestamp) - Date.parse(previous.timestamp)) / 1000);
      const step = haversineMeters(previous, point);
      if (step / seconds > 25) return;
      if (!point.speed) point.speed = step / seconds;
      routeRef.current = [...routeRef.current, point]; setRoute(routeRef.current);
    });
  };
  const start = async () => {
    if (!selectedHorse) { setError('Choose a horse before starting.'); return; }
    try { setError(''); await beginGps(); }
    catch (issue) { setError(issue.message || 'Could not start GPS tracking.'); }
  };
  const resume = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') throw new Error('Allow location access to resume tracking.');
      runningSince.current = Date.now(); setPaused(false);
      watcher.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3 }, (location) => {
        const point = { latitude: location.coords.latitude, longitude: location.coords.longitude, altitude: location.coords.altitude, speed: Math.max(0, location.coords.speed || 0), accuracy: location.coords.accuracy, timestamp: new Date(location.timestamp).toISOString() };
        const previous = routeRef.current[routeRef.current.length - 1]; if (point.accuracy > 50 || !previous) return;
        const seconds = Math.max(0.1, (Date.parse(point.timestamp) - Date.parse(previous.timestamp)) / 1000); const step = haversineMeters(previous, point);
        if (step / seconds > 25) return; if (!point.speed) point.speed = step / seconds;
        routeRef.current = [...routeRef.current, point]; setRoute(routeRef.current);
      });
    } catch (issue) { setError(issue.message || 'Could not resume GPS tracking.'); }
  };
  const pause = () => {
    elapsedBeforePause.current += Math.floor((Date.now() - runningSince.current) / 1000); setElapsed(elapsedBeforePause.current);
    watcher.current?.remove(); watcher.current = null; setPaused(true);
  };
  const finish = async () => {
    watcher.current?.remove(); watcher.current = null;
    const durationSeconds = elapsedBeforePause.current + (paused ? 0 : Math.floor((Date.now() - runningSince.current) / 1000));
    const distanceMeters = route.slice(1).reduce((sum, point, index) => sum + haversineMeters(route[index], point), 0);
    const maxSpeedKph = route.reduce((max, point) => Math.max(max, (point.speed || 0) * 3.6), 0);
    if (route.length < 2) { setTracking(false); setPaused(false); setError('The ride needs at least two GPS points to save.'); return; }
    setSaving(true); setError('');
    try {
      const { activity } = await apiRequest('/activities', { method: 'POST', body: JSON.stringify({ horse: selectedHorse, startedAt: new Date(startedAt.current).toISOString(), endedAt: new Date().toISOString(), durationSeconds, distanceMeters, averageSpeedKph: durationSeconds ? distanceMeters / durationSeconds * 3.6 : 0, maxSpeedKph, route }) });
      onSaved(activity); setRoute([]); routeRef.current = []; setTracking(false); setPaused(false); setElapsed(0);
    } catch (issue) { setError(issue.message || 'Could not save this ride.'); }
    finally { setSaving(false); }
  };
  const deleteHistoryActivity = (activity) => Alert.alert('Delete this ride?', 'This GPS activity and its route will be removed from your history.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => {
      try {
        await apiRequest(`/activities/${activity._id}`, { method: 'DELETE' });
        onDeleted(activity._id);
      } catch (issue) { Alert.alert('Could not delete ride', issue.message); }
    } }
  ]);

  const distance = route.slice(1).reduce((sum, point, index) => sum + haversineMeters(route[index], point), 0);
  const currentSpeed = route.length ? route[route.length - 1].speed * 3.6 : 0;
  const maxSpeed = route.reduce((max, point) => Math.max(max, (point.speed || 0) * 3.6), 0);
  const avgSpeed = elapsed ? distance / elapsed * 3.6 : 0;
  return <>
    <View style={s.trackIntro}><Text style={s.heroKicker}>GPS HORSE ACTIVITY</Text><Text style={s.trackTitle}>Ride tracker</Text><Text style={s.trackSubtitle}>Record your horse’s speed, distance and route.</Text></View>
    {!tracking && <View style={s.trackHorsePicker}><Text style={s.formLabel}>HORSE</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.optionWrap}>{horses.map((horse) => <Pressable key={horse._id} onPress={() => setSelectedHorse(horse._id)} style={[s.optionChip, selectedHorse === horse._id && s.optionChipActive]}><Text style={[s.optionText, selectedHorse === horse._id && s.optionTextActive]}>{horse.name}</Text></Pressable>)}</ScrollView>{!horses.length && <Text style={s.rowSubtitle}>Add a horse profile before tracking a ride.</Text>}</View>}
    {tracking ? <>
      <View style={s.trackMetrics}><TrackMetric label="SPEED" value={`${currentSpeed.toFixed(1)}`} unit="km/h"/><TrackMetric label="DISTANCE" value={distance >= 1000 ? (distance / 1000).toFixed(2) : Math.round(distance)} unit={distance >= 1000 ? 'km' : 'm'}/><TrackMetric label="DURATION" value={formatDuration(elapsed)} unit=""/></View>
      <View style={s.trackMetrics}><TrackMetric label="AVERAGE" value={avgSpeed.toFixed(1)} unit="km/h"/><TrackMetric label="MAX SPEED" value={maxSpeed.toFixed(1)} unit="km/h"/><TrackMetric label="GPS POINTS" value={route.length} unit=""/></View>
      <RoutePreview route={route}/>
      <View style={s.trackControls}>{paused ? <Pressable style={s.primaryButton} onPress={resume}><Text style={s.primaryButtonText}>Resume ride</Text></Pressable> : <Pressable style={s.pauseButton} onPress={pause}><Text style={s.pauseButtonText}>Pause</Text></Pressable>}<Pressable disabled={saving} style={s.stopButton} onPress={finish}><Text style={s.stopButtonText}>{saving ? 'Saving ride...' : 'Finish & save'}</Text></Pressable></View>
    </> : <Pressable disabled={!horses.length} style={[s.primaryButton, !horses.length && { opacity: 0.55 }]} onPress={start}><Text style={s.primaryButtonText}>Start GPS ride</Text></Pressable>}
    {error ? <Text style={s.errorText}>{error}</Text> : null}
    <View style={s.activityHistoryHead}><Text style={s.sectionTitle}>Activity history</Text><Text style={s.rowSubtitle}>{activities.length} rides</Text></View>
    {!activities.length ? <EmptyMini title="No rides recorded yet" subtitle="Your saved GPS rides will appear here."/> : activities.map((activity) => <ActivityHistoryCard key={activity._id} activity={activity} onDelete={() => deleteHistoryActivity(activity)}/>)}
  </>;
}

function TrackMetric({ label, value, unit }) {
  return <View style={s.trackMetric}><Text style={s.trackMetricLabel}>{label}</Text><Text style={s.trackMetricValue}>{value}<Text style={s.trackMetricUnit}>{unit ? ` ${unit}` : ''}</Text></Text></View>;
}

function RoutePreview({ route }) {
  const { width: screenWidth } = useWindowDimensions();
  if (!route.length) return null;
  const width = Math.max(220, screenWidth - 76), height = 150, inset = 18;
  const latitudes = route.map((point) => point.latitude), longitudes = route.map((point) => point.longitude);
  const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes), minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes);
  const spanLat = maxLat - minLat || 0.00001, spanLon = maxLon - minLon || 0.00001;
  const points = route.length > 90 ? route.filter((_, index) => index % Math.ceil(route.length / 90) === 0 || index === route.length - 1) : route;
  const coords = points.map((point) => ({ x: inset + ((point.longitude - minLon) / spanLon) * (width - inset * 2), y: height - inset - ((point.latitude - minLat) / spanLat) * (height - inset * 2) }));
  return <View style={s.routeCard}><View style={s.routeHeader}><Text style={s.sectionTitle}>GPS route</Text><Text style={s.rowSubtitle}>Live path · {route.length} points</Text></View><View style={s.routeCanvas}>{coords.slice(1).map((point, index) => { const from = coords[index], dx = point.x - from.x, dy = point.y - from.y, length = Math.hypot(dx, dy); return <View key={`line-${index}`} style={[s.routeSegment, { left: (from.x + point.x - length) / 2, top: (from.y + point.y) / 2 - 1.5, width: length, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }]}/>; })}<View style={[s.routePin, { left: coords[0].x - 5, top: coords[0].y - 5, backgroundColor: '#83A66B' }]}/><View style={[s.routePin, { left: coords[coords.length - 1].x - 6, top: coords[coords.length - 1].y - 6, backgroundColor: C.green, width: 12, height: 12 }]}/></View></View>;
}

function ActivityHistoryCard({ activity, onDelete }) {
  return <View style={s.activityHistoryCard}><View style={s.activityHistoryTop}><View style={{ flex: 1 }}><Text style={s.rowTitle}>{activity.horse?.name || 'Horse'} · GPS ride</Text><Text style={s.rowSubtitle}>{new Date(activity.startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {new Date(activity.startedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</Text></View><Text style={s.activityDistance}>{(activity.distanceMeters / 1000).toFixed(2)} km</Text><Pressable onPress={onDelete} style={s.activityDeleteButton} accessibilityRole="button" accessibilityLabel="Delete ride"><Text style={s.activityDeleteText}>Delete</Text></Pressable></View><Text style={s.activityStats}>{formatDuration(activity.durationSeconds)} · Avg {Number(activity.averageSpeedKph).toFixed(1)} km/h · Max {Number(activity.maxSpeedKph).toFixed(1)} km/h · {activity.route?.length || 0} GPS points</Text><RoutePreview route={activity.route || []}/></View>;
}

function haversineMeters(a, b) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude), dLon = radians(b.longitude - a.longitude);
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}
function formatDuration(seconds) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }

function AccountSheet({ visible, passwordOpen, setPasswordOpen, user, onClose, onSignOut, passwordForm, setPasswordForm, passwordError, passwordSaving, onUpdatePassword }) {
  const update = (key, value) => setPasswordForm((old) => ({ ...old, [key]: value }));
  return <RNModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
    <Pressable style={s.modalOverlay} onPress={onClose}>
      <Pressable style={s.accountSheet} onPress={() => {}}>
        <View style={s.sheetHandle} />
        <View style={s.sheetHeading}><View><Text style={s.sheetEyebrow}>YOUR ACCOUNT</Text><Text style={s.sheetTitle}>{passwordOpen ? 'Change password' : 'Account options'}</Text></View><Pressable onPress={onClose} style={s.sheetClose}><Text style={s.sheetCloseText}>×</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.formScroll}>
          {passwordOpen ? <>
            {[[ 'currentPassword', 'Current password' ], [ 'newPassword', 'New password' ], [ 'confirmPassword', 'Confirm new password' ]].map(([key, label]) => <View key={key} style={s.formField}><Text style={s.formLabel}>{label}</Text><TextInput value={passwordForm[key]} onChangeText={(value) => update(key, value)} secureTextEntry autoCapitalize="none" placeholder={label} placeholderTextColor="#ADB7AD" style={s.formInput} /></View>)}
            {passwordError ? <Text style={s.errorText}>{passwordError}</Text> : null}
            <Pressable onPress={onUpdatePassword} disabled={passwordSaving} style={[s.primaryButton, passwordSaving && { opacity: 0.7 }]}><Text style={s.primaryButtonText}>{passwordSaving ? 'Updating...' : 'Update password'}</Text></Pressable>
            <Pressable onPress={() => { setPasswordOpen(false); }} style={s.cancelButton}><Text style={s.cancelText}>Back to account</Text></Pressable>
          </> : <>
            <View style={s.accountIdentity}><View style={s.avatar}><Text style={s.avatarText}>{user?.name?.slice(0, 1)?.toUpperCase() || 'H'}</Text></View><View style={s.accountIdentityText}><Text style={s.accountName}>{user?.name || 'Horse Haven user'}</Text><Text style={s.accountEmail}>{user?.email || ''}</Text></View></View>
            <Pressable style={s.accountAction} onPress={() => setPasswordOpen(true)}><Text style={s.accountActionIcon}>⌑</Text><View style={s.accountActionText}><Text style={s.accountActionTitle}>Change password</Text><Text style={s.accountActionHint}>Update your sign-in password</Text></View><Text style={s.accountChevron}>›</Text></Pressable>
            <Pressable style={s.accountAction} onPress={() => Alert.alert('Horse Haven', 'For help, contact your stable administrator.')}><Text style={s.accountActionIcon}>?</Text><View style={s.accountActionText}><Text style={s.accountActionTitle}>Help & support</Text><Text style={s.accountActionHint}>Get help using Horse Haven</Text></View><Text style={s.accountChevron}>›</Text></Pressable>
            <Pressable style={s.accountLogout} onPress={onSignOut}><Text style={s.accountLogoutText}>Log out</Text></Pressable>
          </>}
        </ScrollView>
      </Pressable>
    </Pressable>
  </RNModal>;
}

function LaunchScreen() {
  return <View style={s.launchSafe}>
    <StatusBar barStyle="dark-content" backgroundColor="#F1DD85" />
    <Image source={require('./assets/splash.png')} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
  </View>;
}

function OtpScreen({ value, onChange, error, loading, onVerify, onBack, phone, expiresIn, resendIn, onResend }) {
  const otpRefs = React.useRef([]);
  const updateDigit = (text, index) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length > 1) {
      const nextValue = `${value.slice(0, index)}${digits}`.slice(0, 6);
      onChange(nextValue);
      otpRefs.current[Math.min(nextValue.length, 5)]?.focus();
      return;
    }
    const nextValue = Array.from({ length: 6 }, (_, digitIndex) => value[digitIndex] || '');
    nextValue[index] = digits;
    onChange(nextValue.join('').slice(0, 6));
    if (digits && index < 5) otpRefs.current[index + 1]?.focus();
  };
  const handleKeyPress = (event, index) => {
    if (event.nativeEvent.key === 'Backspace' && !value[index] && index > 0) {
      onChange(`${value.slice(0, index - 1)}${value.slice(index)}`);
      otpRefs.current[index - 1]?.focus();
    }
  };
  const time = `${String(Math.floor(expiresIn / 60)).padStart(2, '0')}:${String(expiresIn % 60).padStart(2, '0')}`;
  return <SafeAreaView style={s.authSafe}>
    <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
    <View style={s.otpScreen}>
      <View style={s.otpIcon}><Text style={s.otpIconText}>✉</Text></View>
      <Text style={s.otpKicker}>PHONE VERIFICATION</Text>
      <Text style={s.otpTitle}>Enter your code</Text>
      <Text style={s.otpDescription}>We sent a 6-digit code to {phone}. It expires in {time}.</Text>
      <View style={s.otpBoxes}>{Array.from({ length: 6 }, (_, index) => <TextInput key={index} ref={(ref) => { otpRefs.current[index] = ref; }} value={value[index] || ''} onChangeText={(text) => updateDigit(text, index)} onKeyPress={(event) => handleKeyPress(event, index)} keyboardType="number-pad" textContentType={index === 0 ? 'oneTimeCode' : 'none'} maxLength={index === 0 ? 6 : 1} style={s.otpDigitBox} autoFocus={index === 0} accessibilityLabel={`Verification digit ${index + 1}`} />)}</View>
      {error ? <Text style={s.errorText}>{error}</Text> : null}
      <Pressable onPress={onVerify} disabled={loading || expiresIn <= 0} style={[s.primaryButton, (loading || expiresIn <= 0) && { opacity: 0.65 }]}><Text style={s.primaryButtonText}>{loading ? 'Verifying...' : expiresIn <= 0 ? 'Code expired' : 'Verify and continue  →'}</Text></Pressable>
      <Pressable onPress={onResend} disabled={loading || resendIn > 0} style={s.otpResend}><Text style={[s.authSwitchText, resendIn > 0 && { color: C.muted }]}>{resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}</Text></Pressable>
      <Pressable onPress={onBack} disabled={loading} style={s.otpBack}><Text style={s.authSwitchText}>Change phone number</Text></Pressable>
    </View>
  </SafeAreaView>;
}

function PhoneEntryScreen({ name, setName, phone, setPhone, error, loading, onContinue, onBack }) {
  return <SafeAreaView style={s.authSafe}><StatusBar barStyle="dark-content" backgroundColor={C.bg} /><ScrollView contentContainerStyle={s.authScroll} keyboardShouldPersistTaps="handled">
    <Pressable onPress={onBack} style={s.phoneBack}><Text style={s.authSwitchText}>‹  Back to sign in</Text></Pressable>
    <View style={s.authTop}><View style={s.brandIconLarge}><Text style={s.brandHeartLarge}>♥</Text></View><View style={s.authBrandBlock}><Text style={s.authBrand}>horse haven</Text><Text style={s.authBrandCaption}>CARE, MADE SIMPLE</Text></View></View>
    <View style={s.authIntro}><Text style={s.authKicker}>SECURE PHONE SIGN-IN</Text><Text style={s.authTitle}>Your number,
your stable.</Text><Text style={s.authSubtitle}>We’ll text a verification code. New phone numbers will be registered automatically.</Text></View>
    <Input label="Your name · new accounts" value={name} onChangeText={setName} placeholder="Alex Morgan" />
    <Input label="Mobile number" value={phone} onChangeText={setPhone} placeholder="+1 555 123 4567" keyboardType="phone-pad" autoCapitalize="none" />
    <Text style={s.phoneHint}>Include + and your country code (for example, +91 for India).</Text>
    {error ? <Text style={s.errorText}>{error}</Text> : null}
    <Pressable onPress={onContinue} disabled={loading} style={[s.primaryButton, loading && { opacity: 0.7 }]}><Text style={s.primaryButtonText}>{loading ? 'Sending code...' : 'Text me a code  →'}</Text></Pressable>
  </ScrollView></SafeAreaView>;
}

function AuthScreen({ mode, setMode, form, setForm, error, loading, onSubmit, onPhone }) {
  const isRegister = mode === 'register';
  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  return <SafeAreaView style={s.authSafe}><StatusBar barStyle="dark-content" backgroundColor={C.bg} /><ScrollView contentContainerStyle={s.authScroll} keyboardShouldPersistTaps="handled">
    <View style={s.authTop}><View style={s.brandIconLarge}><Text style={s.brandHeartLarge}>♥</Text></View><View style={s.authBrandBlock}><Text style={s.authBrand}>horse haven</Text><Text style={s.authBrandCaption}>CARE, MADE SIMPLE</Text></View></View>
    <View style={s.authArt}><View style={s.authSun} /><View style={s.authHillA} /><View style={s.authHillB} /><Text style={s.authHorse}>🐎</Text><View style={s.authBadge}><Text style={s.authBadgeText}>♥  CARE IS LOVE</Text></View></View>
    <View style={s.authIntro}><Text style={s.authKicker}>{isRegister ? 'A LOVELY PLACE TO BEGIN' : 'WELCOME BACK'}</Text><Text style={s.authTitle}>{isRegister ? 'Make room for\ngood horse care.' : 'Your stable,\nright where you left it.'}</Text><Text style={s.authSubtitle}>{isRegister ? 'Bring every horse profile and care reminder into one organised home.' : 'Sign in to keep every little detail of their care close.'}</Text></View>
    {error ? <Text style={s.errorText}>{error}</Text> : null}
    {isRegister && <Input label="Your name" value={form.name} onChangeText={(v) => update('name', v)} placeholder="Alex Morgan" />}
    <Input label="Email address" value={form.email} onChangeText={(v) => update('email', v)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
    <Input label="Password" value={form.password} onChangeText={(v) => update('password', v)} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} secureTextEntry />
    <Pressable onPress={onSubmit} disabled={loading} style={[s.primaryButton, loading && { opacity: 0.7 }]}><Text style={s.primaryButtonText}>{loading ? 'Please wait...' : isRegister ? 'Create my account  →' : 'Sign in to Horse Haven  →'}</Text></Pressable>
    <Pressable onPress={onPhone} style={s.phoneOption}><Text style={s.phoneOptionText}>↗  Continue with phone number</Text></Pressable>
    <View style={s.authSwitchRow}><Text style={s.mutedText}>{isRegister ? 'Already have an account?' : 'New to Horse Haven?'}</Text><Pressable onPress={() => setMode(isRegister ? 'login' : 'register')}><Text style={s.authSwitchText}>{isRegister ? ' Sign in' : ' Create an account'}</Text></Pressable></View>
    {!isRegister && <View style={s.demoCard}><Text style={s.demoTitle}>Demo accounts · run backend seed first</Text><Text style={s.demoText}>Owner: demo@horsecare.com / HorseCare@123</Text><Text style={s.demoText}>Admin: admin@horsecare.com / HorseAdmin@123</Text><Text style={s.demoText}>Vet: vet@horsecare.com / HorseVet@123</Text></View>}
  </ScrollView></SafeAreaView>;
}

function Input({ label, ...props }) {
  return <View style={s.inputGroup}><Text style={s.inputLabel}>{label}</Text><TextInput {...props} placeholderTextColor="#AAB5AA" style={s.textInput} /></View>;
}

function HomeScreen({ user, dashboard, horses, records, appointments, onTab, onAdd }) {
  const stats = dashboard?.stats || {};
  const next = (dashboard?.upcomingAppointments || []).slice(0, 3);
  return <>
    <View style={s.heroCard}><View style={s.heroTextWrap}><Text style={s.heroKicker}>A HAPPY, HEALTHY HERD</Text><Text style={s.heroTitle}>Healthy horses.{"\n"}<Text style={s.heroItalic}>Happier days.</Text></Text><Text style={s.heroDescription}>All the little things that make a big difference, thoughtfully organised.</Text><Pressable onPress={() => onTab('care')} style={s.heroAction}><Text style={s.heroActionText}>Explore care records  →</Text></Pressable></View><View style={s.heroArtMobile}><View style={s.heroSunMobile} /><Text style={s.heroHorseMobile}>🐎</Text></View></View>
    <View style={s.statsRow}><Stat label="Horses" value={stats.horseCount ?? horses.length} tone="sage" /><Stat label="Care records" value={stats.careCount ?? records.length} tone="peach" /><Stat label="Upcoming" value={stats.upcomingCount ?? appointments.length} tone="lavender" /></View>
    <SectionTitle title="Coming up" action="See all" onPress={() => onTab('appointments')} />
    {next.length ? next.map((item) => <View key={item._id} style={s.smallRow}><View style={s.dateBox}><Text style={s.dateDay}>{new Date(item.date).getDate()}</Text><Text style={s.dateMonth}>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' })}</Text></View><View style={s.rowContent}><Text style={s.rowTitle}>{item.title}</Text><Text style={s.rowSubtitle}>{item.horse?.name || 'Horse'} · {item.type}</Text></View><Text style={s.rowTime}>{item.time || '09:00'}</Text></View>) : <EmptyMini title="No visits planned" subtitle="Your calendar is looking calm." />}
    <SectionTitle title="Your herd" action="View all" onPress={() => onTab('horses')} />
    {horses.slice(0, 3).map((horse, index) => <HorseMini key={horse._id} horse={horse} index={index} />)}
    {!horses.length && <EmptyMini title="Your stable starts here" subtitle="Add your first horse profile to begin." onPress={onAdd} />}
    <View style={s.tipCard}><Text style={s.tipHeart}>♡</Text><View style={{ flex: 1 }}><Text style={s.tipTitle}>A little care goes a long way.</Text><Text style={s.tipText}>Keep health notes, visits and important dates close at hand.</Text></View></View>
  </>;
}


function MoreScreen({ feedingPlans, trainingSessions, expenses, inventory, reminders, onAdd, onEdit, onDelete }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const ask = async () => {
    if (!question.trim() || asking) return;
    setAsking(true); setAnswer('');
    try { const result = await apiRequest('/assistant/ask', { method: 'POST', body: JSON.stringify({ question }) }); setAnswer(String(result.answer || 'No response returned.')); }
    catch (error) { setAnswer(error.message); }
    finally { setAsking(false); }
  };
  const sections = [
    { key: 'feeding', title: 'Nutrition plans', count: feedingPlans.length, rows: feedingPlans, label: (x) => `${x.foodName} · ${x.horse?.name || 'Horse'}`, sub: (x) => `${x.amount} ${x.unit} · ${x.frequency}` },
    { key: 'training', title: 'Training log', count: trainingSessions.length, rows: trainingSessions, label: (x) => `${x.activity} · ${x.horse?.name || 'Horse'}`, sub: (x) => `${x.durationMinutes || 0} minutes · ${x.intensity}` },
    { key: 'expense', title: 'Expenses', count: expenses.length, rows: expenses, label: (x) => x.description, sub: (x) => `₹${Number(x.amount || 0).toLocaleString('en-IN')} · ${x.paymentStatus}` },
    { key: 'inventory', title: 'Inventory', count: inventory.length, rows: inventory, label: (x) => x.name, sub: (x) => `${x.quantity} ${x.unit} · reorder at ${x.reorderLevel}` }
  ];
  return <>
    <View style={s.moreSummary}><Text style={s.moreSummaryTitle}>Your stable toolkit</Text><Text style={s.moreSummaryText}>{reminders.length} reminders · {inventory.filter((x) => Number(x.quantity) <= Number(x.reorderLevel)).length} low-stock items</Text></View>
    {reminders.slice(0, 4).map((item) => <View key={item.id} style={s.moreReminder}><Text style={s.moreReminderDot}>•</Text><View style={{ flex: 1 }}><Text style={s.rowTitle}>{item.title}</Text><Text style={s.rowSubtitle}>{item.horse || item.detail || 'Needs review'}{item.dueDate ? ` · ${shortDate(item.dueDate)}` : ''}</Text></View></View>)}
    {sections.map((section) => <View key={section.key} style={s.moreSection}><View style={s.moreSectionHead}><View><Text style={s.sectionTitle}>{section.title}</Text><Text style={s.rowSubtitle}>{section.count} records</Text></View><Pressable style={s.smallPrimary} onPress={() => onAdd(section.key)}><Text style={s.smallPrimaryText}>＋ Add</Text></Pressable></View>
      {section.rows.slice(0, 3).map((item) => <View key={item._id} style={s.moreRecord}><View style={{ flex: 1 }}><Text style={s.rowTitle}>{section.label(item)}</Text><Text style={s.rowSubtitle}>{section.sub(item)}</Text></View><View style={s.moreActions}><Pressable onPress={() => onEdit(section.key, item)}><Text style={s.miniEdit}>Edit</Text></Pressable><Pressable onPress={() => onDelete(section.key, item)}><Text style={s.miniDelete}>Delete</Text></Pressable></View></View>)}
    </View>)}
    <View style={s.aiMobileCard}><Text style={s.sectionTitle}>Ask Horse Haven AI</Text><Text style={s.rowSubtitle}>General horse-care education from the reference library. Not veterinary diagnosis.</Text><TextInput value={question} onChangeText={setQuestion} placeholder="Ask about feeding, hoof care..." placeholderTextColor="#AAB5AA" style={s.aiMobileInput}/><Pressable onPress={ask} disabled={asking || !question.trim()} style={s.smallPrimary}><Text style={s.smallPrimaryText}>{asking ? 'Thinking...' : 'Ask assistant'}</Text></Pressable>{answer ? <Text style={s.aiMobileAnswer}>{answer}</Text> : null}</View>
  </>;
}

function AdminMobileScreen({ data, users, onRefresh }) {
  const stats = data?.stats || {};
  const changeRole = async (person) => {
    const role = person.role === 'VET' ? 'OWNER' : 'VET';
    try { await apiRequest(`/admin/users/${person._id}`, { method: 'PATCH', body: JSON.stringify({ role }) }); await onRefresh(); }
    catch (error) { Alert.alert('Could not update user', error.message); }
  };
  return <>
    <View style={s.mobileRoleHero}><Text style={s.heroKicker}>PLATFORM OVERVIEW</Text><Text style={s.heroTitle}>A healthy stable starts with good systems.</Text><Text style={s.heroDescription}>Manage access and review platform activity.</Text></View>
    <View style={s.adminMobileStats}><Stat label="Users" value={stats.users || 0}/><Stat label="Horses" value={stats.horses || 0} tone="peach"/><Stat label="Vets" value={stats.vets || 0} tone="lavender"/></View>
    <SectionTitle title="User access" action="Refresh" onPress={onRefresh}/>
    {users.map((person) => <View style={s.adminMobileUser} key={person._id}><View style={s.avatar}><Text style={s.avatarText}>{person.name?.[0]?.toUpperCase()}</Text></View><View style={{ flex: 1 }}><Text style={s.rowTitle}>{person.name}</Text><Text style={s.rowSubtitle}>{person.email} · {person.role} · {person.isActive ? 'Active' : 'Blocked'}</Text></View><Pressable onPress={() => changeRole(person)} style={s.actionButton}><Text style={s.actionText}>{person.role === 'VET' ? 'Make owner' : 'Make vet'}</Text></Pressable></View>)}
  </>;
}

function VetMobileScreen({ data, appointments, horses, onUpdate }) {
  const stats = data?.stats || {};
  const [drafts, setDrafts] = useState({});
  useEffect(() => {
    setDrafts(Object.fromEntries(appointments.map((item) => [item._id, item.vetNotes || ''])));
  }, [appointments]);
  return <>
    <View style={s.mobileRoleHero}><Text style={s.heroKicker}>YOUR CLINICAL WORKSPACE</Text><Text style={s.heroTitle}>Care for every assigned horse.</Text><Text style={s.heroDescription}>Review appointments, save visit notes and update visit status.</Text></View>
    <View style={s.adminMobileStats}><Stat label="Upcoming" value={stats.upcoming || 0}/><Stat label="Horses" value={horses.length} tone="peach"/><Stat label="Completed" value={stats.completed || 0} tone="lavender"/></View>
    <SectionTitle title="Assigned appointments" />
    {appointments.map((item) => <View key={item._id} style={s.vetMobileCard}>
      <Text style={s.rowTitle}>{item.title}</Text><Text style={s.rowSubtitle}>{item.horse?.name || 'Horse'} · {item.owner?.name || 'Owner'}</Text>
      <Text style={s.recordDate}>{dateLabel(item.date)} · {item.time || '09:00'} · {item.status}</Text>
      <TextInput value={drafts[item._id] ?? ''} onChangeText={(value) => setDrafts((old) => ({ ...old, [item._id]: value }))} placeholder="Visit notes and recommendations..." placeholderTextColor="#AAB5AA" multiline style={s.vetMobileInput}/>
      <View style={s.vetActionRow}>
        <Pressable onPress={() => onUpdate(item, { vetNotes: drafts[item._id] ?? '' })} style={s.smallPrimary}><Text style={s.smallPrimaryText}>Save notes</Text></Pressable>
        {item.status !== 'Completed' ? <Pressable onPress={() => onUpdate(item, { status: 'Completed', vetNotes: drafts[item._id] ?? '' })} style={[s.smallPrimary, { backgroundColor: C.greenDark }]}><Text style={s.smallPrimaryText}>Mark completed</Text></Pressable> : null}
      </View>
    </View>)}
    {!appointments.length ? <EmptyMini title="No assigned visits" subtitle="Assigned appointments will appear here."/> : null}
  </>;
}

function Stat({ label, value, tone }) {
  return <View style={s.statCard}><View style={[s.statGlyph, tone === 'peach' ? s.statPeach : tone === 'lavender' ? s.statLavender : null]}><Text style={s.statGlyphText}>{tone === 'peach' ? '♡' : tone === 'lavender' ? '▦' : '♞'}</Text></View><Text style={s.statValue}>{value}</Text><Text style={s.statLabel}>{label}</Text></View>;
}

function SectionTitle({ title, action, onPress }) {
  return <View style={s.sectionTitleRow}><Text style={s.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onPress}><Text style={s.sectionAction}>{action}  →</Text></Pressable> : null}</View>;
}

function EmptyMini({ title, subtitle, onPress }) {
  return <View style={s.emptyMini}><Text style={s.emptyIcon}>🌿</Text><Text style={s.emptyTitle}>{title}</Text><Text style={s.emptySubtitle}>{subtitle}</Text>{onPress ? <Pressable onPress={onPress} style={s.smallAdd}><Text style={s.smallAddText}>Add a horse  +</Text></Pressable> : null}</View>;
}

function HorseMini({ horse, index }) {
  return <View style={s.horseMini}><View style={[s.horseEmojiBox, index % 2 ? s.horseEmojiPeach : null]}><Text style={s.horseEmoji}>🐎</Text></View><View style={s.rowContent}><Text style={s.rowTitle}>{horse.name}</Text><Text style={s.rowSubtitle}>{horse.breed || 'Breed not set'} · {horse.sex || 'Horse'}</Text></View><Text style={s.horseArrow}>›</Text></View>;
}

function HorsesScreen({ horses, onAdd, onEdit, onDelete }) {
  return <>
    <View style={s.screenDescription}><Text style={s.bodyText}>Every personality, every detail, all in one happy place.</Text><Pressable onPress={onAdd} style={s.smallPrimary}><Text style={s.smallPrimaryText}>＋  Add horse</Text></Pressable></View>
    {horses.length ? horses.map((horse, index) => <View style={s.horseCard} key={horse._id}><View style={[s.horseBanner, index % 3 === 1 && s.horseBannerPeach, index % 3 === 2 && s.horseBannerLavender]}><Text style={s.horseBannerEmoji}>🐎</Text><Text style={s.horseTag}>{horse.sex || 'Horse'}</Text></View><View style={s.horseCardBody}><Text style={s.horseCardName}>{horse.name}</Text><Text style={s.bodyText}>{horse.breed || 'Breed not specified'} · {horse.color || 'Colour not set'}</Text><View style={s.horseDetails}><View><Text style={s.detailLabel}>WEIGHT</Text><Text style={s.detailValue}>{horse.weightKg ? `${horse.weightKg} kg` : 'Not set'}</Text></View><View><Text style={s.detailLabel}>BORN</Text><Text style={s.detailValue}>{horse.birthDate ? dateLabel(horse.birthDate) : 'Not set'}</Text></View></View>{horse.notes ? <Text style={s.horseNote}>{horse.notes}</Text> : null}<View style={s.cardActions}><Pressable onPress={() => onEdit(horse)} style={s.actionButton}><Text style={s.actionText}>Edit profile</Text></Pressable><Pressable onPress={() => onDelete(horse)} style={[s.actionButton, s.deleteAction]}><Text style={[s.actionText, { color: C.danger }]}>Delete</Text></Pressable></View></View></View>) : <EmptyMini title="Meet your first horse" subtitle="Create a profile to keep important details in one place." onPress={onAdd} />}
  </>;
}

function CareScreen({ records, horses, onAdd, onEdit, onDelete }) {
  return <>
    <View style={s.screenDescription}><Text style={s.bodyText}>Vaccinations, check-ups, farrier visits and the good care in between.</Text><Pressable onPress={onAdd} style={s.smallPrimary}><Text style={s.smallPrimaryText}>＋  Add record</Text></Pressable></View>
    <View style={s.careStats}><View><Text style={s.careStatValue}>{records.length}</Text><Text style={s.careStatLabel}>TOTAL RECORDS</Text></View><View><Text style={s.careStatValue}>{records.filter((r) => r.nextDueDate && new Date(r.nextDueDate) >= new Date()).length}</Text><Text style={s.careStatLabel}>FOLLOW-UPS</Text></View><View><Text style={s.careStatValue}>{horses.length}</Text><Text style={s.careStatLabel}>HORSES</Text></View></View>
    {records.length ? records.map((record) => <View style={s.recordCard} key={record._id}><View style={s.recordIcon}><Text style={s.recordIconText}>♡</Text></View><View style={s.rowContent}><Text style={s.rowTitle}>{record.title}</Text><Text style={s.rowSubtitle}>{record.horse?.name || 'Horse'} · {record.type}</Text><Text style={s.recordDate}>Completed {dateLabel(record.date)}{record.nextDueDate ? `  ·  Due ${shortDate(record.nextDueDate)}` : ''}</Text>{record.provider ? <Text style={s.rowSubtitle}>Provider: {record.provider}</Text> : null}</View><View style={s.verticalActions}><Pressable onPress={() => onEdit(record)}><Text style={s.miniEdit}>Edit</Text></Pressable><Pressable onPress={() => onDelete(record)}><Text style={s.miniDelete}>Delete</Text></Pressable></View></View>) : <EmptyMini title="Start your care journal" subtitle="Save vet visits, vaccinations and health notes." onPress={onAdd} />}
  </>;
}

function AppointmentsScreen({ appointments, horses, onAdd, onEdit, onDelete }) {
  const [filter, setFilter] = useState('All');
  const filtered = appointments.filter((item) => filter === 'All' || item.status === filter);
  return <>
    <View style={s.screenDescription}><Text style={s.bodyText}>Vet visits, farrier appointments and time for training.</Text><Pressable onPress={onAdd} style={s.smallPrimary}><Text style={s.smallPrimaryText}>＋  Schedule</Text></Pressable></View>
    <View style={s.filterChips}>{['All', 'Scheduled', 'Completed', 'Cancelled'].map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[s.filterChip, filter === item && s.filterChipActive]}><Text style={[s.filterChipText, filter === item && s.filterChipTextActive]}>{item}</Text></Pressable>)}</View>
    {filtered.length ? filtered.map((item) => <View style={s.visitCard} key={item._id}><View style={s.visitDate}><Text style={s.visitMonth}>{new Date(item.date).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</Text><Text style={s.visitDay}>{new Date(item.date).getDate()}</Text><Text style={s.visitWeekday}>{new Date(item.date).toLocaleDateString('en-IN', { weekday: 'short' })}</Text></View><View style={s.visitInfo}><View style={s.visitTop}><Text style={s.visitType}>{item.type}</Text><Text style={[s.statusChip, item.status === 'Completed' && s.statusComplete, item.status === 'Cancelled' && s.statusCancel]}>{item.status}</Text></View><Text style={s.rowTitle}>{item.title}</Text><Text style={s.rowSubtitle}>{item.horse?.name || 'Horse'} · {item.time || '09:00'}</Text>{item.location ? <Text style={s.rowSubtitle}>{item.location}</Text> : null}<View style={s.cardActions}><Pressable onPress={() => onEdit(item)} style={s.actionButton}><Text style={s.actionText}>Edit</Text></Pressable><Pressable onPress={() => onDelete(item)} style={[s.actionButton, s.deleteAction]}><Text style={[s.actionText, { color: C.danger }]}>Delete</Text></Pressable></View></View></View>) : <EmptyMini title="No appointments here" subtitle={filter === 'All' ? 'Schedule your next visit to keep things on track.' : `No ${filter.toLowerCase()} appointments.`} onPress={filter === 'All' && horses.length ? onAdd : undefined} />}
  </>;
}

const FORM_CONFIG = {
  horse: {
    title: 'Horse profile', fields: [
      { key: 'name', label: 'Horse name *', placeholder: 'e.g. Willow', required: true },
      { key: 'breed', label: 'Breed', placeholder: 'e.g. Arabian' },
      { key: 'sex', label: 'Sex', type: 'select', options: ['Mare', 'Stallion', 'Gelding', 'Filly', 'Colt', 'Unknown'] },
      { key: 'birthDate', label: 'Date of birth', placeholder: 'YYYY-MM-DD' },
      { key: 'color', label: 'Colour', placeholder: 'e.g. Chestnut' },
      { key: 'weightKg', label: 'Weight in kg', placeholder: 'e.g. 450', keyboardType: 'numeric' },
      { key: 'photoUrl', label: 'Photo URL', placeholder: 'https://...' },
      { key: 'notes', label: 'Notes', placeholder: 'Personality, feeding notes...', multiline: true }
    ]
  },
  care: {
    title: 'Care record', fields: [
      { key: 'horse', label: 'Horse *', type: 'horse', required: true },
      { key: 'type', label: 'Care type', type: 'select', options: ['Vaccination', 'Medication', 'Vet check', 'Dental', 'Farrier', 'Deworming', 'Other'] },
      { key: 'title', label: 'Activity title *', placeholder: 'e.g. Annual vaccination', required: true },
      { key: 'date', label: 'Date completed *', placeholder: 'YYYY-MM-DD', required: true },
      { key: 'nextDueDate', label: 'Next due date', placeholder: 'YYYY-MM-DD' },
      { key: 'provider', label: 'Vet / provider', placeholder: 'e.g. Dr. Emma Reed' },
      { key: 'cost', label: 'Cost (₹)', placeholder: '0', keyboardType: 'numeric' },
      { key: 'notes', label: 'Notes', placeholder: 'Treatment details...', multiline: true }
    ]
  },
  appointment: {
    title: 'Appointment', fields: [
      { key: 'horse', label: 'Horse *', type: 'horse', required: true },
      { key: 'type', label: 'Appointment type', type: 'select', options: ['Veterinarian', 'Farrier', 'Dental', 'Vaccination', 'Training', 'Other'] },
      { key: 'assignedVet', label: 'Assign veterinarian (optional)', type: 'vet' },
      { key: 'title', label: 'Title *', placeholder: 'e.g. Routine check-up', required: true },
      { key: 'date', label: 'Date *', placeholder: 'YYYY-MM-DD', required: true },
      { key: 'time', label: 'Time', placeholder: '09:00' },
      { key: 'location', label: 'Location', placeholder: 'Clinic or stable yard' },
      { key: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Cancelled'] },
      { key: 'notes', label: 'Notes', placeholder: 'Anything to remember...', multiline: true }
    ]
  },
  feeding: { title: 'Feeding plan', fields: [
    { key: 'horse', label: 'Horse *', type: 'horse', required: true }, { key: 'foodName', label: 'Food / supplement *', placeholder: 'Timothy hay', required: true },
    { key: 'amount', label: 'Amount *', placeholder: '4', keyboardType: 'numeric', required: true }, { key: 'unit', label: 'Unit', placeholder: 'kg' },
    { key: 'frequency', label: 'Frequency', type: 'select', options: ['Once daily', 'Twice daily', 'Three times daily', 'Free choice', 'As advised'] },
    { key: 'feedingTime', label: 'Feeding time', placeholder: '08:00' }, { key: 'notes', label: 'Notes', multiline: true }
  ] },
  training: { title: 'Training session', fields: [
    { key: 'horse', label: 'Horse *', type: 'horse', required: true }, { key: 'activity', label: 'Activity *', placeholder: 'Flatwork', required: true },
    { key: 'date', label: 'Date *', placeholder: 'YYYY-MM-DD', required: true }, { key: 'durationMinutes', label: 'Duration (minutes)', keyboardType: 'numeric' },
    { key: 'intensity', label: 'Intensity', type: 'select', options: ['Light', 'Moderate', 'Intense'] }, { key: 'distanceKm', label: 'Distance (km)', keyboardType: 'numeric' },
    { key: 'trainer', label: 'Trainer' }, { key: 'notes', label: 'Notes', multiline: true }
  ] },
  expense: { title: 'Expense', fields: [
    { key: 'description', label: 'Description *', required: true }, { key: 'category', label: 'Category', type: 'select', options: ['Feed', 'Veterinary', 'Medication', 'Equipment', 'Training', 'Boarding', 'Transport', 'Other'] },
    { key: 'amount', label: 'Amount (₹) *', required: true, keyboardType: 'numeric' }, { key: 'date', label: 'Date *', placeholder: 'YYYY-MM-DD', required: true },
    { key: 'paymentStatus', label: 'Payment status', type: 'select', options: ['Paid', 'Pending'] }, { key: 'horse', label: 'Horse (optional)', type: 'horse' },
    { key: 'vendor', label: 'Vendor' }, { key: 'notes', label: 'Notes', multiline: true }
  ] },
  inventory: { title: 'Inventory item', fields: [
    { key: 'name', label: 'Item name *', required: true }, { key: 'category', label: 'Category', type: 'select', options: ['Feed', 'Medicine', 'Equipment', 'Grooming', 'Bedding', 'Other'] },
    { key: 'quantity', label: 'Quantity *', required: true, keyboardType: 'numeric' }, { key: 'unit', label: 'Unit', placeholder: 'bales, packs, pieces' },
    { key: 'reorderLevel', label: 'Reorder level', keyboardType: 'numeric' }, { key: 'costPerUnit', label: 'Cost per unit (₹)', keyboardType: 'numeric' },
    { key: 'supplier', label: 'Supplier' }, { key: 'notes', label: 'Notes', multiline: true }
  ] }
};

function FormSheet({ visible, type, initial, editing, horses, vets, onClose, onSave }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (visible) { setValues(initial); setError(''); } }, [visible, initial]);
  const config = type ? FORM_CONFIG[type] : null;
  if (!config) return null;
  const update = (key, value) => setValues((old) => ({ ...old, [key]: value }));
  const submit = async () => {
    const missing = config.fields.find((field) => field.required && !String(values[field.key] || '').trim());
    if (missing) { setError(`${missing.label.replace(' *', '')} is required.`); return; }
    setSaving(true); setError('');
    try { await onSave(values); } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  return <RNModal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
    <KeyboardAvoidingView style={s.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.sheet}>
        <View style={s.sheetHandle} /><View style={s.sheetHeading}><View><Text style={s.sheetEyebrow}>HORSE HAVEN</Text><Text style={s.sheetTitle}>{editing ? `Edit ${config.title.toLowerCase()}` : `Add ${config.title.toLowerCase()}`}</Text></View><Pressable onPress={onClose} style={s.sheetClose}><Text style={s.sheetCloseText}>×</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.formScroll}>
          {config.fields.map((field) => <View key={field.key} style={s.formField}><Text style={s.formLabel}>{field.label}</Text>
            {field.type === 'select' ? <View style={s.optionWrap}>{field.options.map((option) => <Pressable key={option} onPress={() => update(field.key, option)} style={[s.optionChip, values[field.key] === option && s.optionChipActive]}><Text style={[s.optionText, values[field.key] === option && s.optionTextActive]}>{option}</Text></Pressable>)}</View>
              : field.type === 'horse' ? <View style={s.optionWrap}>{horses.map((horse) => <Pressable key={horse._id} onPress={() => update('horse', horse._id)} style={[s.optionChip, values.horse === horse._id && s.optionChipActive]}><Text style={[s.optionText, values.horse === horse._id && s.optionTextActive]}>{horse.name}</Text></Pressable>)}</View>
              : field.type === 'vet' ? <View style={s.optionWrap}><Pressable onPress={() => update(field.key, '')} style={[s.optionChip, !values[field.key] && s.optionChipActive]}><Text style={[s.optionText, !values[field.key] && s.optionTextActive]}>Not assigned</Text></Pressable>{vets.map((vet) => <Pressable key={vet._id} onPress={() => update(field.key, vet._id)} style={[s.optionChip, values[field.key] === vet._id && s.optionChipActive]}><Text style={[s.optionText, values[field.key] === vet._id && s.optionTextActive]}>{vet.name}{vet.clinicName ? ` · ${vet.clinicName}` : ''}</Text></Pressable>)}</View>
              : <TextInput value={String(values[field.key] ?? '')} onChangeText={(value) => update(field.key, value)} placeholder={field.placeholder} placeholderTextColor="#ADB7AD" keyboardType={field.keyboardType || 'default'} autoCapitalize="sentences" multiline={field.multiline} style={[s.formInput, field.multiline && s.multilineInput]} />}
          </View>)}
          {error ? <Text style={s.errorText}>{error}</Text> : null}
          <Pressable onPress={submit} disabled={saving} style={[s.primaryButton, { marginTop: 6 }, saving && { opacity: 0.7 }]}><Text style={s.primaryButtonText}>{saving ? 'Saving...' : editing ? 'Save changes' : `Save ${{ horse: 'horse', care: 'care record', appointment: 'appointment', feeding: 'feeding plan', training: 'training session', expense: 'expense', inventory: 'inventory item' }[type] || 'record'}`}</Text></Pressable>
          <Pressable onPress={onClose} style={s.cancelButton}><Text style={s.cancelText}>Cancel</Text></Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </RNModal>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  header: { minHeight: 66, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.paper, borderBottomWidth: 1, borderBottomColor: C.line },
  brandLine: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.greenSoft, alignItems: 'center', justifyContent: 'center' },
  brandHeart: { color: C.green, fontSize: 19 },
  brandName: { color: C.ink, fontWeight: '800', fontSize: 16, letterSpacing: -0.6 },
  brandCaption: { color: '#9AA79C', fontSize: 7, letterSpacing: 1.7, fontWeight: '800', marginTop: 2 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E8DCCB', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#745A42', fontWeight: '800', fontSize: 13 },
  screenTitleRow: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screenKicker: { fontSize: 8, fontWeight: '800', letterSpacing: 1.4, color: '#96A397' },
  screenTitle: { fontSize: 25, fontWeight: '800', color: C.ink, letterSpacing: -0.9, marginTop: 5 },
  refreshButton: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  refreshText: { color: C.green, fontSize: 24, lineHeight: 28 },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 22 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  mutedText: { color: C.muted, fontSize: 11 },
  heroCard: { minHeight: 190, backgroundColor: '#344F40', borderRadius: 18, overflow: 'hidden', flexDirection: 'row', marginBottom: 15, position: 'relative' },
  heroTextWrap: { width: '68%', padding: 18, zIndex: 2 },
  heroKicker: { fontSize: 7, letterSpacing: 1.2, fontWeight: '800', color: '#C6D6C0' },
  heroTitle: { fontSize: 25, fontWeight: '800', color: '#FFFFFF', lineHeight: 28, letterSpacing: -0.8, marginTop: 12 },
  heroItalic: { color: '#D1DDBF' },
  heroDescription: { color: '#C3D0C4', fontSize: 9, lineHeight: 14, marginTop: 7, maxWidth: 205 },
  heroAction: { marginTop: 10, alignSelf: 'flex-start' },
  heroActionText: { color: '#EDF2E7', fontSize: 9, fontWeight: '800' },
  heroArtMobile: { position: 'absolute', right: -4, top: 0, bottom: 0, width: '44%', overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' },
  heroSunMobile: { position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: '#D8C9A3', top: 22, right: 7 },
  heroHorseMobile: { fontSize: 83, marginBottom: 6, transform: [{ scaleX: -1 }], textShadowColor: 'rgba(24,39,29,.25)', textShadowRadius: 8 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 22 },
  statCard: { flex: 1, backgroundColor: C.paper, borderRadius: 13, borderWidth: 1, borderColor: C.line, padding: 11, minHeight: 105 },
  statGlyph: { width: 29, height: 29, borderRadius: 9, backgroundColor: C.greenSoft, alignItems: 'center', justifyContent: 'center' },
  statPeach: { backgroundColor: C.peach }, statLavender: { backgroundColor: C.lavender },
  statGlyphText: { color: C.green, fontSize: 15, fontWeight: '800' },
  statValue: { color: C.ink, fontSize: 21, fontWeight: '800', marginTop: 7 },
  statLabel: { color: C.muted, fontSize: 8, marginTop: 1 },
  sectionTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7, marginBottom: 10 },
  sectionTitle: { color: C.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.3 },
  sectionAction: { color: '#66866A', fontSize: 9, fontWeight: '800' },
  smallRow: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  dateBox: { width: 42, height: 47, borderRadius: 10, backgroundColor: C.sand, alignItems: 'center', justifyContent: 'center' },
  dateDay: { fontSize: 18, color: C.gold, fontWeight: '800', lineHeight: 20 }, dateMonth: { fontSize: 8, color: C.gold, fontWeight: '800' },
  rowContent: { flex: 1, minWidth: 0 }, rowTitle: { fontSize: 11, color: '#405448', fontWeight: '800' },
  rowSubtitle: { fontSize: 9, color: '#96A198', marginTop: 4 }, rowTime: { color: '#67816C', fontWeight: '800', fontSize: 9 },
  emptyMini: { backgroundColor: C.paper, borderWidth: 1, borderStyle: 'dashed', borderColor: '#DCE5D9', borderRadius: 14, padding: 20, alignItems: 'center', marginBottom: 16 },
  emptyIcon: { fontSize: 27, marginBottom: 7 }, emptyTitle: { color: '#506556', fontSize: 12, fontWeight: '800' }, emptySubtitle: { color: '#98A499', fontSize: 9, marginTop: 5, textAlign: 'center', lineHeight: 14 },
  smallAdd: { marginTop: 10, backgroundColor: C.greenSoft, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 12 }, smallAddText: { color: C.green, fontSize: 9, fontWeight: '800' },
  horseMini: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  horseEmojiBox: { width: 43, height: 43, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF0E5' }, horseEmojiPeach: { backgroundColor: C.peach },
  horseEmoji: { fontSize: 27 }, horseArrow: { color: '#A2B0A3', fontSize: 24, paddingHorizontal: 5 },
  tipCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EAF1E7', padding: 13, borderRadius: 13, marginTop: 9 },
  tipHeart: { width: 34, height: 34, borderRadius: 10, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', backgroundColor: '#DBE8D7', color: '#648468', fontSize: 22 },
  tipTitle: { color: '#3E5944', fontSize: 10, fontWeight: '800' }, tipText: { color: '#87998A', fontSize: 8, marginTop: 3, lineHeight: 12 },
  footerText: { textAlign: 'center', color: '#A7B1A8', fontSize: 8, marginTop: 22, marginBottom: 4 },
  trackIntro: { backgroundColor: '#344F40', borderRadius: 16, padding: 17, marginBottom: 13 }, trackTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 }, trackSubtitle: { color: '#D1DED1', fontSize: 9, marginTop: 4 }, trackHorsePicker: { backgroundColor: C.paper, borderRadius: 13, padding: 13, marginBottom: 12 },
  trackMetrics: { flexDirection: 'row', gap: 8, marginBottom: 8 }, trackMetric: { flex: 1, minHeight: 66, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 11, padding: 10, justifyContent: 'center' }, trackMetricLabel: { color: '#96A397', fontSize: 7, fontWeight: '800', letterSpacing: 0.7 }, trackMetricValue: { color: C.ink, fontSize: 16, fontWeight: '800', marginTop: 5 }, trackMetricUnit: { color: C.muted, fontSize: 8, fontWeight: '600' },
  trackControls: { flexDirection: 'row', gap: 9, marginTop: 10, marginBottom: 7 }, pauseButton: { flex: 1, minHeight: 45, borderRadius: 11, backgroundColor: '#E9EEE6', alignItems: 'center', justifyContent: 'center' }, pauseButtonText: { color: C.green, fontSize: 10, fontWeight: '800' }, stopButton: { flex: 1.4, minHeight: 45, borderRadius: 11, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' }, stopButtonText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  routeCard: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 11, marginTop: 9 }, routeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }, routeCanvas: { height: 150, borderRadius: 9, backgroundColor: '#EEF3EB', overflow: 'hidden', position: 'relative' }, routeSegment: { height: 3, backgroundColor: '#56805D', position: 'absolute', borderRadius: 3 }, routePin: { width: 10, height: 10, borderRadius: 6, borderWidth: 2, borderColor: '#fff', position: 'absolute' }, activityHistoryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 9 }, activityHistoryCard: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 11, marginBottom: 9 }, activityHistoryTop: { flexDirection: 'row', alignItems: 'center', gap: 7 }, activityDistance: { color: C.green, fontSize: 12, fontWeight: '800' }, activityDeleteButton: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F8EDEA' }, activityDeleteText: { color: C.danger, fontSize: 8, fontWeight: '800' }, activityStats: { color: C.muted, fontSize: 8, marginTop: 8 },
  tabBar: { height: 140, backgroundColor: C.paper, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: Platform.OS === 'ios' ? 3 : 0 },
  tabItem: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3, transform: [{ translateY: -5 }] }, tabItemActive: { backgroundColor: '#F0F5EE', borderRadius: 11, marginHorizontal: 4 },
  tabIcon: { color: '#9BA79D', fontSize: 20, lineHeight: 23 }, tabIconActive: { color: C.green },
  tabLabel: { color: '#9BA79D', fontSize: 8, fontWeight: '600' }, tabLabelActive: { color: C.green, fontWeight: '800' },
  screenDescription: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 13 },
  bodyText: { color: '#8C9A90', fontSize: 9, lineHeight: 14, flex: 1 },
  smallPrimary: { backgroundColor: C.green, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 11 }, smallPrimaryText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  horseCard: { backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginBottom: 12 },
  horseBanner: { height: 104, backgroundColor: '#E9EEE4', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  horseBannerPeach: { backgroundColor: '#F4E8DC' }, horseBannerLavender: { backgroundColor: '#EDEBF3' },
  horseBannerEmoji: { fontSize: 67 }, horseTag: { position: 'absolute', left: 10, top: 10, borderRadius: 20, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.82)', color: '#637669', fontSize: 8, paddingVertical: 5, paddingHorizontal: 9, fontWeight: '800' },
  horseCardBody: { padding: 13 }, horseCardName: { color: C.ink, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  horseDetails: { flexDirection: 'row', gap: 25, marginTop: 12, borderTopWidth: 1, borderTopColor: '#F0F2ED', paddingTop: 10 },
  detailLabel: { color: '#A2ADA3', fontSize: 7, letterSpacing: 1, fontWeight: '800' }, detailValue: { color: '#5C6C61', fontSize: 9, fontWeight: '700', marginTop: 4 },
  horseNote: { color: '#8D9A90', fontSize: 9, marginTop: 10, lineHeight: 14 },
  cardActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F0F2ED', marginTop: 12, paddingTop: 9, gap: 8 },
  actionButton: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 7, backgroundColor: '#EFF4EC' }, actionText: { color: '#5A795E', fontSize: 9, fontWeight: '800' }, deleteAction: { backgroundColor: '#FFF1EE' },
  careStats: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 13, marginBottom: 12 },
  careStatValue: { color: C.ink, fontSize: 18, fontWeight: '800', textAlign: 'center' }, careStatLabel: { color: '#9DA99F', fontSize: 7, letterSpacing: 0.8, marginTop: 4, fontWeight: '800' },
  recordCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginBottom: 8 },
  recordIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.peach, alignItems: 'center', justifyContent: 'center' }, recordIconText: { color: '#B47B59', fontSize: 19 },
  recordDate: { color: '#9A866C', fontSize: 8, marginTop: 6 }, verticalActions: { gap: 11, paddingTop: 1 }, miniEdit: { color: '#628368', fontSize: 8, fontWeight: '800' }, miniDelete: { color: C.danger, fontSize: 8, fontWeight: '800' },
  filterChips: { flexDirection: 'row', gap: 6, marginBottom: 13, flexWrap: 'wrap' }, filterChip: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 20, backgroundColor: '#E9EDE4' }, filterChipActive: { backgroundColor: C.green }, filterChipText: { color: '#87958A', fontSize: 8, fontWeight: '700' }, filterChipTextActive: { color: '#fff' },
  visitCard: { flexDirection: 'row', gap: 10, padding: 11, backgroundColor: C.paper, borderRadius: 12, borderWidth: 1, borderColor: C.line, marginBottom: 9 },
  visitDate: { width: 47, height: 65, borderRadius: 10, backgroundColor: C.sand, alignItems: 'center', justifyContent: 'center' }, visitMonth: { color: C.gold, fontSize: 7, fontWeight: '800', letterSpacing: 1 }, visitDay: { color: C.gold, fontSize: 22, fontWeight: '800', lineHeight: 25 }, visitWeekday: { color: C.gold, fontSize: 7 },
  visitInfo: { flex: 1, minWidth: 0 }, visitTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }, visitType: { color: '#98A69A', fontSize: 7, fontWeight: '800', letterSpacing: 0.8 },
  statusChip: { color: '#638363', backgroundColor: '#EAF2E8', borderRadius: 15, paddingVertical: 4, paddingHorizontal: 7, fontSize: 7, fontWeight: '800', overflow: 'hidden' }, statusComplete: { color: '#71849A', backgroundColor: '#EDF0F4' }, statusCancel: { color: '#B27467', backgroundColor: '#FFF0ED' },
  launchSafe: { flex: 1, backgroundColor: '#F1DD85' },
  authSafe: { flex: 1, backgroundColor: C.bg }, authScroll: { padding: 22, paddingBottom: 34 },
  otpScreen: { flex: 1, justifyContent: 'center', paddingHorizontal: 26, paddingBottom: 32 }, otpIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#E7F0E5', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }, otpIconText: { fontSize: 25, color: C.green }, otpKicker: { color: '#87998B', fontSize: 8, fontWeight: '800', letterSpacing: 1.5 }, otpTitle: { color: C.ink, fontSize: 27, fontWeight: '800', letterSpacing: -0.8, marginTop: 7 }, otpDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 8, marginBottom: 20 }, otpBoxes: { flexDirection: 'row', justifyContent: 'space-between', gap: 7, marginBottom: 14 }, otpDigitBox: { flex: 1, maxWidth: 48, height: 54, borderRadius: 11, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, color: C.ink, fontSize: 20, fontWeight: '800', textAlign: 'center', paddingHorizontal: 0 }, otpBack: { alignItems: 'center', marginTop: 18, padding: 8 },
  authTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 }, brandIconLarge: { width: 45, height: 45, borderRadius: 15, backgroundColor: '#E7F0E5', alignItems: 'center', justifyContent: 'center', marginRight: 11 }, brandHeartLarge: { color: C.green, fontSize: 22 }, authBrandBlock: { justifyContent: 'center' }, authBrand: { color: C.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 }, authBrandCaption: { color: '#98A49A', fontSize: 7, letterSpacing: 1.6, fontWeight: '800', marginTop: 3 },
  authArt: { height: 142, backgroundColor: '#344F40', borderRadius: 17, overflow: 'hidden', position: 'relative', alignItems: 'flex-end', justifyContent: 'flex-end', paddingRight: 27, marginBottom: 20 },
  authSun: { position: 'absolute', width: 98, height: 98, borderRadius: 49, backgroundColor: '#D8C9A3', top: 17, right: 48 }, authHillA: { position: 'absolute', width: 240, height: 112, borderRadius: 120, bottom: -81, right: -53, backgroundColor: '#6D8A6D', transform: [{ rotate: '-9deg' }] }, authHillB: { position: 'absolute', width: 260, height: 105, borderRadius: 130, bottom: -88, left: -60, backgroundColor: '#8AA17C', transform: [{ rotate: '8deg' }] },
  authHorse: { fontSize: 92, zIndex: 2, marginBottom: 4, transform: [{ scaleX: -1 }] }, authBadge: { position: 'absolute', left: 14, bottom: 15, borderColor: 'rgba(255,255,255,.45)', borderWidth: 1, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 9 }, authBadgeText: { color: '#EFF2E7', fontSize: 7, letterSpacing: 1, fontWeight: '800' },
  authIntro: { marginBottom: 17 }, authKicker: { color: '#8D9C8F', fontSize: 8, letterSpacing: 1.3, fontWeight: '800' }, authTitle: { color: C.ink, fontSize: 29, lineHeight: 33, fontWeight: '800', letterSpacing: -1, marginTop: 7 }, authSubtitle: { color: '#89968C', fontSize: 10, lineHeight: 15, marginTop: 7 },
  inputGroup: { marginBottom: 13 }, inputLabel: { color: '#66776B', fontSize: 9, fontWeight: '800', marginBottom: 6 }, textInput: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, minHeight: 45, borderRadius: 10, paddingHorizontal: 12, color: C.ink, fontSize: 11 },
  primaryButton: { minHeight: 47, backgroundColor: C.green, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 6, paddingHorizontal: 15 }, primaryButtonText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  phoneBack: { marginBottom: 18, paddingVertical: 6 }, phoneHint: { color: C.muted, fontSize: 9, marginTop: -6, marginBottom: 13 }, phoneOption: { minHeight: 45, borderWidth: 1, borderColor: '#DCE5D8', backgroundColor: C.paper, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, phoneOptionText: { color: C.green, fontSize: 10, fontWeight: '800' }, otpResend: { alignItems: 'center', padding: 8, marginTop: 8 },
  authSwitchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 18 }, authSwitchText: { color: '#557B5D', fontWeight: '800', fontSize: 10 },
  demoCard: { marginTop: 18, backgroundColor: '#EDF3E9', borderRadius: 11, padding: 12 }, demoTitle: { color: '#58705D', fontSize: 10, fontWeight: '800' }, demoText: { color: '#8A9A8B', fontSize: 8, marginTop: 4 }, errorText: { color: '#B05649', backgroundColor: '#FFF0ED', borderRadius: 9, padding: 9, fontSize: 9, marginBottom: 11 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(28,44,33,.45)', justifyContent: 'flex-end' }, sheet: { backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '92%', paddingHorizontal: 18, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 25 : 13 },
  accountSheet: { backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '82%', paddingHorizontal: 18, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 25 : 13 },
  accountIdentity: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.paper, borderRadius: 13, padding: 13, marginBottom: 12 }, accountIdentityText: { flex: 1 }, accountName: { color: C.ink, fontSize: 12, fontWeight: '800' }, accountEmail: { color: C.muted, fontSize: 9, marginTop: 3 },
  accountAction: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: C.paper, borderRadius: 12, paddingHorizontal: 13, marginBottom: 8 }, accountActionIcon: { width: 30, height: 30, borderRadius: 9, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', color: C.green, backgroundColor: C.greenSoft, fontSize: 18, fontWeight: '800' }, accountActionText: { flex: 1 }, accountActionTitle: { color: C.ink, fontSize: 10, fontWeight: '800' }, accountActionHint: { color: C.muted, fontSize: 8, marginTop: 3 }, accountChevron: { color: '#9BA79D', fontSize: 24 }, accountLogout: { minHeight: 45, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8EDEA', borderRadius: 11, marginTop: 5 }, accountLogoutText: { color: C.danger, fontSize: 10, fontWeight: '800' },
  sheetHandle: { width: 38, height: 4, backgroundColor: '#D9E0D6', borderRadius: 4, alignSelf: 'center', marginBottom: 14 }, sheetHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 13, marginBottom: 12 },
  sheetEyebrow: { color: '#91A093', fontSize: 7, fontWeight: '800', letterSpacing: 1.5 }, sheetTitle: { color: C.ink, fontSize: 18, fontWeight: '800', marginTop: 4 }, sheetClose: { width: 31, height: 31, borderRadius: 10, backgroundColor: '#E9EEE6', alignItems: 'center', justifyContent: 'center' }, sheetCloseText: { color: '#748477', fontSize: 23, lineHeight: 25 },
  formScroll: { paddingBottom: 14 }, formField: { marginBottom: 12 }, formLabel: { color: '#6F8073', fontSize: 9, fontWeight: '800', marginBottom: 6 }, formInput: { backgroundColor: C.paper, borderColor: C.line, borderWidth: 1, borderRadius: 9, minHeight: 42, paddingHorizontal: 11, color: C.ink, fontSize: 10 }, multilineInput: { minHeight: 72, textAlignVertical: 'top', paddingTop: 10 },
  optionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, optionChip: { borderWidth: 1, borderColor: '#E1E8DF', backgroundColor: C.paper, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 10 }, optionChipActive: { backgroundColor: C.green, borderColor: C.green }, optionText: { color: '#829087', fontSize: 8, fontWeight: '700' }, optionTextActive: { color: '#fff' },
  cancelButton: { alignItems: 'center', padding: 12 }, cancelText: { color: '#829087', fontSize: 10, fontWeight: '700' },
  moreSummary: { backgroundColor: '#344F40', borderRadius: 14, padding: 15, marginBottom: 13 }, moreSummaryTitle: { color: '#F4F5EC', fontSize: 15, fontWeight: '800' }, moreSummaryText: { color: '#C7D5C2', fontSize: 9, marginTop: 5 },
  moreReminder: { flexDirection: 'row', gap: 9, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, marginBottom: 7 }, moreReminderDot: { color: '#B37C4F', fontSize: 20 },
  moreSection: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 13, padding: 12, marginTop: 10 }, moreSectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  moreRecord: { flexDirection: 'row', gap: 8, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F0F2ED', paddingVertical: 10 }, moreActions: { gap: 8 },
  aiMobileCard: { marginTop: 13, padding: 13, backgroundColor: '#EEF3E9', borderRadius: 13 }, aiMobileInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 9, paddingHorizontal: 10, minHeight: 42, marginVertical: 9, color: C.ink, fontSize: 10 }, aiMobileAnswer: { color: '#5E7063', fontSize: 10, lineHeight: 16, marginTop: 10 },
  mobileRoleHero: { backgroundColor: '#344F40', borderRadius: 16, padding: 17, marginBottom: 14 }, adminMobileStats: { flexDirection: 'row', gap: 7, marginBottom: 16 }, adminMobileUser: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 11, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  vetMobileCard: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginBottom: 9 },
  vetMobileInput: { minHeight: 66, textAlignVertical: 'top', borderWidth: 1, borderColor: C.line, borderRadius: 9, backgroundColor: '#FAFBF8', color: C.ink, padding: 9, marginTop: 10, fontSize: 10 },
  vetActionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 9 }
});
