import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  LayoutDashboard, 
  AlertTriangle, 
  User, 
  LogOut, 
  CheckCircle,
  HelpCircle,
  Bell,
  Settings,
  Shield,
  Lock,
  Mail,
  UserCheck
} from 'lucide-react';
import { ItaEvidence, UserProfile, UserRole } from './types';
import { ReporteEvidencias, UserITAReport } from './components/ReporteEvidencias';
import { DashboardAuditoria } from './components/DashboardAuditoria';
import { PanelRetroalimentacion } from './components/PanelRetroalimentacion';
import { ConfiguracionListas } from './components/ConfiguracionListas';
import { AdminITAParametrization } from './components/AdminITAParametrization';
import { updateConfigDoc } from './firebase/db';



// Real-time listener checks if Firebase configuration exists.
import { db, auth } from './firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { loginUser, registerUser, logoutUser, fetchUserProfile } from './firebase/auth';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  setDoc,
  where
} from 'firebase/firestore';

const DEFAULT_AREAS = [
  'Dirección de Planeación y Direccionamiento Corporativo',
  'Dirección de Primera Infancia',
  'Dirección de Niñez y Adolescencia',
  'Dirección de Nutrición',
  'Dirección de Relación con el Ciudadano',
  'Subdirección General'
];

const DEFAULT_NUMERALS = [
  { code: '1.1', label: '1.1 Misión, Visión y Funciones' },
  { code: '1.2', label: '1.2 Organigrama e Integrantes' },
  { code: '2.1', label: '2.1 Normatividad General' },
  { code: '3.1', label: '3.1 Presupuesto Asignado' },
  { code: '3.4', label: '3.4 Presupuesto Ejecutado' },
  { code: '4.1', label: '4.1 Contratación / SECOP' },
  { code: '5.1', label: '5.1 Trámites y Servicios' }
];

const DEFAULT_ACTIVIDADES = [
  'Publicación del Plan de Acción y Políticas Públicas',
  'Estructura Orgánica y Directorio Telefónico',
  'Compendio Normativo y Resoluciones Internas',
  'Presupuesto General y Estados Financieros Anuales',
  'Reporte de Ejecución Trimestral de Gastos',
  'Contratos Públicos Registrados en SECOP II',
  'Guía de Trámites ante la Entidad y Canales Ciudadanos'
];

const MOCK_MisionalUser: UserProfile = {
  uid: 'user-carlos-gomez',
  email: 'carlos.gomez@icbf.gov.co',
  role: 'area_misional',
  name: 'Carlos Gómez (Dir. Financiera)',
  createdAt: '2026-03-20T08:00:00Z'
};

const MOCK_AuditorUser: UserProfile = {
  uid: 'user-adriana-silva',
  email: 'adriana.silva@icbf.gov.co',
  role: 'drc_auditor',
  name: 'Adriana Silva (Auditor DRC)',
  createdAt: '2026-03-10T08:00:00Z'
};

const INITIAL_MOCK_EVIDENCES: ItaEvidence[] = [
  {
    id: 'ev-1',
    numeral: '3.1',
    url: 'https://www.icbf.gov.co/transparencia/presupuesto/ejecucion-2024',
    description: 'Se adjunta la ejecución presupuestal a corte del mes pasado para la revisión del auditor encargado del área financiera.',
    userId: 'user-carlos-gomez',
    userName: 'Carlos Gómez (Dir. Financiera)',
    timestamp: '2026-06-25T13:07:00-05:00',
    status: 'Pendiente Revisión',
    rejectReason: null,
    auditDate: null,
    auditorRole: null
  },
  {
    id: 'ev-2',
    numeral: '1.2',
    url: 'https://www.icbf.gov.co/institucional/organigrama',
    description: 'Organigrama institucional vigente aprobado por resolución de la Junta Directiva.',
    userId: 'user-luis-fernando',
    userName: 'Luis Fernando (Planeación)',
    timestamp: '2026-06-23T20:37:00-05:00',
    status: 'Aprobado',
    rejectReason: null,
    auditDate: '2026-06-24T10:00:00-05:00',
    auditorRole: 'Dirección de Relación con el Ciudadano'
  },
  {
    id: 'ev-3',
    numeral: '2.1',
    url: 'https://intranet.icbf.gov.co/resoluciones-internas',
    description: 'Compendio de resoluciones del área misional de primera infancia.',
    userId: 'user-carlos-gomez',
    userName: 'Carlos Gómez (Dir. Financiera)',
    timestamp: '2026-06-22T10:12:00-05:00',
    status: 'Rechazado',
    rejectReason: 'El enlace apunta a la intranet institucional. La ciudadanía no tiene acceso a este servidor. Por favor, publicar el repositorio en la web pública para cumplir con el principio de transparencia activa.',
    auditDate: '2026-06-23T15:30:00-05:00',
    auditorRole: 'Dirección de Relación con el Ciudadano'
  }
];

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  timestamp: string;
  read: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

function App() {
  const [appId] = useState('icbf-ita-matriz');
  const [currentUser, setCurrentUser] = useState<UserProfile>(MOCK_MisionalUser);
  const [evidences, setEvidences] = useState<ItaEvidence[]>(INITIAL_MOCK_EVIDENCES);
  const [activeTab, setActiveTab] = useState<'reporte' | 'revision' | 'retroalimentacion' | 'configuracion'>('reporte');
  const [usingFirebase, setUsingFirebase] = useState(false);
  const [localSessionActive, setLocalSessionActive] = useState(true);

  // Lists configurations state
  const [areas, setAreas] = useState<string[]>(DEFAULT_AREAS);
  const [numerals, setNumerals] = useState<{ code: string; label: string }[]>(DEFAULT_NUMERALS);
  const [actividades, setActividades] = useState<string[]>(DEFAULT_ACTIVIDADES);

  // Authentication State
  const [fbUser, setFbUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  
  // Auth Form fields
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Notification and Toast states
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  const triggerNotification = (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error' = 'info') => {
    // 1. Add to bell list
    const notifId = `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNotif: AppNotification = {
      id: notifId,
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);

    // 2. Add to toast list
    const toastId = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newToast: ToastMessage = {
      id: toastId,
      title,
      message,
      type
    };
    setToasts(prev => [...prev, newToast]);

    // Remove toast after 4 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, 4000);
  };

  // Firebase configurations detection & Auth State changes observer
  useEffect(() => {
    const isFirebaseConfigured = !!db.app.options.apiKey && db.app.options.apiKey !== 'mock-api-key-for-local-development';

    if (isFirebaseConfigured) {
      setUsingFirebase(true);
      const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
        setAuthLoading(true);
        if (user) {
          try {
            const profile = await fetchUserProfile(user.uid);
            if (profile) {
              setCurrentUser(profile);
            } else {
              // Create default profile if user exists in Auth but not Firestore
              const defaultProfile: UserProfile = {
                uid: user.uid,
                email: user.email || '',
                role: 'area_misional',
                name: user.displayName || 'Funcionario ICBF',
                createdAt: new Date().toISOString()
              };
              setCurrentUser(defaultProfile);
            }
            setFbUser(user);
          } catch (err) {
            console.error("Error setting authenticated user:", err);
          }
        } else {
          setFbUser(null);
          setCurrentUser(MOCK_MisionalUser);
        }
        setAuthLoading(false);
      });
      return () => unsubscribeAuth();
    } else {
      setUsingFirebase(false);
      setAuthLoading(false);
    }
  }, []);

  // Firestore sync effect
  useEffect(() => {
    if (!usingFirebase || !fbUser) {
      // In local mode, keep showing initial mock evidences
      setEvidences(INITIAL_MOCK_EVIDENCES);
      return;
    }

    const colPath = `artifacts/${appId}/public/data/ita_evidences`;
    let q;
    
    // Mission area users can only query their own files, while auditors can read all.
    // Querying the full collection as a Mission user would violate rules.
    // We removed orderBy to prevent Firestore from requiring composite indexes.
    if (currentUser.role === 'drc_auditor') {
      q = query(collection(db, colPath));
    } else {
      q = query(
        collection(db, colPath), 
        where('userId', '==', currentUser.uid)
      );
    }
    
    // Bind live listeners
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ItaEvidence[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as ItaEvidence);
      });
      
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // Real-time status update change detection for functionary notifications
      setEvidences(prev => {
        // Only run if we had data previously loaded (so we don't notify for everything on initial load)
        if (prev.length > 0 && prev !== INITIAL_MOCK_EVIDENCES) {
          list.forEach(newEv => {
            const oldEv = prev.find(e => e.id === newEv.id);
            if (oldEv && oldEv.status !== newEv.status) {
              if (currentUser.role === 'area_misional' && newEv.userId === currentUser.uid) {
                if (newEv.status === 'Aprobado') {
                  triggerNotification(
                    'Evidencia Aprobada', 
                    `Tu evidencia del Numeral ${newEv.numeral} ha sido aprobada por la DRC.`, 
                    'success'
                  );
                } else if (newEv.status === 'Rechazado') {
                  triggerNotification(
                    'Hallazgo de Evidencia', 
                    `Tu evidencia del Numeral ${newEv.numeral} fue rechazada: "${newEv.rejectReason}"`, 
                    'warning'
                  );
                }
              }
            }
          });
        }
        return list;
      });
    }, (error) => {
      console.error("Firestore read error (rules block or connection issues):", error);
    });

    return () => unsubscribe();
  }, [appId, usingFirebase, fbUser, currentUser.role, currentUser.uid]);

  // Configuration sync effect
  useEffect(() => {
    if (usingFirebase) {
      const unsubConfig = onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'ita_configs', 'lists'), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.areas) setAreas(data.areas);
          if (data.numerals) setNumerals(data.numerals);
          if (data.actividades) setActividades(data.actividades);
        }
      });
      return () => unsubConfig();
    } else {
      const storedAreas = localStorage.getItem('ita_config_areas');
      const storedNumerals = localStorage.getItem('ita_config_numerals');
      const storedActividades = localStorage.getItem('ita_config_actividades');
      if (storedAreas) {
        try { setAreas(JSON.parse(storedAreas)); } catch (e) {}
      } else {
        setAreas(DEFAULT_AREAS);
      }
      if (storedNumerals) {
        try { setNumerals(JSON.parse(storedNumerals)); } catch (e) {}
      } else {
        setNumerals(DEFAULT_NUMERALS);
      }
      if (storedActividades) {
        try { setActividades(JSON.parse(storedActividades)); } catch (e) {}
      } else {
        setActividades(DEFAULT_ACTIVIDADES);
      }
    }
  }, [usingFirebase, appId]);

  const handleSaveConfig = async (newConfig: { areas: string[]; numerals: { code: string; label: string }[]; actividades: string[] }) => {
    try {
      if (usingFirebase) {
        await updateConfigDoc(appId, newConfig, currentUser);
      } else {
        localStorage.setItem('ita_config_areas', JSON.stringify(newConfig.areas));
        localStorage.setItem('ita_config_numerals', JSON.stringify(newConfig.numerals));
        localStorage.setItem('ita_config_actividades', JSON.stringify(newConfig.actividades));
        setAreas(newConfig.areas);
        setNumerals(newConfig.numerals);
        setActividades(newConfig.actividades);
      }
    } catch (err: any) {
      console.error("Error updating configuration:", err);
      throw err;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setFormSubmitting(true);
    try {
      await loginUser(authEmail, authPassword);
      setAuthSuccess("¡Inicio de sesión exitoso!");
    } catch (err: any) {
      setAuthError(err.message || "Error al iniciar sesión. Verifica tu correo y contraseña.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    if (!authName.trim()) {
      setAuthError("Por favor ingresa tu nombre completo.");
      return;
    }
    setFormSubmitting(true);
    try {
      await registerUser(authEmail, authPassword, authName);
      setAuthSuccess("Usuario registrado exitosamente. Tu rol asignado es 'area_misional'.");
    } catch (err: any) {
      setAuthError(err.message || "Error al registrar usuario.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (window.confirm("¿Seguro que deseas cerrar la sesión en Firebase?")) {
      try {
        await logoutUser();
        setFbUser(null);
      } catch (err) {
        console.error("Error signing out:", err);
      }
    }
  };

  // Switch role handler (easily demo both area_misional and drc_auditor flows in local mode)
  const handleRoleToggle = () => {
    if (currentUser.role === 'area_misional') {
      setCurrentUser(MOCK_AuditorUser);
      setActiveTab('revision'); // Shift to audit tab
    } else {
      setCurrentUser(MOCK_MisionalUser);
      setActiveTab('reporte'); // Shift to reporting tab
    }
  };

  // Submit new evidence
  const handleSubmitEvidence = async (numeral: string, url: string, description: string) => {
    const newId = `ev-${Date.now()}`;
    const newEvidence: ItaEvidence = {
      id: newId,
      numeral,
      url,
      description,
      userId: currentUser.uid,
      userName: currentUser.name,
      timestamp: new Date().toISOString(),
      status: 'Pendiente Revisión',
      rejectReason: null,
      auditDate: null,
      auditorRole: null,
      isValidated: true // Enforce that link has been validated
    };

    if (usingFirebase) {
      const colPath = `artifacts/${appId}/public/data/ita_evidences`;
      await setDoc(doc(db, colPath, newId), newEvidence);
      triggerNotification('Reporte Creado', `Evidencia para Numeral ${numeral} guardada en Firestore.`, 'success');
    } else {
      setEvidences(prev => [newEvidence, ...prev]);
      triggerNotification('Reporte Creado', `Evidencia para Numeral ${numeral} creada localmente.`, 'success');
    }
  };

  // Delete evidence
  const handleDeleteEvidence = async (id: string) => {
    if (window.confirm('¿Está seguro de eliminar esta evidencia pendiente de revisión?')) {
      const target = evidences.find(e => e.id === id);
      const numeralLabel = target ? target.numeral : '';
      if (usingFirebase) {
        const colPath = `artifacts/${appId}/public/data/ita_evidences`;
        await deleteDoc(doc(db, colPath, id));
        triggerNotification('Reporte Eliminado', `La evidencia para Numeral ${numeralLabel} fue eliminada.`, 'info');
      } else {
        setEvidences(prev => prev.filter(e => e.id !== id));
        triggerNotification('Reporte Eliminado', `La evidencia para Numeral ${numeralLabel} fue eliminada de la simulación.`, 'info');
      }
    }
  };

  // Audit evaluation (DRC Auditor)
  const handleAuditEvidence = async (id: string, decision: 'Aprobado' | 'Rechazado', rejectReason: string | null) => {
    const updates = {
      status: decision,
      rejectReason: decision === 'Rechazado' ? rejectReason : null,
      auditDate: new Date().toISOString(),
      auditorRole: 'Dirección de Relación con el Ciudadano' as const
    };

    const target = evidences.find(e => e.id === id);
    const numeralLabel = target ? target.numeral : '';

    if (usingFirebase) {
      const colPath = `artifacts/${appId}/public/data/ita_evidences`;
      await updateDoc(doc(db, colPath, id), updates);
      triggerNotification(
        decision === 'Aprobado' ? 'Evidencia Aprobada' : 'Evidencia Rechazada',
        `Numeral ${numeralLabel} evaluado como ${decision.toUpperCase()}`,
        decision === 'Aprobado' ? 'success' : 'warning'
      );
    } else {
      setEvidences(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
      triggerNotification(
        decision === 'Aprobado' ? 'Evidencia Aprobada' : 'Evidencia Rechazada',
        `Numeral ${numeralLabel} simulado como ${decision.toUpperCase()}`,
        decision === 'Aprobado' ? 'success' : 'warning'
      );
    }
  };

  // Correct evidence (Area Misional user)
  const handleCorrectEvidence = async (id: string, newUrl: string, correctionNote: string | null) => {
    const updates = {
      url: newUrl,
      status: 'Pendiente Revisión' as const,
      rejectReason: null,
      auditDate: null,
      auditorRole: null,
      correctionNote: correctionNote || null,
      timestamp: new Date().toISOString(),
      isValidated: true
    };

    const target = evidences.find(e => e.id === id);
    const numeralLabel = target ? target.numeral : '';

    if (usingFirebase) {
      const colPath = `artifacts/${appId}/public/data/ita_evidences`;
      await updateDoc(doc(db, colPath, id), updates);
      triggerNotification('Evidencia Corregida', `Se reenvía el Numeral ${numeralLabel} con el nuevo enlace.`, 'success');
    } else {
      setEvidences(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
      triggerNotification('Evidencia Corregida', `Se reenvía el Numeral ${numeralLabel} con el nuevo enlace local.`, 'success');
    }
  };

  // Load / reset mock data
  const handleLoadMockData = () => {
    if (usingFirebase && currentUser.role !== 'area_misional') {
      alert('Solo los funcionarios (area_misional) pueden registrar o cargar evidencias en Firestore.');
      return;
    }
    if (window.confirm('¿Desea restaurar los casos de prueba por defecto?')) {
      if (usingFirebase) {
        const colPath = `artifacts/${appId}/public/data/ita_evidences`;
        INITIAL_MOCK_EVIDENCES.forEach(async (item) => {
          const adaptedItem = {
            ...item,
            userId: currentUser.uid,
            userName: currentUser.name
          };
          await setDoc(doc(db, colPath, item.id), adaptedItem);
        });
      } else {
        setEvidences(INITIAL_MOCK_EVIDENCES);
      }
    }
  };

  // Counter of rejected reports for current misional user
  const rejectedCount = evidences.filter(e => e.status === 'Rechazado' && e.userId === currentUser.uid).length;

  if (usingFirebase && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-t-icbf-green border-r-transparent border-slate-700 rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-bold tracking-wider text-slate-300">Cargando perfil de Firebase...</p>
        </div>
      </div>
    );
  }

  if ((usingFirebase && !fbUser) || (!usingFirebase && !localSessionActive)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden">
        {/* Soft background glow */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-icbf-blue/15 rounded-full filter blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-icbf-green/10 rounded-full filter blur-[100px] pointer-events-none"></div>

        <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10">
          
          {/* Logo / Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-icbf-blue to-icbf-blue-light rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl shadow-lg border border-icbf-blue/20">
              🇨🇴
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Matriz ITA - ICBF</h1>
            <p className="text-xs text-slate-400 mt-1.5 font-medium">Portal de Evidencias de Transparencia Activa</p>
          </div>

          {!usingFirebase ? (
            /* Local Simulation Role Selection Screen */
            <div className="space-y-5 text-left">
              <div className="text-center mb-6 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <p className="text-xs font-bold text-icbf-green uppercase tracking-wider">Simulación Local Activa</p>
                <p className="text-[11px] text-slate-400 mt-1">Selecciona un perfil para ingresar al sistema y probar los flujos.</p>
              </div>

              <div className="space-y-3">
                {/* Funcionario Option Card */}
                <button
                  onClick={() => {
                    setCurrentUser(MOCK_MisionalUser);
                    setActiveTab('reporte');
                    setLocalSessionActive(true);
                    triggerNotification('Inicio de Sesión', 'Ingresaste como Funcionario (Simulación)', 'success');
                  }}
                  className="w-full p-4 bg-slate-850 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-2xl transition-all text-left flex items-center gap-4 hover-lift"
                >
                  <div className="w-10 h-10 rounded-full bg-icbf-blue/20 text-icbf-blue-light flex items-center justify-center font-bold">
                    <User size={20} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Perfil Funcionario</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">{MOCK_MisionalUser.name}</p>
                    <p className="text-[9px] text-slate-500">{MOCK_MisionalUser.email}</p>
                  </div>
                </button>

                {/* Auditor Option Card */}
                <button
                  onClick={() => {
                    setCurrentUser(MOCK_AuditorUser);
                    setActiveTab('revision');
                    setLocalSessionActive(true);
                    triggerNotification('Inicio de Sesión', 'Ingresaste como Auditor (Simulación)', 'success');
                  }}
                  className="w-full p-4 bg-slate-850 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-2xl transition-all text-left flex items-center gap-4 hover-lift"
                >
                  <div className="w-10 h-10 rounded-full bg-icbf-blue/20 text-icbf-blue-light flex items-center justify-center font-bold">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Perfil Auditor</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">{MOCK_AuditorUser.name}</p>
                    <p className="text-[9px] text-slate-500">{MOCK_AuditorUser.email}</p>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            /* Normal Firebase Forms */
            <>
              {/* Tabs */}
              <div className="flex bg-slate-950 p-1.5 rounded-2xl mb-6 border border-slate-800/80">
                <button 
                  onClick={() => { setAuthTab('login'); setAuthError(null); setAuthSuccess(null); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    authTab === 'login' 
                      ? 'bg-icbf-blue text-white shadow' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Iniciar Sesión
                </button>
                <button 
                  onClick={() => { setAuthTab('register'); setAuthError(null); setAuthSuccess(null); }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    authTab === 'register' 
                      ? 'bg-icbf-blue text-white shadow' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Registrarse
                </button>
              </div>

              {/* Form alert states */}
              {authError && (
                <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-semibold leading-relaxed text-left flex gap-2">
                  <span className="shrink-0 text-sm">⚠️</span>
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="mb-5 p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl font-semibold leading-relaxed text-left flex gap-2">
                  <span className="shrink-0 text-sm">✅</span>
                  <span>{authSuccess}</span>
                </div>
              )}

              {/* Forms */}
              <form onSubmit={authTab === 'login' ? handleLogin : handleRegister} className="space-y-4 text-left">
                
                {authTab === 'register' && (
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">Nombre Completo</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                        <UserCheck size={16} />
                      </span>
                      <input 
                        type="text" 
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Ej. Carlos Gómez"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue placeholder-slate-600 transition-all"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">Correo Electrónico</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                      <Mail size={16} />
                    </span>
                    <input 
                      type="email" 
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="ejemplo@icbf.gov.co"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue placeholder-slate-600 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">Contraseña</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                      <Lock size={16} />
                    </span>
                    <input 
                      type="password" 
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-11 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue placeholder-slate-600 transition-all"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={formSubmitting}
                  className="w-full bg-gradient-to-r from-icbf-blue to-icbf-blue-light hover:brightness-110 active:scale-[0.98] text-white font-extrabold py-3.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md shadow-icbf-blue/15 mt-6 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {formSubmitting && <span className="w-3.5 h-3.5 border-2 border-t-white border-r-transparent rounded-full animate-spin"></span>}
                  <span>{authTab === 'login' ? 'Ingresar al Sistema' : 'Completar Registro'}</span>
                </button>
              </form>

              {/* Footer Notice */}
              <div className="mt-8 pt-6 border-t border-slate-800/80 text-left">
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/60">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    💡 Nota de Prueba de Roles:
                  </p>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Por seguridad, todo nuevo registro se crea con el rol de <strong>Funcionario (area_misional)</strong>. Si deseas ingresar como <strong>Auditor (drc_auditor)</strong>:
                  </p>
                  <ol className="list-decimal list-inside text-[10px] text-slate-400 mt-1.5 space-y-1 pl-1">
                    <li>Regístrate aquí.</li>
                    <li>Abre tu consola de Firestore.</li>
                    <li>Ve a la colección <code>users</code> y edita el campo <code>role</code> de tu UID a <code>drc_auditor</code>.</li>
                  </ol>
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      
      {/* SIDEBAR PANEL - LEFT */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shrink-0">
        
        {/* Brand logo */}
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-800 bg-slate-950">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-icbf-blue to-icbf-blue-light flex items-center justify-center text-white font-extrabold text-sm shadow-md">
            🇨🇴
          </div>
          <div className="text-left">
            <p className="font-extrabold text-sm text-white tracking-wider leading-none">Módulo ITA</p>
            <p className="text-[9px] text-icbf-green font-bold mt-0.5 tracking-widest uppercase">Gobierno Abierto</p>
          </div>
        </div>

        {/* User Info card */}
        <div className="p-4 mx-3 my-4 bg-slate-800/50 rounded-xl border border-slate-800/40 text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-icbf-blue/30 text-icbf-blue-light flex items-center justify-center font-bold text-sm shrink-0 border border-icbf-blue/20">
              <User size={16} />
            </div>
            <div className="truncate">
              <p className="font-bold text-xs text-white truncate">{currentUser.name}</p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{currentUser.email}</p>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-grow px-3 space-y-1 text-left">
          
          {/* View 1: Reporte de Evidencias (Funcionario) */}
          {currentUser.role === 'area_misional' && (
            <>
              <button 
                onClick={() => setActiveTab('reporte')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'reporte' 
                    ? 'bg-icbf-blue text-white shadow-md shadow-icbf-blue/15' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <ClipboardList size={16} />
                <span>Reporte de Evidencias</span>
              </button>

              <button 
                onClick={() => setActiveTab('retroalimentacion')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'retroalimentacion' 
                    ? 'bg-icbf-blue text-white shadow-md shadow-icbf-blue/15' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle size={16} />
                  <span>Retroalimentación</span>
                </div>
                {rejectedCount > 0 && (
                  <span className="bg-rose-500 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                    {rejectedCount}
                  </span>
                )}
              </button>
            </>
          )}

          {/* View 2: Dashboard de Revisión (Auditor) */}
          {currentUser.role === 'drc_auditor' && (
            <>
              <button 
                onClick={() => setActiveTab('revision')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'revision' 
                    ? 'bg-icbf-blue text-white shadow-md shadow-icbf-blue/15' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutDashboard size={16} />
                <span>Reporte de Evidencias</span>
              </button>

              <button 
                onClick={() => setActiveTab('configuracion')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'configuracion' 
                    ? 'bg-icbf-blue text-white shadow-md shadow-icbf-blue/15' 
                    : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Settings size={16} />
                <span>Configuración de Listas</span>
              </button>
            </>
          )}

        </nav>

        {/* Footer controls inside sidebar */}
        <div className="p-3 border-t border-slate-800 space-y-2.5">
          
          {/* DB mode info */}
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-slate-500 px-2">
            <span>Base de Datos:</span>
            <span className={usingFirebase ? 'text-emerald-400' : 'text-amber-400'}>
              {usingFirebase ? 'Firestore Online' : 'Simulación Local'}
            </span>
          </div>

          {/* Configuration button */}
          <button 
            onClick={() => {
              if (currentUser.role === 'drc_auditor') {
                setActiveTab('configuracion');
              } else {
                alert('La configuración solo está disponible para auditores.');
              }
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-300 transition-colors"
          >
            <Settings size={14} />
            <span>Configuración</span>
          </button>

          {/* Sign out / Exit */}
          <button 
            onClick={usingFirebase && fbUser ? handleSignOut : () => {
              if (window.confirm("¿Deseas cerrar la sesión de simulación?")) {
                setLocalSessionActive(false);
              }
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-400/80 hover:text-rose-400 transition-colors"
          >
            <LogOut size={14} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER PANEL - RIGHT */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* TOP BAR BARRA SUPERIOR */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm shrink-0">
          
          <div className="flex items-center gap-3">
            <span className="text-xs font-extrabold text-icbf-blue tracking-wider uppercase">
              {currentUser.role === 'area_misional' ? 'Portal de Evidencias ITA' : 'Panel de Auditoría DRC'}
            </span>
            
            {/* Status indicator */}
            <span className="flex items-center gap-1.5 text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              <span>Sincronizado</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            
            {/* SEARCH GLOBAL MOCK */}
            <div className="relative hidden sm:block">
              <input 
                type="text" 
                placeholder="Buscar reporte..."
                className="bg-slate-50 border border-slate-200 rounded-full pl-4 pr-10 py-1.5 text-xs text-slate-700 w-52 focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue"
              />
              <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">🔍</span>
            </div>

            {/* Notifications Dropdown Wrapper */}
            <div className="relative">
              <button 
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                className="text-slate-400 hover:text-slate-600 relative p-1.5 rounded-full hover:bg-slate-100 transition-colors"
              >
                <Bell size={18} />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
                )}
              </button>
              
              {showNotificationsDropdown && (
                <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden text-left">
                  <div className="p-3.5 bg-slate-900 text-white flex justify-between items-center">
                    <span className="font-extrabold text-[10px] tracking-wider uppercase font-sans">Notificaciones ({notifications.length})</span>
                    {notifications.length > 0 && (
                      <div className="flex gap-2.5">
                        <button 
                          onClick={() => {
                            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                            triggerNotification('Notificaciones', 'Todas las notificaciones marcadas como leídas.', 'info');
                          }}
                          className="text-[9px] font-bold text-slate-300 hover:text-white uppercase tracking-wider transition-colors"
                        >
                          Leídas
                        </button>
                        <button 
                          onClick={() => {
                            setNotifications([]);
                            triggerNotification('Notificaciones', 'Historial de notificaciones borrado.', 'info');
                          }}
                          className="text-[9px] font-bold text-rose-300 hover:text-rose-200 uppercase tracking-wider transition-colors"
                        >
                          Limpiar
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 italic">
                        No hay notificaciones
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, read: true } : item));
                          }}
                          className={`p-3.5 hover:bg-slate-50 cursor-pointer transition-colors text-xs space-y-1 ${!n.read ? 'bg-slate-50/70 border-l-2 border-icbf-blue' : ''}`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className={`font-bold text-[11px] leading-tight ${
                              n.type === 'success' ? 'text-emerald-700' :
                              n.type === 'warning' ? 'text-amber-700' :
                              n.type === 'error' ? 'text-rose-700' : 'text-slate-800'
                            }`}>
                              {n.title}
                            </span>
                            <span className="text-[9px] text-slate-400 shrink-0 font-medium">
                              {new Date(n.timestamp).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-slate-600 leading-relaxed text-[10px]">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Help Info mock */}
            <button className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors">
              <HelpCircle size={18} />
            </button>

            {/* INTERACTIVE DEMO ROLE TOGGLE SWITCH */}
            {usingFirebase && fbUser ? (
              <div 
                className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-600 font-extrabold px-3 py-1.5 rounded-xl text-[10px]"
                title="El rol se define de manera segura en Firestore."
              >
                <Shield size={12} className="text-slate-400" />
                <span>Rol Real: {currentUser.role === 'area_misional' ? 'Funcionario' : 'Auditor DRC'}</span>
              </div>
            ) : (
              <button 
                onClick={handleRoleToggle}
                className="flex items-center gap-2 bg-icbf-green/10 hover:bg-icbf-green/20 border border-icbf-green/30 text-icbf-green-dark font-extrabold px-3 py-1.5 rounded-xl hover-lift transition-all text-[11px]"
                title="Cambiar rol de usuario para verificar ambos lados del flujo"
              >
                <Shield size={14} />
                <span>Simular: {currentUser.role === 'area_misional' ? 'Auditor' : 'Funcionario'}</span>
              </button>
            )}

          </div>

        </header>

        {/* CONTAINER VIEWPORTS */}
        <main className="flex-grow overflow-y-auto p-6 bg-icbf-neutral-bg">
          
          {/* TAB 1: Reporte de Evidencias (Funcionario) */}
          {currentUser.role === 'area_misional' && activeTab === 'reporte' && (
            <UserITAReport 
              userProfile={currentUser}
              appId={appId}
              usingFirebase={usingFirebase}
              evidences={evidences}
              onSubmitEvidence={handleSubmitEvidence}
              onDeleteEvidence={handleDeleteEvidence}
              triggerNotification={triggerNotification}
            />
          )}

          {/* TAB 2: Retroalimentación y Corrección (Funcionario) */}
          {currentUser.role === 'area_misional' && activeTab === 'retroalimentacion' && (
            <PanelRetroalimentacion 
              userProfile={currentUser}
              appId={appId}
              evidences={evidences}
              onCorrectEvidence={handleCorrectEvidence}
              triggerNotification={triggerNotification}
            />
          )}

          {/* TAB 3: Dashboard de Auditoría y Control (Auditor DRC) */}
          {currentUser.role === 'drc_auditor' && activeTab === 'revision' && (
            <DashboardAuditoria 
              userProfile={currentUser}
              evidences={evidences}
              onAuditEvidence={handleAuditEvidence}
              triggerNotification={triggerNotification}
            />
          )}

          {/* TAB 4: Configuración de Listas y Parámetros (Auditor DRC) */}
          {currentUser.role === 'drc_auditor' && activeTab === 'configuracion' && (
            <AdminITAParametrization 
              userProfile={currentUser}
              appId={appId}
              usingFirebase={usingFirebase}
              triggerNotification={triggerNotification}
            />
          )}


        </main>

        {/* FOOTER */}
        <footer className="h-10 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] text-slate-400 shrink-0">
          <div>© 2026 ICBF-COLOMBIA • SISTEMA DE AUDITORÍA TRANSPARENTE V2.4.1</div>
          <div className="flex gap-4">
            <button className="hover:text-slate-600">Políticas de Privacidad</button>
            <button className="hover:text-slate-600">Términos de Uso</button>
            <button className="hover:text-slate-600">Mesa de Ayuda</button>
          </div>
        </footer>

      </div>

      {/* Toast Notification Container */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3.5 max-w-sm w-full pointer-events-none">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-start gap-3 transition-all duration-300 transform translate-x-0 ${
              t.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
              t.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900' :
              t.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-900' :
              'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            <span className="text-base shrink-0">
              {t.type === 'success' ? '✅' :
               t.type === 'warning' ? '⚠️' :
               t.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <div className="space-y-0.5 text-left">
              <h4 className="font-extrabold text-[11px] uppercase tracking-wider leading-none font-sans">{t.title}</h4>
              <p className="text-xs opacity-90 leading-relaxed mt-1 font-sans">{t.message}</p>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}

export default App;
