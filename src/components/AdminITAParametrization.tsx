import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Calendar, 
  User, 
  BookOpen, 
  Filter, 
  Search, 
  Check, 
  X, 
  AlertTriangle, 
  CheckCircle, 
  Loader2, 
  Building2,
  FileText,
  Tag
} from 'lucide-react';
import { UserProfile, ItaPeriod, ItaNumeral } from '../types';
import { 
  getItaPeriods, 
  createItaPeriod, 
  getItaNumerals, 
  createItaNumeral, 
  updateItaNumeral, 
  deleteItaNumeral, 
  duplicateItaMatrix,
  getMisionalUsers,
  getPeriodsCollectionRef,
  getNumeralsCollectionRef
} from '../firebase/db';
import { onSnapshot } from 'firebase/firestore';

interface AdminITAParametrizationProps {
  userProfile: UserProfile;
  appId: string;
  usingFirebase: boolean;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
}

const MONTHS_LIST = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const LEVEL_1_CATEGORIES = [
  '1. Información de la Entidad',
  '2. Normativa',
  '3. Presupuesto',
  '4. Contratación / SECOP',
  '5. Trámites y Servicios',
  '6. Participación Ciudadana',
  '7. Datos Abiertos',
  '8. Control Institucional'
];

const DEFAULT_MOCK_PERIODS: ItaPeriod[] = [
  { id: 'VIGENCIA_2026', year: 2026, title: 'Matriz ITA 2026 - Res. 1519 de 2020', isCurrent: true, createdDate: '2026-01-01T00:00:00Z' },
  { id: 'VIGENCIA_2025', year: 2025, title: 'Matriz ITA 2025 - Res. 1519 de 2020', isCurrent: false, createdDate: '2025-01-01T00:00:00Z' }
];

const DEFAULT_MOCK_FUNCTIONARIES: Partial<UserProfile>[] = [
  { uid: 'user-carlos-gomez', name: 'Carlos Gómez', email: 'carlos.gomez@icbf.gov.co', department: 'Dirección Financiera' },
  { uid: 'user-luis-fernando', name: 'Luis Fernando', email: 'luis.fernando@icbf.gov.co', department: 'Dirección de Planeación' },
  { uid: 'user-maria-rodriguez', name: 'María Rodríguez', email: 'maria.rodriguez@icbf.gov.co', department: 'Secretaría General' },
  { uid: 'user-ana-martinez', name: 'Ana Martínez', email: 'ana.martinez@icbf.gov.co', department: 'Dirección de Nutrición' }
];

const INITIAL_MOCK_NUMERALS: ItaNumeral[] = [
  {
    id: 'num-1',
    periodId: 'VIGENCIA_2026',
    year: 2026,
    categoryLevel1: '1. Información de la Entidad',
    code: '1.1',
    title: 'Misión, Visión, Funciones y Deberes',
    description: 'Publicar la información institucional relativa a la misión, visión, funciones generales, marco normativo de creación y deberes de la entidad.',
    legalBasis: 'Ley 1712 de 2014 Art. 9 Lit. A',
    scheduleMonths: ['Enero', 'Marzo', 'Junio', 'Septiembre'],
    assignedUserId: 'user-carlos-gomez',
    assignedUserName: 'Carlos Gómez',
    assignedDepartment: 'Dirección Financiera',
    validationKeywords: ['No se encontraron resultados', '404', 'Página no encontrada'],
    isActive: true
  },
  {
    id: 'num-2',
    periodId: 'VIGENCIA_2026',
    year: 2026,
    categoryLevel1: '1. Información de la Entidad',
    code: '1.2',
    title: 'Organigrama e Integrantes',
    description: 'Publicar la estructura orgánica completa de la entidad incluyendo dependencias y perfiles del talento humano.',
    legalBasis: 'Ley 1712 de 2014 Art. 9 Lit. B',
    scheduleMonths: ['Enero', 'Julio'],
    assignedUserId: 'user-luis-fernando',
    assignedUserName: 'Luis Fernando',
    assignedDepartment: 'Dirección de Planeación',
    validationKeywords: ['Error en la consulta', 'Acceso denegado'],
    isActive: true
  },
  {
    id: 'num-3',
    periodId: 'VIGENCIA_2026',
    year: 2026,
    categoryLevel1: '3. Presupuesto',
    code: '3.1',
    title: 'Presupuesto General Asignado y Ejecutado',
    description: 'Reportar los estados presupuestales aprobados y el avance trimestral de la ejecución de gastos.',
    legalBasis: 'Ley 1712 de 2014 Art. 9 Lit. E',
    scheduleMonths: ['Enero', 'Abril', 'Julio', 'Octubre'],
    assignedUserId: 'user-carlos-gomez',
    assignedUserName: 'Carlos Gómez',
    assignedDepartment: 'Dirección Financiera',
    validationKeywords: ['No se encontraron resultados', '404'],
    isActive: true
  }
];

export const AdminITAParametrization: React.FC<AdminITAParametrizationProps> = ({
  userProfile,
  appId,
  usingFirebase,
  triggerNotification
}) => {
  // Periods & Numerals State
  const [periods, setPeriods] = useState<ItaPeriod[]>(DEFAULT_MOCK_PERIODS);
  const [activePeriodId, setActivePeriodId] = useState<string>('VIGENCIA_2026');
  const [numerals, setNumerals] = useState<ItaNumeral[]>(INITIAL_MOCK_NUMERALS);
  const [functionaries, setFunctionaries] = useState<Partial<UserProfile>[]>(DEFAULT_MOCK_FUNCTIONARIES);

  // Filters State
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterMonth, setFilterMonth] = useState<string>('');
  const [filterFunctionary, setFilterFunctionary] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals visibility
  const [showNewPeriodModal, setShowNewPeriodModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showNumeralModal, setShowNumeralModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // Modal Form States - New Period
  const [newPeriodYear, setNewPeriodYear] = useState<number>(new Date().getFullYear() + 1);
  const [newPeriodTitle, setNewPeriodTitle] = useState<string>(`Matriz ITA ${new Date().getFullYear() + 1} - Res. 1519 de 2020`);

  // Modal Form States - Duplicate Matrix
  const [sourcePeriodId, setSourcePeriodId] = useState<string>('VIGENCIA_2026');
  const [targetYear, setTargetYear] = useState<number>(2027);
  const [targetTitle, setTargetTitle] = useState<string>('Matriz ITA 2027 - Res. 1519 de 2020');
  const [isDuplicating, setIsDuplicating] = useState(false);

  // Modal Form States - Create/Edit Numeral
  const [editingNumeralId, setEditingNumeralId] = useState<string | null>(null);
  const [numeralCategory, setNumeralCategory] = useState<string>(LEVEL_1_CATEGORIES[0]);
  const [numeralCode, setNumeralCode] = useState<string>('');
  const [numeralTitle, setNumeralTitle] = useState<string>('');
  const [numeralDescription, setNumeralDescription] = useState<string>('');
  const [numeralLegalBasis, setNumeralLegalBasis] = useState<string>('');
  const [numeralScheduleMonths, setNumeralScheduleMonths] = useState<string[]>(['Enero']);
  const [numeralAssignedUserId, setNumeralAssignedUserId] = useState<string>('');
  const [numeralAssignedUserName, setNumeralAssignedUserName] = useState<string>('');
  const [numeralAssignedDepartment, setNumeralAssignedDepartment] = useState<string>('');
  const [numeralKeywordsInput, setNumeralKeywordsInput] = useState<string>('No se encontraron resultados, 404');
  const [isSubmittingNumeral, setIsSubmittingNumeral] = useState(false);

  // Delete Confirm target
  const [targetDeleteId, setTargetDeleteId] = useState<string | null>(null);

  // Load Periods & Numerals real-time
  useEffect(() => {
    if (!usingFirebase) return;

    // Real-time listener for ita_periods
    const unsubPeriods = onSnapshot(getPeriodsCollectionRef(appId), (snapshot) => {
      const pList: ItaPeriod[] = [];
      snapshot.forEach(docSnap => {
        pList.push({ id: docSnap.id, ...docSnap.data() } as ItaPeriod);
      });
      pList.sort((a, b) => b.year - a.year);
      if (pList.length > 0) {
        setPeriods(pList);
        if (!pList.some(p => p.id === activePeriodId)) {
          setActivePeriodId(pList[0].id);
        }
      }
    });

    // Real-time listener for ita_numerals
    const unsubNumerals = onSnapshot(getNumeralsCollectionRef(appId), (snapshot) => {
      const nList: ItaNumeral[] = [];
      snapshot.forEach(docSnap => {
        nList.push({ id: docSnap.id, ...docSnap.data() } as ItaNumeral);
      });
      nList.sort((a, b) => (a.code || '').localeCompare(b.code || '', undefined, { numeric: true }));
      setNumerals(nList);
    });

    // Fetch functionaries
    getMisionalUsers().then(users => {
      if (users && users.length > 0) {
        setFunctionaries(users);
      }
    }).catch(err => console.error("Error loading functionaries:", err));

    return () => {
      unsubPeriods();
      unsubNumerals();
    };
  }, [usingFirebase, appId]);

  // Active Period metadata
  const currentPeriod = periods.find(p => p.id === activePeriodId) || periods[0];
  const activeYear = currentPeriod ? currentPeriod.year : 2026;

  // Filtered numerals for the active period
  const periodNumerals = numerals.filter(n => n.periodId === activePeriodId || n.year === activeYear);

  const filteredNumerals = periodNumerals.filter(n => {
    if (filterCategory && n.categoryLevel1 !== filterCategory) return false;
    if (filterMonth && (!n.scheduleMonths || !n.scheduleMonths.includes(filterMonth))) return false;
    if (filterFunctionary && n.assignedUserId !== filterFunctionary) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchCode = n.code.toLowerCase().includes(q);
      const matchTitle = n.title.toLowerCase().includes(q);
      const matchLegal = n.legalBasis.toLowerCase().includes(q);
      const matchUser = (n.assignedUserName || '').toLowerCase().includes(q);
      if (!matchCode && !matchTitle && !matchLegal && !matchUser) return false;
    }
    return true;
  });

  // Handlers - Create Period
  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    const periodId = `VIGENCIA_${newPeriodYear}`;
    
    if (periods.some(p => p.year === newPeriodYear)) {
      alert(`La vigencia ${newPeriodYear} ya existe.`);
      return;
    }

    try {
      if (usingFirebase) {
        await createItaPeriod(appId, newPeriodYear, newPeriodTitle, false, userProfile);
      } else {
        const newPeriod: ItaPeriod = {
          id: periodId,
          year: newPeriodYear,
          title: newPeriodTitle,
          isCurrent: false,
          createdDate: new Date().toISOString()
        };
        setPeriods(prev => [newPeriod, ...prev]);
      }
      setActivePeriodId(periodId);
      setShowNewPeriodModal(false);
      if (triggerNotification) {
        triggerNotification('Nueva Vigencia Creada', `Se habilitó la vigencia ${newPeriodYear} en la Matriz.`, 'success');
      }
    } catch (err: any) {
      alert(err.message || 'Error al crear la vigencia');
    }
  };

  // Handlers - Duplicate Matrix
  const handleDuplicateMatrix = async () => {
    const targetPeriodId = `VIGENCIA_${targetYear}`;
    setIsDuplicating(true);
    try {
      if (usingFirebase) {
        // Ensure period exists or create it
        if (!periods.some(p => p.year === targetYear)) {
          await createItaPeriod(appId, targetYear, targetTitle, false, userProfile);
        }
        const count = await duplicateItaMatrix(appId, sourcePeriodId, targetPeriodId, targetYear, userProfile);
        if (triggerNotification) {
          triggerNotification('Matriz Duplicada', `Se clonaron ${count} numerales a la vigencia ${targetYear}.`, 'success');
        }
      } else {
        // Local simulation
        const sourceItems = numerals.filter(n => n.periodId === sourcePeriodId || n.year === (periods.find(p => p.id === sourcePeriodId)?.year || 2026));
        const newPeriod: ItaPeriod = {
          id: targetPeriodId,
          year: targetYear,
          title: targetTitle,
          isCurrent: false,
          createdDate: new Date().toISOString()
        };
        const clonedItems: ItaNumeral[] = sourceItems.map((item, idx) => ({
          ...item,
          id: `num-clone-${Date.now()}-${idx}`,
          periodId: targetPeriodId,
          year: targetYear
        }));
        setPeriods(prev => [newPeriod, ...prev.filter(p => p.id !== targetPeriodId)]);
        setNumerals(prev => [...clonedItems, ...prev]);
        if (triggerNotification) {
          triggerNotification('Matriz Duplicada (Local)', `Se duplicaron ${clonedItems.length} numerales para la vigencia ${targetYear}.`, 'success');
        }
      }
      setActivePeriodId(targetPeriodId);
      setShowDuplicateModal(false);
    } catch (err: any) {
      alert(err.message || 'Error al duplicar la matriz');
    } finally {
      setIsDuplicating(false);
    }
  };

  // Handlers - Open Create/Edit Numeral Modal
  const openCreateNumeralModal = () => {
    setEditingNumeralId(null);
    setNumeralCategory(LEVEL_1_CATEGORIES[0]);
    setNumeralCode('');
    setNumeralTitle('');
    setNumeralDescription('');
    setNumeralLegalBasis('');
    setNumeralScheduleMonths(['Enero', 'Marzo', 'Junio', 'Septiembre']);
    
    // Default assigned user to first functionary if available
    if (functionaries.length > 0) {
      const f = functionaries[0];
      setNumeralAssignedUserId(f.uid || '');
      setNumeralAssignedUserName(f.name || '');
      setNumeralAssignedDepartment(f.department || 'Dirección General');
    } else {
      setNumeralAssignedUserId('');
      setNumeralAssignedUserName('');
      setNumeralAssignedDepartment('');
    }
    
    setNumeralKeywordsInput('No se encontraron resultados, 404, Página no encontrada');
    setShowNumeralModal(true);
  };

  const openEditNumeralModal = (numeral: ItaNumeral) => {
    setEditingNumeralId(numeral.id);
    setNumeralCategory(numeral.categoryLevel1 || LEVEL_1_CATEGORIES[0]);
    setNumeralCode(numeral.code);
    setNumeralTitle(numeral.title);
    setNumeralDescription(numeral.description);
    setNumeralLegalBasis(numeral.legalBasis);
    setNumeralScheduleMonths(numeral.scheduleMonths || []);
    setNumeralAssignedUserId(numeral.assignedUserId || '');
    setNumeralAssignedUserName(numeral.assignedUserName || '');
    setNumeralAssignedDepartment(numeral.assignedDepartment || '');
    setNumeralKeywordsInput((numeral.validationKeywords || []).join(', '));
    setShowNumeralModal(true);
  };

  // Handlers - Toggle Month selection
  const toggleMonth = (month: string) => {
    setNumeralScheduleMonths(prev => 
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    );
  };

  // Handlers - Select Functionary
  const handleSelectFunctionary = (uid: string) => {
    const target = functionaries.find(f => f.uid === uid);
    if (target) {
      setNumeralAssignedUserId(target.uid || '');
      setNumeralAssignedUserName(target.name || '');
      setNumeralAssignedDepartment(target.department || 'Área Misional');
    } else {
      setNumeralAssignedUserId('');
      setNumeralAssignedUserName('');
      setNumeralAssignedDepartment('');
    }
  };

  // Handlers - Save Numeral
  const handleSaveNumeral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numeralCode.trim() || !numeralTitle.trim()) {
      alert('El código y el título del numeral son obligatorios.');
      return;
    }

    const keywordsArray = numeralKeywordsInput
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const numeralData = {
      periodId: activePeriodId,
      year: activeYear,
      categoryLevel1: numeralCategory,
      code: numeralCode.trim(),
      title: numeralTitle.trim(),
      description: numeralDescription.trim(),
      legalBasis: numeralLegalBasis.trim(),
      scheduleMonths: numeralScheduleMonths,
      assignedUserId: numeralAssignedUserId,
      assignedUserName: numeralAssignedUserName,
      assignedDepartment: numeralAssignedDepartment,
      validationKeywords: keywordsArray,
      isActive: true
    };

    setIsSubmittingNumeral(true);
    try {
      if (editingNumeralId) {
        // Update existing
        if (usingFirebase) {
          await updateItaNumeral(appId, editingNumeralId, numeralData, userProfile);
        } else {
          setNumerals(prev => prev.map(n => n.id === editingNumeralId ? { ...n, ...numeralData } : n));
        }
        if (triggerNotification) {
          triggerNotification('Numeral Actualizado', `Numeral ${numeralCode} actualizado exitosamente.`, 'success');
        }
      } else {
        // Create new
        if (usingFirebase) {
          await createItaNumeral(appId, numeralData, userProfile);
        } else {
          const newDoc: ItaNumeral = {
            id: `num-${Date.now()}`,
            ...numeralData
          };
          setNumerals(prev => [newDoc, ...prev]);
        }
        if (triggerNotification) {
          triggerNotification('Numeral Creado', `Numeral ${numeralCode} registrado en la vigencia ${activeYear}.`, 'success');
        }
      }
      setShowNumeralModal(false);
    } catch (err: any) {
      alert(err.message || 'Error al guardar el numeral');
    } finally {
      setIsSubmittingNumeral(false);
    }
  };

  // Handlers - Delete Numeral
  const handleDeleteNumeral = async () => {
    if (!targetDeleteId) return;
    try {
      if (usingFirebase) {
        await deleteItaNumeral(appId, targetDeleteId, userProfile);
      } else {
        setNumerals(prev => prev.filter(n => n.id !== targetDeleteId));
      }
      setShowDeleteConfirmModal(false);
      setTargetDeleteId(null);
      if (triggerNotification) {
        triggerNotification('Numeral Eliminado', 'El numeral fue eliminado de la parametrización.', 'info');
      }
    } catch (err: any) {
      alert(err.message || 'Error al eliminar el numeral');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-left font-sans">
      
      {/* HEADER PANEL WITH ICBF OFFICIAL PALETTE */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white rounded-2xl p-6 shadow-sm border border-slate-100 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-icbf-green animate-pulse"></span>
            <span className="text-xs font-bold text-icbf-green uppercase tracking-wider">Rol: Auditor DRC (Dirección Relación con el Ciudadano)</span>
          </div>
          <h1 className="text-2xl font-black text-icbf-blue mt-1">Configuración de Listas y Parámetros ITA</h1>
          <p className="text-slate-500 text-xs mt-1">
            Parametrización oficial de vigencias, categorías, normatividad, meses programados y funcionarios responsables para la Matriz ITA del ICBF.
          </p>
        </div>

        {/* YEAR SELECTOR & ACTION BUTTONS */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Period Dropdown Selector */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Calendar size={16} className="text-icbf-blue mr-2 shrink-0" />
            <select
              value={activePeriodId}
              onChange={(e) => setActivePeriodId(e.target.value)}
              className="bg-transparent text-slate-800 text-xs font-bold focus:outline-none cursor-pointer"
            >
              {periods.map(p => (
                <option key={p.id} value={p.id}>
                  Vigencia {p.year} {p.isCurrent ? '(Vigente)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Button: Nueva Vigencia */}
          <button
            onClick={() => setShowNewPeriodModal(true)}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl transition-all text-xs border border-slate-200 hover-lift"
          >
            <Plus size={15} className="text-icbf-blue" />
            <span>Nueva Vigencia</span>
          </button>

          {/* Button: Duplicar Matriz */}
          <button
            onClick={() => {
              setSourcePeriodId(activePeriodId);
              setTargetYear(activeYear + 1);
              setTargetTitle(`Matriz ITA ${activeYear + 1} - Res. 1519 de 2020`);
              setShowDuplicateModal(true);
            }}
            className="flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-4 py-2.5 rounded-xl transition-all text-xs hover-lift"
          >
            <Copy size={15} className="text-emerald-600" />
            <span>Duplicar Matriz</span>
          </button>

        </div>
      </div>

      {/* ACTIVE PERIOD SUMMARY BAR */}
      <div className="bg-gradient-to-r from-icbf-blue to-icbf-blue-light text-white p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase font-bold text-icbf-green tracking-widest">Vigencia Seleccionada</span>
          <h2 className="text-lg font-bold">{currentPeriod ? currentPeriod.title : `Matriz ITA ${activeYear}`}</h2>
          <p className="text-xs text-white/80 mt-0.5">
            Total de Numerales Parametrizados para {activeYear}: <strong>{periodNumerals.length} Actividades</strong>
          </p>
        </div>

        <button
          onClick={openCreateNumeralModal}
          className="flex items-center justify-center gap-2 bg-icbf-green hover:bg-icbf-green-dark text-slate-900 font-black px-5 py-3 rounded-xl transition-all text-xs shadow-lg hover-lift shrink-0"
        >
          <Plus size={16} />
          <span>AGREGAR NUEVO NUMERAL</span>
        </button>
      </div>

      {/* FILTER BAR & SEARCH */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* Search text */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por código, título, ley..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
          />
        </div>

        {/* Filter by Category */}
        <div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
          >
            <option value="">Todas las Categorías (Nivel I)</option>
            {LEVEL_1_CATEGORIES.map((cat, i) => (
              <option key={i} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Filter by Month */}
        <div>
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
          >
            <option value="">Todos los Meses Programados</option>
            {MONTHS_LIST.map((m, i) => (
              <option key={i} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Filter by Functionary */}
        <div>
          <select
            value={filterFunctionary}
            onChange={(e) => setFilterFunctionary(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
          >
            <option value="">Todos los Funcionarios Asignados</option>
            {functionaries.map((f) => (
              <option key={f.uid} value={f.uid}>{f.name} ({f.department || 'Misional'})</option>
            ))}
          </select>
        </div>

      </div>

      {/* NUMERALS PARAMETRIZATION TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Listado de Actividades / Numerales ({filteredNumerals.length})
          </span>
          {(filterCategory || filterMonth || filterFunctionary || searchQuery) && (
            <button
              onClick={() => {
                setFilterCategory('');
                setFilterMonth('');
                setFilterFunctionary('');
                setSearchQuery('');
              }}
              className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1"
            >
              <X size={13} />
              <span>Limpiar Filtros</span>
            </button>
          )}
        </div>

        {filteredNumerals.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-3">
            <BookOpen size={40} className="mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">No se encontraron numerales parametrizados para este criterio.</p>
            <p className="text-xs text-slate-400">Prueba cambiando el año de vigencia o agregando un nuevo numeral.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100/70 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Nivel I (Categoría)</th>
                  <th className="py-3 px-4">Código (II)</th>
                  <th className="py-3 px-4">Actividad / Numeral</th>
                  <th className="py-3 px-4">Normatividad</th>
                  <th className="py-3 px-4">Meses Programados</th>
                  <th className="py-3 px-4">Funcionario Asignado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredNumerals.map((num) => (
                  <tr key={num.id} className="hover:bg-slate-50/60 transition-colors">
                    
                    {/* Category Level 1 */}
                    <td className="py-3.5 px-4 font-medium text-slate-600 max-w-[180px] truncate">
                      {num.categoryLevel1}
                    </td>

                    {/* Code Level 2 */}
                    <td className="py-3.5 px-4 font-mono font-bold text-icbf-blue">
                      <span className="bg-blue-50 text-icbf-blue px-2 py-1 rounded border border-blue-100">
                        {num.code}
                      </span>
                    </td>

                    {/* Title & Description */}
                    <td className="py-3.5 px-4 max-w-[260px]">
                      <p className="font-bold text-slate-800 leading-snug">{num.title}</p>
                      <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">{num.description}</p>
                    </td>

                    {/* Legal Basis */}
                    <td className="py-3.5 px-4 max-w-[180px]">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        <FileText size={12} className="text-slate-400" />
                        <span className="truncate">{num.legalBasis}</span>
                      </span>
                    </td>

                    {/* Scheduled Months */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[160px]">
                        {num.scheduleMonths && num.scheduleMonths.length > 0 ? (
                          num.scheduleMonths.map((m, idx) => (
                            <span key={idx} className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9px] font-bold px-1.5 py-0.5 rounded">
                              {m}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">No programado</span>
                        )}
                      </div>
                    </td>

                    {/* Assigned Functionary */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-icbf-blue/10 text-icbf-blue flex items-center justify-center font-bold text-xs shrink-0">
                          <User size={14} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-xs leading-none">{num.assignedUserName || 'Sin Asignar'}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{num.assignedDepartment || 'Área sin definir'}</p>
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditNumeralModal(num)}
                          className="p-2 text-slate-400 hover:text-icbf-blue hover:bg-slate-100 rounded-lg transition-colors"
                          title="Editar numeral"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => {
                            setTargetDeleteId(num.id);
                            setShowDeleteConfirmModal(true);
                          }}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Eliminar numeral"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: NUEVA VIGENCIA */}
      {showNewPeriodModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-icbf-blue flex items-center gap-2">
                <Calendar size={18} />
                <span>Crear Nueva Vigencia (Año)</span>
              </h3>
              <button onClick={() => setShowNewPeriodModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreatePeriod} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Año de Seguimiento</label>
                <input
                  type="number"
                  value={newPeriodYear}
                  onChange={(e) => {
                    const yr = parseInt(e.target.value);
                    setNewPeriodYear(yr);
                    setNewPeriodTitle(`Matriz ITA ${yr} - Res. 1519 de 2020`);
                  }}
                  min={2020}
                  max={2035}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Título de la Matriz</label>
                <input
                  type="text"
                  value={newPeriodTitle}
                  onChange={(e) => setNewPeriodTitle(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewPeriodModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-icbf-blue text-white font-bold text-xs hover:bg-icbf-blue-light shadow"
                >
                  Crear Vigencia
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL 2: DUPLICAR MATRIZ */}
      {showDuplicateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-icbf-blue flex items-center gap-2">
                <Copy size={18} className="text-emerald-600" />
                <span>Duplicar Matriz de Numerales</span>
              </h3>
              <button onClick={() => setShowDuplicateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                <span>Duplicación Automática de Numerales</span>
              </p>
              <p className="text-amber-800/90 leading-relaxed">
                Esta acción copiará todos los numerales, normatividad, meses de programación y asignación de funcionarios de la vigencia origen a la nueva vigencia destino.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Vigencia Origen (Copiar desde)</label>
                <select
                  value={sourcePeriodId}
                  onChange={(e) => setSourcePeriodId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                >
                  {periods.map(p => (
                    <option key={p.id} value={p.id}>
                      Vigencia {p.year} ({numerals.filter(n => n.periodId === p.id || n.year === p.year).length} numerales)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Año Vigencia Destino (Nueva)</label>
                <input
                  type="number"
                  value={targetYear}
                  onChange={(e) => {
                    const yr = parseInt(e.target.value);
                    setTargetYear(yr);
                    setTargetTitle(`Matriz ITA ${yr} - Res. 1519 de 2020`);
                  }}
                  min={2020}
                  max={2035}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Título de Vigencia Destino</label>
                <input
                  type="text"
                  value={targetTitle}
                  onChange={(e) => setTargetTitle(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowDuplicateModal(false)}
                disabled={isDuplicating}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDuplicateMatrix}
                disabled={isDuplicating}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 shadow flex items-center gap-2"
              >
                {isDuplicating ? <Loader2 size={15} className="animate-spin" /> : <Copy size={15} />}
                <span>{isDuplicating ? 'Duplicando...' : 'Confirmar y Duplicar Matriz'}</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 3: CREAR / EDITAR NUMERAL */}
      {showNumeralModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-8 animate-scaleUp">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-base text-icbf-blue flex items-center gap-2">
                <BookOpen size={18} />
                <span>{editingNumeralId ? 'Editar Numeral Parametrizado' : 'Crear Nuevo Numeral ITA'}</span>
              </h3>
              <button onClick={() => setShowNumeralModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveNumeral} className="space-y-4 text-left">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Level 1 Category */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Categoría (Menú Nivel I)</label>
                  <select
                    value={numeralCategory}
                    onChange={(e) => setNumeralCategory(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                  >
                    {LEVEL_1_CATEGORIES.map((cat, i) => (
                      <option key={i} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Code Level 2 */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Código (Menú Nivel II)</label>
                  <input
                    type="text"
                    value={numeralCode}
                    onChange={(e) => setNumeralCode(e.target.value)}
                    placeholder="Ej: 1.1"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                  />
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Título de la Actividad / Numeral</label>
                <input
                  type="text"
                  value={numeralTitle}
                  onChange={(e) => setNumeralTitle(e.target.value)}
                  placeholder="Ej: Misión, Visión, Funciones y Deberes"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>

              {/* Description & Legal Basis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Explicación / Descripción Detallada</label>
                  <textarea
                    value={numeralDescription}
                    onChange={(e) => setNumeralDescription(e.target.value)}
                    rows={3}
                    placeholder="Describe los requisitos exactos que debe contener la evidencia..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Normatividad Relacionada (Marco Legal)</label>
                  <textarea
                    value={numeralLegalBasis}
                    onChange={(e) => setNumeralLegalBasis(e.target.value)}
                    rows={3}
                    placeholder="Ej: Ley 1712 de 2014 Art. 9 Lit. A, Res. 1519..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                  />
                </div>
              </div>

              {/* Months Selection Checkboxes */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-2">
                  Meses Programados para Cumplimiento / Reporte ({numeralScheduleMonths.length})
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  {MONTHS_LIST.map((m) => {
                    const isChecked = numeralScheduleMonths.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleMonth(m)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all border flex items-center justify-between ${
                          isChecked 
                            ? 'bg-icbf-blue text-white border-icbf-blue shadow-sm' 
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span>{m.substring(0, 3)}</span>
                        {isChecked && <Check size={12} className="text-icbf-green" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assigned Functionary Dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Funcionario Responsable (Asignación Nominal)</label>
                <select
                  value={numeralAssignedUserId}
                  onChange={(e) => handleSelectFunctionary(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                >
                  <option value="">-- Seleccionar Funcionario --</option>
                  {functionaries.map((f) => (
                    <option key={f.uid} value={f.uid}>
                      {f.name} ({f.department || 'Área Misional'}) - {f.email}
                    </option>
                  ))}
                </select>
              </div>

              {/* Validation Prohibited Keywords */}
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Palabras Clave Prohibidas (Bot Python Validation)</label>
                <input
                  type="text"
                  value={numeralKeywordsInput}
                  onChange={(e) => setNumeralKeywordsInput(e.target.value)}
                  placeholder="Separadas por comas. Ej: No se encontraron resultados, 404, Error"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
                <p className="text-[10px] text-slate-400 mt-1">El microservicio en Python rechazará URLs cuyo contenido contenga estas expresiones.</p>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNumeralModal(false)}
                  disabled={isSubmittingNumeral}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingNumeral}
                  className="px-6 py-2.5 rounded-xl bg-icbf-blue text-white font-bold text-xs hover:bg-icbf-blue-light shadow flex items-center gap-2"
                >
                  {isSubmittingNumeral ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle size={15} />}
                  <span>{editingNumeralId ? 'Guardar Cambios' : 'Crear Numeral'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 4: ELIMINAR CONFIRMACION */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-scaleUp text-center">
            
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <h3 className="font-extrabold text-base text-slate-800">¿Eliminar Numeral Parametrizado?</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Esta acción eliminará el numeral de la matriz de la vigencia activa. Esta operación no se puede deshacer.
            </p>

            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setShowDeleteConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteNumeral}
                className="px-5 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 shadow"
              >
                Sí, Eliminar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
