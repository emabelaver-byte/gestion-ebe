import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, signInWithCustomToken } from "firebase/auth";
import {
  getFirestore, collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, setDoc
} from "firebase/firestore";
import * as Lucide from 'lucide-react';

const myFirebaseConfig = {
  apiKey: "AIzaSyD2LvuAla-jAiBBGfJxF6uuE0UOhzbpr3g",
  authDomain: "controlsemanal-ebe.firebaseapp.com",
  projectId: "controlsemanal-ebe",
  storageBucket: "controlsemanal-ebe.firebasestorage.app",
  messagingSenderId: "687867562761",
  appId: "1:687867562761:web:ce95cd17463a8ce6d161d8",
  measurementId: "G-JL4ZBMVG3M"
};

const appId = typeof __app_id !== 'undefined' ? __app_id : 'ebe-muebles-v4-light';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : myFirebaseConfig;

let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.error("Firebase init error:", e);
}

const getCollRef = (collectionName) => collection(db, 'artifacts', appId, 'public', 'data', collectionName);
const getDocRef = (collectionName, documentId) => doc(db, 'artifacts', appId, 'public', 'data', collectionName, documentId);

const getTodayStr = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split('T')[0];
};

const getMonday = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00Z');
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split('T')[0];
};

const addDays = (dateStr, days) => {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const formatShortDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}`;
};

const getDayName = (dateStr) => {
  return ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][new Date(dateStr + 'T12:00:00Z').getDay()];
};

export default function EbeMueblesPro() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('home');
  const [toast, setToast] = useState(null);

  // Global State
  const [appSettings, setAppSettings] = useState({ logoUrl: '' });
  const [employees, setEmployees] = useState([]);
  const [workLogs, setWorkLogs] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [insurances, setInsurances] = useState([]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
        setUser(auth.currentUser);
      } catch (e) {
        console.error("Auth error:", e);
      }
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubs = [];
    const subscribe = (colName, setter) => {
      return onSnapshot(getCollRef(colName), (snapshot) => {
        setter(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      }, (err) => console.error(err));
    };

    // Sub to app config/settings (document ID 'config')
    const configSub = onSnapshot(getDocRef('settings', 'config'), (docSnap) => {
      if (docSnap.exists()) setAppSettings(docSnap.data());
    });
    unsubs.push(configSub);

    unsubs.push(subscribe('employees', setEmployees));
    unsubs.push(subscribe('workLogs', setWorkLogs));
    unsubs.push(subscribe('advances', setAdvances));
    unsubs.push(subscribe('insurances', setInsurances));

    setLoading(false);
    return () => unsubs.forEach(u => u());
  }, [user]);

  if (loading) return <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500">Iniciando EBE Muebles...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-emerald-200 selection:text-emerald-900">

      { }
      {currentView !== 'home' && (
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
            <button
              onClick={() => setCurrentView('home')}
              className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors text-sm font-medium bg-slate-100 px-3 py-1.5 rounded-full"
            >
              <Lucide.ArrowLeft size={16} /> Inicio
            </button>
            <h1 className="font-semibold text-slate-800 flex-1 text-center pr-24 tracking-wide text-sm uppercase">
              {currentView === 'empleados' && 'Gestión de Personal'}
              {currentView === 'planilla' && 'Control de Asistencia'}
              {currentView === 'adelantos' && 'Registro de Adelantos'}
              {currentView === 'liquidacion' && 'Generador de Recibos'}
              {currentView === 'seguros' && 'Control de Seguros'}
            </h1>
          </div>
        </header>
      )}

      { }
      <main className="max-w-5xl mx-auto p-4 md:p-6 pb-24">
        {currentView === 'home' && <HomeView appSettings={appSettings} insurances={insurances} employees={employees} setView={setCurrentView} showToast={showToast} />}
        {currentView === 'empleados' && <EmpleadosView employees={employees} showToast={showToast} />}
        {currentView === 'planilla' && <PlanillaSemanalView employees={employees} workLogs={workLogs} showToast={showToast} />}
        {currentView === 'adelantos' && <AdelantosView employees={employees} advances={advances} showToast={showToast} />}
        {currentView === 'liquidacion' && <LiquidacionView employees={employees} workLogs={workLogs} advances={advances} appSettings={appSettings} />}
        {currentView === 'seguros' && <SegurosView insurances={insurances} showToast={showToast} />}
      </main>

      { }
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl text-white text-sm font-medium flex items-center gap-3 animate-fade-in-up z-50 ${toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-800'}`}>
          {toast.type === 'error' ? <Lucide.AlertCircle size={16} className="text-rose-200" /> : <Lucide.Check size={16} className="text-emerald-400" />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function HomeView({ appSettings, insurances, employees, setView, showToast }) {
  const today = getTodayStr();
  const [showConfig, setShowConfig] = useState(false);
  const [logoInput, setLogoInput] = useState(appSettings.logoUrl || '');

  const alerts = insurances.map(ins => {
    if (!ins.dueDate) return null;
    const isExpired = ins.dueDate < today;
    const daysLeft = Math.ceil((new Date(ins.dueDate) - new Date(today)) / (1000 * 60 * 60 * 24));

    if (isExpired) return { ...ins, status: 'expired', msg: '¡Vencido!' };
    if (daysLeft <= 15) return { ...ins, status: 'warning', msg: `Vence en ${daysLeft} días` };
    return null;
  }).filter(Boolean);

  const menuItems = [
    { id: 'planilla', title: 'Asistencia', icon: Lucide.CalendarCheck, desc: 'Lunes a Domingo', color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { id: 'adelantos', title: 'Adelantos', icon: Lucide.Banknote, desc: 'Efectivo y Transf.', color: 'text-amber-600', bg: 'bg-amber-100' },
    { id: 'liquidacion', title: 'Recibos', icon: Lucide.Receipt, desc: 'Balances semanales', color: 'text-slate-600', bg: 'bg-slate-200' },
    { id: 'empleados', title: 'Personal', icon: Lucide.Users, desc: `${employees.length} Activos`, color: 'text-blue-600', bg: 'bg-blue-100' },
    { id: 'seguros', title: 'Seguros', icon: Lucide.ShieldAlert, desc: 'Vencimientos', color: 'text-rose-600', bg: 'bg-rose-100' },
  ];

  const saveConfig = async () => {
    try {
      await setDoc(getDocRef('settings', 'config'), { logoUrl: logoInput });
      showToast("Logo actualizado");
      setShowConfig(false);
    } catch (e) {
      showToast("Error al guardar", "error");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in mt-2">

      { }
      <div className="text-center space-y-3 relative">
        <div className="relative inline-block cursor-pointer group" onClick={() => setShowConfig(!showConfig)}>
          {appSettings.logoUrl ? (
            <img src={appSettings.logoUrl} alt="Logo" className="w-20 h-20 mx-auto rounded-2xl border-2 border-white shadow-lg object-contain bg-white group-hover:ring-4 ring-emerald-100 transition-all" />
          ) : (
            <div className="w-20 h-20 mx-auto bg-white rounded-2xl flex items-center justify-center border-2 border-slate-200 shadow-md mb-2 group-hover:border-emerald-400 group-hover:shadow-lg transition-all">
              <Lucide.Hammer size={36} className="text-emerald-600" />
            </div>
          )}
          <div className="absolute -bottom-2 -right-2 bg-slate-800 text-white p-1.5 rounded-full shadow-md group-hover:scale-110 transition">
            <Lucide.Settings size={14} />
          </div>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800">EBE Muebles</h2>
        <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">Gestión Centralizada</p>
      </div>

      {showConfig && (
        <div className="max-w-md mx-auto bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex gap-2 animate-fade-in">
          <input type="text" value={logoInput} onChange={e => setLogoInput(e.target.value)} placeholder="URL de la imagen del logo..." className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-emerald-500" />
          <button onClick={saveConfig} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium">Guardar</button>
        </div>
      )}

      { }
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 max-w-3xl mx-auto">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className="flex flex-col items-center justify-center p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group"
          >
            <div className={`mb-3 p-3 rounded-full ${item.bg} group-hover:scale-110 transition-transform`}>
              <item.icon size={24} className={item.color} />
            </div>
            <h3 className="font-semibold text-slate-700">{item.title}</h3>
            <p className="text-[11px] font-medium text-slate-500 uppercase mt-1 tracking-wider">{item.desc}</p>
          </button>
        ))}
      </div>

      { }
      <div className="max-w-3xl mx-auto pt-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2"><Lucide.Bell size={14} /> Avisos de Seguros</span>
          <button onClick={() => setView('seguros')} className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors shadow-sm border border-slate-200">
            <Lucide.Plus size={12} /> AGREGAR
          </button>
        </h3>

        {alerts.length === 0 ? (
          <div className="p-4 bg-white rounded-2xl border border-slate-200 text-slate-500 text-sm text-center shadow-sm">
            Todo al día. No hay vencimientos próximos.
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map(alert => (
              <div key={alert.id} className={`flex items-center justify-between p-4 rounded-2xl border shadow-sm ${alert.status === 'expired' ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-full ${alert.status === 'expired' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                    {alert.type.toLowerCase().includes('cam') ? <Lucide.Truck size={18} /> : <Lucide.Shield size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">{alert.provider}</p>
                    <p className="text-xs font-medium text-slate-500">{alert.type} • Vence: {formatShortDate(alert.dueDate)}</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${alert.status === 'expired' ? 'bg-rose-600 text-white shadow-sm' : 'bg-amber-100 text-amber-700'}`}>
                  {alert.msg}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmpleadosView({ employees, showToast }) {
  const [formData, setFormData] = useState({
    name: '', dailyRate: '', dni: '', photoUrl: '', insuranceNum: '', conductCert: 'Pendiente'
  });

  const handleAddEmp = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.dailyRate) return showToast("Nombre y Monto son obligatorios", "error");
    try {
      const finalPhoto = formData.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=0f172a&color=fff&bold=true`;
      await addDoc(getCollRef('employees'), {
        ...formData,
        dailyRate: parseFloat(formData.dailyRate),
        photoUrl: finalPhoto,
        createdAt: new Date().toISOString()
      });
      showToast("Empleado registrado");
      setFormData({ name: '', dailyRate: '', dni: '', photoUrl: '', insuranceNum: '', conductCert: 'Pendiente' });
    } catch (err) {
      showToast("Error al guardar", "error");
    }
  };

  const deleteEmp = async (id) => {
    if (!window.confirm("¿Eliminar todos los datos de este empleado?")) return;
    await deleteDoc(getDocRef('employees', id));
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">

      { }
      <form onSubmit={handleAddEmp} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2"><Lucide.UserPlus size={18} className="text-emerald-600" /> Nuevo Empleado</h3>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Nombre Completo *</label>
            <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm" placeholder="Ej: Marcos Silva" required />
          </div>
          <div className="md:col-span-1">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Pago Diario ($) *</label>
            <input type="number" value={formData.dailyRate} onChange={e => setFormData({ ...formData, dailyRate: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-emerald-600 font-bold p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm" placeholder="30000" required />
          </div>
          <div className="md:col-span-1">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">DNI</label>
            <input type="text" value={formData.dni} onChange={e => setFormData({ ...formData, dni: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm" placeholder="Opcional" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">URL Foto de Perfil</label>
            <input type="text" value={formData.photoUrl} onChange={e => setFormData({ ...formData, photoUrl: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm" placeholder="https://..." />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Nº Seguro / ART</label>
            <input type="text" value={formData.insuranceNum} onChange={e => setFormData({ ...formData, insuranceNum: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm" placeholder="Nº de póliza..." />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Certificado B. Conducta</label>
            <select value={formData.conductCert} onChange={e => setFormData({ ...formData, conductCert: e.target.value })} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl focus:border-emerald-500 outline-none transition text-sm">
              <option value="Pendiente">Pendiente</option>
              <option value="Entregado">Entregado</option>
              <option value="No Aplica">No Aplica</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-xl font-bold transition shadow-sm text-sm w-full flex items-center justify-center gap-2">
              <Lucide.Save size={16} /> Guardar Ficha
            </button>
          </div>
        </div>
      </form>

      { }
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {employees.map(emp => (
          <div key={emp.id} className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 relative group">
            <button onClick={() => deleteEmp(emp.id)} className="absolute top-3 right-3 p-2 text-slate-400 hover:text-rose-600 bg-slate-50 rounded-full opacity-0 group-hover:opacity-100 transition shadow-sm">
              <Lucide.Trash2 size={14} />
            </button>

            <div className="flex items-center gap-4 mb-4">
              <img src={emp.photoUrl} alt="" className="w-16 h-16 rounded-full border border-slate-200 object-cover shadow-sm" />
              <div>
                <h3 className="font-bold text-slate-800 text-lg leading-tight">{emp.name}</h3>
                <p className="text-sm font-bold text-emerald-600 mt-0.5">${emp.dailyRate} <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">/ día</span></p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div>
                <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider mb-0.5">DNI</p>
                <p className="font-medium text-slate-700">{emp.dni || '-'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider mb-0.5">Seguro / ART</p>
                <p className="font-medium text-slate-700">{emp.insuranceNum || '-'}</p>
              </div>
              <div className="col-span-2 mt-1">
                <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider mb-0.5">Buena Conducta</p>
                <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${emp.conductCert === 'Entregado' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {emp.conductCert || 'Pendiente'}
                </span>
              </div>
            </div>
          </div>
        ))}
        {employees.length === 0 && (
          <div className="col-span-full p-8 text-center text-slate-500 bg-white border border-slate-200 rounded-3xl border-dashed">
            <Lucide.Users size={32} className="mx-auto mb-2 text-slate-300" />
            Aún no hay empleados registrados.
          </div>
        )}
      </div>
    </div>
  );
}

function PlanillaSemanalView({ employees, workLogs, showToast }) {
  const [weekStart, setWeekStart] = useState(() => getMonday(getTodayStr()));
  const locations = ['Taller', 'Córdoba', 'Obra'];

  const days = Array.from({ length: 7 }).map((_, i) => {
    const dateStr = addDays(weekStart, i);
    return { dateStr, shortDate: formatShortDate(dateStr), dayName: getDayName(dateStr) };
  });

  const logsMap = useMemo(() => {
    const map = {};
    employees.forEach(e => map[e.id] = {});
    workLogs.forEach(log => {
      if (map[log.employeeId]) map[log.employeeId][log.date] = log;
    });
    return map;
  }, [workLogs, employees]);

  const toggleAttendance = async (emp, dateStr, currentLog) => {
    try {
      if (!currentLog) {
        // Null -> Full Day
        await addDoc(getCollRef('workLogs'), {
          employeeId: emp.id, date: dateStr, status: 'full', location: 'Taller', dailyRateAtTime: emp.dailyRate
        });
      } else if (currentLog.status === 'full') {
        // Full Day -> Half Day
        await updateDoc(getDocRef('workLogs', currentLog.id), { status: 'half' });
      } else {
        // Half Day -> Null
        await deleteDoc(getDocRef('workLogs', currentLog.id));
      }
    } catch (e) { showToast("Error al guardar asistencia", "error"); }
  };

  const changeLocation = async (logId, newLocation) => {
    await updateDoc(getDocRef('workLogs', logId), { location: newLocation });
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto animate-fade-in">

      {/* Top Controls */}
      <div className="flex items-center justify-between bg-white p-2 rounded-2xl border border-slate-200 shadow-sm mb-4">
        <button onClick={() => setWeekStart(addDays(weekStart, -7))} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition"><Lucide.ChevronLeft size={18} /></button>
        <div className="text-center">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Semana del</span>
          <span className="text-sm font-bold text-slate-800">{formatShortDate(weekStart)} al {formatShortDate(addDays(weekStart, 6))}</span>
        </div>
        <button onClick={() => setWeekStart(addDays(weekStart, 7))} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition"><Lucide.ChevronRight size={18} /></button>
      </div>

      <div className="text-xs text-slate-500 text-center flex items-center justify-center gap-4 mb-2 font-medium">
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm"></div> Día Completo</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-amber-500 shadow-sm text-[8px] text-white flex items-center justify-center font-bold">1/2</div> Medio Día</div>
      </div>

      {/* Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-x-auto custom-scrollbar">
        <table className="w-full text-left min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50">
              <th className="p-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider w-40 sticky left-0 bg-slate-50 z-10 border-r border-slate-200">Personal</th>
              {days.map(d => (
                <th key={d.dateStr} className={`p-3 text-center text-xs font-bold border-r border-slate-200 last:border-0 ${d.dateStr === getTodayStr() ? 'text-emerald-600 bg-emerald-50/30' : 'text-slate-600'}`}>
                  {d.dayName} <span className="text-[10px] font-medium text-slate-400 block mt-0.5">{d.shortDate}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {employees.map(emp => (
              <tr key={emp.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                <td className="p-3 sticky left-0 bg-white z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                  <div className="flex items-center gap-3">
                    <img src={emp.photoUrl} className="w-8 h-8 rounded-full object-cover border border-slate-200" alt="" />
                    <span className="text-sm font-bold text-slate-700 truncate">{emp.name.split(' ')[0]} {emp.name.split(' ')[1]?.[0]}.</span>
                  </div>
                </td>
                {days.map(d => {
                  const log = logsMap[emp.id]?.[d.dateStr];
                  return (
                    <td key={d.dateStr} className={`p-2 border-r border-slate-100 last:border-0 align-middle text-center relative group ${d.dateStr === getTodayStr() ? 'bg-emerald-50/10' : ''}`}>
                      <div className="flex flex-col items-center justify-center gap-1.5 h-14">

                        {/* Dynamic Toggle Button */}
                        <button
                          onClick={() => toggleAttendance(emp, d.dateStr, log)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 border-2 shadow-sm
                                                ${!log ? 'bg-slate-50 border-slate-200 text-transparent hover:border-slate-300' : ''}
                                                ${log?.status === 'full' ? 'bg-emerald-500 border-emerald-600 text-white shadow-emerald-200' : ''}
                                                ${log?.status === 'half' ? 'bg-amber-500 border-amber-600 text-white shadow-amber-200' : ''}
                                            `}
                        >
                          {log?.status === 'full' && <Lucide.Check size={14} strokeWidth={4} />}
                          {log?.status === 'half' && <span className="text-[10px] font-black">1/2</span>}
                        </button>

                        {/* Location Selector */}
                        {log && (
                          <select
                            value={log.location}
                            onChange={(e) => changeLocation(log.id, e.target.value)}
                            className="text-[9px] uppercase tracking-wider font-bold text-slate-500 bg-transparent outline-none cursor-pointer hover:text-slate-800 text-center w-full appearance-none flex-1"
                          >
                            {locations.map(loc => <option key={loc} value={loc} className="bg-white">{loc}</option>)}
                          </select>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
            {employees.length === 0 && (
              <tr><td colSpan={8} className="p-8 text-center text-sm text-slate-500">Agrega empleados en la sección de Personal para marcar asistencia.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdelantosView({ employees, advances, showToast }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState('Efectivo');

  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(getTodayStr());

  const weekStart = getMonday(getTodayStr());
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedEmpId || !amount) return showToast("Faltan datos", "error");
    try {
      await addDoc(getCollRef('advances'), {
        employeeId: selectedEmpId, date: selectedDate, amount: parseFloat(amount), method, reason, timestamp: new Date().toISOString()
      });
      showToast("Adelanto registrado");
      setAmount(''); setReason('');
    } catch (err) { showToast("Error", "error"); }
  };

  const deleteAdv = async (id) => {
    if (!window.confirm("¿Borrar adelanto?")) return;
    await deleteDoc(getDocRef('advances', id));
  };

  const recentAdvs = [...advances].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 10);

  return (
    <div className="space-y-8 max-w-2xl mx-auto animate-fade-in">

      { }
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-md space-y-6">

        {/* Employee Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-3 uppercase tracking-wider ml-1">1. Seleccionar Empleado</label>
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
            {employees.map(emp => (
              <button
                key={emp.id}
                type="button"
                onClick={() => setSelectedEmpId(emp.id)}
                className={`flex flex-col items-center gap-2 min-w-[70px] transition-all ${selectedEmpId === emp.id ? 'scale-105' : 'opacity-60 hover:opacity-100'}`}
              >
                <div className={`w-14 h-14 rounded-full p-1 border-2 shadow-sm ${selectedEmpId === emp.id ? 'border-emerald-500 bg-emerald-50' : 'border-transparent bg-slate-50'}`}>
                  <img src={emp.photoUrl} className="w-full h-full rounded-full object-cover bg-white" alt="" />
                </div>
                <span className={`text-[10px] font-bold truncate w-full text-center ${selectedEmpId === emp.id ? 'text-emerald-700' : 'text-slate-500'}`}>{emp.name.split(' ')[0]}</span>
              </button>
            ))}
            {employees.length === 0 && <span className="text-sm text-slate-500 italic">Agrega empleados primero.</span>}
          </div>
        </div>

        {/* Date Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-3 uppercase tracking-wider ml-1">2. Seleccionar Día</label>
          <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
            {weekDays.map(dateStr => (
              <button
                key={dateStr}
                type="button"
                onClick={() => setSelectedDate(dateStr)}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all shadow-sm ${selectedDate === dateStr ? 'bg-emerald-600 border-emerald-600 text-white scale-105' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
              >
                {getDayName(dateStr)} <br /><span className={`text-[10px] ${selectedDate === dateStr ? 'text-emerald-100' : 'text-slate-400'}`}>{formatShortDate(dateStr)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Amount & Method */}
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider ml-1">3. Monto y Método</label>
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:border-emerald-500 focus-within:ring-2 ring-emerald-100 transition-all shadow-inner">
              <span className="pl-4 text-emerald-600 font-black text-xl">$</span>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="w-full bg-transparent p-4 text-slate-800 outline-none text-xl font-bold" placeholder="0" required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setMethod('Efectivo')} className={`py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${method === 'Efectivo' ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}><Lucide.Coins size={16} /> Efectivo</button>
            <button type="button" onClick={() => setMethod('Transferencia')} className={`py-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${method === 'Transferencia' ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}><Lucide.ArrowRightLeft size={16} /> Transferencia</button>
          </div>

          <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="w-full bg-white border border-slate-200 p-4 rounded-xl text-slate-800 text-sm outline-none focus:border-emerald-500 focus:ring-2 ring-emerald-100 shadow-sm" placeholder="Motivo / Detalle (Ej: Comida) - Opcional" />

          <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl transition-all shadow-md text-sm tracking-wide mt-2">
            Registrar Adelanto
          </button>
        </form>
      </div>

      { }
      <div>
        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 ml-2">Últimos Adelantos</h3>
        <div className="space-y-2">
          {recentAdvs.length === 0 && <div className="text-sm text-slate-500 pl-2">No hay adelantos cargados.</div>}
          {recentAdvs.map(adv => (
            <div key={adv.id} className="flex items-center justify-between p-4 bg-white border border-slate-200 shadow-sm rounded-2xl group">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                  {adv.method === 'Efectivo' ? <Lucide.Coins size={16} /> : <Lucide.ArrowRightLeft size={16} />}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-700">{employees.find(e => e.id === adv.employeeId)?.name}</p>
                  <p className="text-[11px] text-slate-500 font-medium">{formatShortDate(adv.date)} • {adv.reason || adv.method}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono font-bold text-rose-600 text-base">-${adv.amount}</span>
                <button onClick={() => deleteAdv(adv.id)} className="text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition"><Lucide.X size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LiquidacionView({ employees, workLogs, advances, appSettings }) {
  const [weekStart, setWeekStart] = useState(() => getMonday(getTodayStr()));
  const [selectedEmpId, setSelectedEmpId] = useState('');

  const days = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
  const weekEnd = days[6];

  // Process data only for selected employee with Full/Half logic
  const reportData = useMemo(() => {
    if (!selectedEmpId) return null;
    const emp = employees.find(e => e.id === selectedEmpId);
    if (!emp) return null;

    const empLogs = workLogs.filter(log => log.employeeId === emp.id && log.date >= weekStart && log.date <= weekEnd && (log.status === 'full' || log.status === 'half'));
    const empAdvs = advances.filter(adv => adv.employeeId === emp.id && adv.date >= weekStart && adv.date <= weekEnd);

    const subtotal = empLogs.reduce((sum, log) => {
      const rate = log.dailyRateAtTime || emp.dailyRate || 0;
      const multiplier = log.status === 'half' ? 0.5 : 1;
      return sum + (rate * multiplier);
    }, 0);

    const totalAdvances = empAdvs.reduce((sum, adv) => sum + adv.amount, 0);
    const totalToPay = Math.max(0, subtotal - totalAdvances);

    const logDetails = days.map(dateStr => {
      const log = empLogs.find(l => l.date === dateStr);
      let amount = 0;
      if (log) {
        amount = (log.dailyRateAtTime || emp.dailyRate) * (log.status === 'half' ? 0.5 : 1);
      }
      return {
        date: dateStr, shortDate: formatShortDate(dateStr), dayName: getDayName(dateStr),
        worked: !!log, status: log ? log.status : null, location: log ? log.location : '-', amount
      };
    });

    return { emp, subtotal, totalAdvances, totalToPay, logDetails, empAdvs };
  }, [selectedEmpId, weekStart, employees, workLogs, advances]);

  return (
    <div className="space-y-8 max-w-lg mx-auto animate-fade-in pb-10">

      {/* Controles Ocultos en impresión */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4">

        <div className="flex items-center gap-2">
          <Lucide.Calendar className="text-slate-400" size={18} />
          <input type="date" value={weekStart} onChange={e => setWeekStart(getMonday(e.target.value))} className="p-2.5 bg-slate-50 border border-slate-200 text-slate-800 rounded-xl outline-none font-bold text-sm w-full" />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider ml-1">Elegir Empleado</label>
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
            {employees.map(emp => (
              <button
                key={emp.id}
                onClick={() => setSelectedEmpId(emp.id)}
                className={`flex flex-col items-center gap-2 min-w-[70px] transition-all ${selectedEmpId === emp.id ? 'scale-105' : 'opacity-60 hover:opacity-100'}`}
              >
                <div className={`w-14 h-14 rounded-full p-1 border-2 shadow-sm ${selectedEmpId === emp.id ? 'border-slate-800 bg-slate-100' : 'border-transparent bg-slate-50'}`}>
                  <img src={emp.photoUrl} className="w-full h-full rounded-full object-cover bg-white" alt="" />
                </div>
                <span className={`text-[10px] font-bold truncate w-full text-center ${selectedEmpId === emp.id ? 'text-slate-800' : 'text-slate-500'}`}>{emp.name.split(' ')[0]}</span>
              </button>
            ))}
            {employees.length === 0 && <span className="text-sm text-slate-500 italic">Agrega empleados primero.</span>}
          </div>
        </div>
      </div>

      { }
      {reportData && (
        <div className="bg-white text-slate-800 rounded-[2rem] overflow-hidden shadow-2xl border border-slate-200 relative mb-10 ring-4 ring-white">

          {/* Header Ticket */}
          <div className="bg-slate-50 p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                {appSettings?.logoUrl ? <img src={appSettings.logoUrl} className="w-5 h-5 rounded object-cover" alt="logo" /> : <Lucide.Hammer size={12} />}
                Liquidación Semanal
              </h2>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1">{reportData.emp.name}</h3>
              <p className="text-xs text-slate-500 font-bold">{formatShortDate(weekStart)} al {formatShortDate(weekEnd)}</p>
            </div>
            <img src={reportData.emp.photoUrl} className="w-16 h-16 rounded-full shadow-md border-2 border-white object-cover bg-white" alt="" />
          </div>

          {/* Body Ticket */}
          <div className="p-6 space-y-8">

            {/* Cuadrícula Asistencia */}
            <div>
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">1. Días Trabajados</h4>
              <div className="grid grid-cols-7 gap-1.5">
                {reportData.logDetails.map(ld => (
                  <div key={ld.date} className={`flex flex-col items-center justify-center py-2 rounded-xl border shadow-sm ${ld.worked ? (ld.status === 'half' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800') : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                    <span className="text-[10px] font-black uppercase">{ld.dayName}</span>
                    {ld.worked ? (ld.status === 'half' ? <span className="text-[10px] font-black mt-1 bg-amber-200 px-1.5 rounded">1/2</span> : <Lucide.CheckCircle2 size={16} className="mt-1" />) : <Lucide.Minus size={16} className="mt-1 opacity-30" />}
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center mt-4 text-base">
                <span className="text-slate-500 font-bold">Subtotal Base</span>
                <span className="font-black text-slate-800 text-lg">${reportData.subtotal}</span>
              </div>
            </div>

            {/* Descuentos Adelantos */}
            <div>
              <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 pb-2">2. Adelantos Entregados</h4>
              {reportData.empAdvs.length === 0 ? (
                <p className="text-sm text-slate-400 font-medium">Sin adelantos registrados esta semana.</p>
              ) : (
                <div className="space-y-3">
                  {reportData.empAdvs.map(adv => (
                    <div key={adv.id} className="flex justify-between items-center text-sm">
                      <div className="text-slate-600 font-bold flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                        {getDayName(adv.date)} {adv.reason ? ` - ${adv.reason}` : ` - ${adv.method}`}
                      </div>
                      <span className="font-mono font-bold text-rose-600 text-base">-${adv.amount}</span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-dashed border-slate-200 text-base">
                    <span className="text-slate-500 font-bold">Total Descuentos</span>
                    <span className="font-black text-rose-600 text-lg">-${reportData.totalAdvances}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Total Ticket */}
          <div className="bg-slate-900 p-6 flex items-end justify-between">
            <span className="text-xs font-black text-slate-300 uppercase tracking-widest">Total Final a Pagar</span>
            <span className="text-4xl font-black text-emerald-400 tracking-tighter">${reportData.totalToPay}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function SegurosView({ insurances, showToast }) {
  const [type, setType] = useState('');
  const [provider, setProvider] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [editingId, setEditingId] = useState(null);

  const sugerenciasSeguros = [
    "Seguro Vehicular (Camión)",
    "Seguro Vehicular (Camioneta)",
    "Seguro de Vida Personal",
    "ART / Riesgos de Trabajo",
    "Seguro de Taller / Incendio"
  ];

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!type || !provider || !dueDate) return showToast("Faltan datos", "error");
    try {
      if (editingId) {
        await updateDoc(getDocRef('insurances', editingId), { type, provider, dueDate });
        showToast("Seguro actualizado exitosamente");
        setEditingId(null);
      } else {
        await addDoc(getCollRef('insurances'), { type, provider, dueDate, createdAt: new Date().toISOString() });
        showToast("Seguro guardado exitosamente");
      }
      setType(''); setProvider(''); setDueDate('');
    } catch (err) { showToast("Error", "error"); }
  };

  const handleEdit = (ins) => {
    setType(ins.type);
    setProvider(ins.provider);
    setDueDate(ins.dueDate);
    setEditingId(ins.id);
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Subir al formulario suavemente
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
      <form onSubmit={handleAdd} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-5 items-end">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Tipo de Seguro</label>
          <input list="insurance-types" value={type} onChange={e => setType(e.target.value)} placeholder="Ej: Seguro de Vida..." className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl outline-none focus:border-emerald-500 text-sm font-medium" required />
          <datalist id="insurance-types">
            {sugerenciasSeguros.map(s => <option key={s} value={s} />)}
          </datalist>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Compañía / Detalle</label>
          <input type="text" value={provider} onChange={e => setProvider(e.target.value)} placeholder="Ej: La Segunda - Patente XYZ" className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl outline-none focus:border-emerald-500 text-sm font-medium" required />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1 ml-1 uppercase tracking-wider">Vencimiento</label>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-800 p-3 rounded-xl outline-none focus:border-emerald-500 text-sm font-bold" required />
        </div>

        { }
        <div className="md:col-span-3 flex gap-3">
          <button type="submit" className="flex-1 bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl transition text-sm shadow-md flex items-center justify-center gap-2">
            {editingId ? <Lucide.Save size={18} /> : <Lucide.ShieldCheck size={18} />}
            {editingId ? 'Actualizar Vencimiento' : 'Guardar Vencimiento'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setType(''); setProvider(''); setDueDate(''); }} className="px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-3.5 rounded-xl transition text-sm shadow-sm border border-slate-200">
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[...insurances].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map(ins => {
          const isExpired = ins.dueDate < getTodayStr();
          return (
            <div key={ins.id} className={`p-5 rounded-3xl border shadow-sm relative group flex justify-between items-center transition-all ${isExpired ? 'bg-rose-50 border-rose-200' : 'bg-white border-slate-200 hover:border-emerald-200'}`}>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {ins.type.toLowerCase().includes('cam') ? <Lucide.Truck size={16} className={isExpired ? 'text-rose-600' : 'text-slate-400'} /> : <Lucide.Shield size={16} className={isExpired ? 'text-rose-600' : 'text-slate-400'} />}
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{ins.type}</span>
                </div>
                <h3 className={`font-black text-base ${isExpired ? 'text-rose-700' : 'text-slate-800'}`}>{ins.provider}</h3>
                <p className="text-xs font-bold text-slate-500 mt-1">Vence: <span className={isExpired ? 'text-rose-600' : 'text-slate-700'}>{formatShortDate(ins.dueDate)}</span></p>
              </div>

              <div className="flex flex-col items-end gap-2">
                {isExpired && <span className="bg-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg shadow-sm">VENCIDO</span>}

                { }
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => handleEdit(ins)} className="text-slate-400 hover:text-emerald-600 bg-white shadow-sm p-2 rounded-full border border-slate-100"><Lucide.Edit2 size={16} /></button>
                  <button onClick={() => { if (window.confirm('¿Borrar seguro?')) deleteDoc(getDocRef('insurances', ins.id)) }} className="text-slate-400 hover:text-rose-600 bg-white shadow-sm p-2 rounded-full border border-slate-100"><Lucide.Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          )
        })}
        {insurances.length === 0 && <div className="col-span-full p-8 text-center text-slate-500 bg-white border border-slate-200 rounded-3xl border-dashed">No hay seguros registrados.</div>}
      </div>
    </div>
  )
}