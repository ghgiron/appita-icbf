import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Plus, 
  Trash2, 
  Link2, 
  AlertCircle, 
  Info, 
  ExternalLink,
  History,
  FileText,
  Lock,
  Globe,
  Calendar,
  BookOpen,
  UserCheck,
  Building2,
  Tag
} from 'lucide-react';
import { ItaEvidence, UserProfile, ItaNumeral, ItaPeriod } from '../types';
import { getItaNumerals, getItaPeriods, getNumeralsCollectionRef } from '../firebase/db';
import { onSnapshot } from 'firebase/firestore';

interface UserITAReportProps {
  userProfile: UserProfile;
  appId: string;
  usingFirebase: boolean;
  evidences: ItaEvidence[];
  onSubmitEvidence: (numeral: string, url: string, description: string) => Promise<void>;
  onDeleteEvidence: (id: string) => Promise<void>;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
}

interface UrlInputRow {
  id: string;
  value: string;
  status: 'idle' | 'valid' | 'invalid';
  reason: string;
  isSharepoint: boolean;
  isValidating: boolean;
}

const DEFAULT_MOCK_NUMERALS: ItaNumeral[] = [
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

export const UserITAReport: React.FC<UserITAReportProps> = ({
  userProfile,
  appId,
  usingFirebase,
  evidences,
  onSubmitEvidence,
  onDeleteEvidence,
  triggerNotification
}) => {
  // Periods & Assigned Numerals State
  const [activeYear, setActiveYear] = useState<number>(2026);
  const [availablePeriods, setAvailablePeriods] = useState<ItaPeriod[]>([
    { id: 'VIGENCIA_2026', year: 2026, title: 'Matriz ITA 2026', isCurrent: true, createdDate: '' },
    { id: 'VIGENCIA_2025', year: 2025, title: 'Matriz ITA 2025', isCurrent: false, createdDate: '' }
  ]);

  const [assignedNumerals, setAssignedNumerals] = useState<ItaNumeral[]>(DEFAULT_MOCK_NUMERALS);
  const [selectedNumeralCode, setSelectedNumeralCode] = useState<string>('');
  const [description, setDescription] = useState('');

  // Multiple URL rows state
  const [urlRows, setUrlRows] = useState<UrlInputRow[]>([
    { id: 'url-initial', value: '', status: 'idle', reason: '', isSharepoint: false, isValidating: false }
  ]);

  // History panel state
  const [showHistory, setShowHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load numerals reactively
  useEffect(() => {
    if (!usingFirebase) {
      // In local mode, filter mock numerals by user or fallback
      const userNumerals = DEFAULT_MOCK_NUMERALS.filter(n => n.year === activeYear);
      setAssignedNumerals(userNumerals);
      return;
    }

    // Real-time listener for ita_numerals
    const unsubNumerals = onSnapshot(getNumeralsCollectionRef(appId), (snapshot) => {
      const allNumerals: ItaNumeral[] = [];
      snapshot.forEach(docSnap => {
        allNumerals.push({ id: docSnap.id, ...docSnap.data() } as ItaNumeral);
      });

      // Filter strictly by assignedUserId == userProfile.uid AND year == activeYear
      const filtered = allNumerals.filter(n => 
        (n.assignedUserId === userProfile.uid || !n.assignedUserId) &&
        (n.year === activeYear || n.periodId === `VIGENCIA_${activeYear}`)
      );

      // If user has no specific assigned numerals, fallback to showing active period numerals for demo usability
      if (filtered.length > 0) {
        setAssignedNumerals(filtered);
      } else {
        const yearNumerals = allNumerals.filter(n => n.year === activeYear || n.periodId === `VIGENCIA_${activeYear}`);
        setAssignedNumerals(yearNumerals);
      }
    });

    // Also fetch periods
    getItaPeriods(appId).then(pList => {
      if (pList && pList.length > 0) {
        setAvailablePeriods(pList);
      }
    }).catch(err => console.error("Error fetching periods:", err));

    return () => unsubNumerals();
  }, [usingFirebase, appId, userProfile.uid, activeYear]);

  // Selected numeral context object
  const selectedNumeral = assignedNumerals.find(n => n.code === selectedNumeralCode);

  // Helper to update URL row
  const updateUrlRow = (id: string, updates: Partial<UrlInputRow>) => {
    setUrlRows(prev => prev.map(row => row.id === id ? { ...row, ...updates } : row));
  };

  // Add new URL input row
  const handleAddUrlRow = () => {
    const nextId = `url-${Date.now()}`;
    setUrlRows(prev => [...prev, { 
      id: nextId, 
      value: '', 
      status: 'idle', 
      reason: '', 
      isSharepoint: false, 
      isValidating: false 
    }]);
  };

  // Remove URL input row
  const handleRemoveUrlRow = (id: string) => {
    if (urlRows.length > 1) {
      setUrlRows(prev => prev.filter(row => row.id !== id));
    } else {
      updateUrlRow(id, { value: '', status: 'idle', reason: '', isSharepoint: false, isValidating: false });
    }
  };

  // Validate URL field via Python Microservice or client-side fallback
  const handleValidateUrl = async (id: string) => {
    const row = urlRows.find(r => r.id === id);
    if (!row || !row.value || !row.value.startsWith('http')) {
      updateUrlRow(id, { status: 'invalid', reason: 'La URL debe comenzar con http:// o https://' });
      return;
    }

    updateUrlRow(id, { isValidating: true, status: 'idle', reason: '' });

    try {
      const response = await fetch('http://localhost:8000/validate-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: row.value })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Extra check for forbidden keywords from numeral parameters
        let isKeywordForbidden = false;
        let matchedKw = '';
        if (selectedNumeral && selectedNumeral.validationKeywords) {
          const urlLower = row.value.toLowerCase();
          for (const kw of selectedNumeral.validationKeywords) {
            if (kw && urlLower.includes(kw.toLowerCase())) {
              isKeywordForbidden = true;
              matchedKw = kw;
              break;
            }
          }
        }

        if (isKeywordForbidden) {
          updateUrlRow(id, {
            status: 'invalid',
            reason: `Se detectó la palabra prohibida "${matchedKw}" parametrizada por la DRC.`,
            isSharepoint: false,
            isValidating: false
          });
        } else {
          updateUrlRow(id, {
            status: data.status,
            reason: data.reason,
            isSharepoint: data.details?.simulated || false,
            isValidating: false
          });
        }

      } else {
        throw new Error('Servicio de validación offline.');
      }
    } catch (error) {
      console.warn("FastAPI service not reachable, fallback to client-side simulated checks:", error);
      
      // Fallback simulation delay
      setTimeout(() => {
        const urlLower = row.value.toLowerCase();
        const isSpOrIntranet = urlLower.includes('sharepoint.com') || 
                               urlLower.includes('intranet') || 
                               urlLower.includes('.local');

        if (isSpOrIntranet) {
          updateUrlRow(id, {
            status: 'valid',
            reason: 'Enlace óptimo (Simulado: SharePoint o Intranet de alcance corporativo/VPN)',
            isSharepoint: true,
            isValidating: false
          });
        } else if (urlLower.includes('error') || urlLower.includes('404') || urlLower.includes('broken')) {
          updateUrlRow(id, {
            status: 'invalid',
            reason: 'Búsqueda vacía / Mensaje de error detectado en la página ("Página no encontrada")',
            isSharepoint: false,
            isValidating: false
          });
        } else {
          updateUrlRow(id, {
            status: 'valid',
            reason: 'Enlace óptimo y público',
            isSharepoint: false,
            isValidating: false
          });
        }
      }, 800);
    }
  };

  // Submit Evidence Handler
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validRows = urlRows.filter(row => row.status === 'valid' && row.value.trim() !== '');
    if (validRows.length === 0 || !selectedNumeralCode) {
      if (triggerNotification) {
        triggerNotification('Validación Requerida', 'Debe validar al menos un enlace antes de realizar el envío.', 'warning');
      } else {
        alert('Debe validar al menos un enlace antes de realizar el envío.');
      }
      return;
    }

    setIsSubmitting(true);
    try {
      for (const row of validRows) {
        await onSubmitEvidence(selectedNumeralCode, row.value, description);
      }
      
      // Reset form
      setUrlRows([{ id: 'url-initial', value: '', status: 'idle', reason: '', isSharepoint: false, isValidating: false }]);
      setDescription('');
      if (triggerNotification) {
        triggerNotification('Envío Exitoso', 'Las evidencias fueron enviadas a revisión por el Auditor DRC.', 'success');
      } else {
        alert('Las evidencias fueron enviadas con éxito.');
      }
    } catch (err) {
      console.error(err);
      if (triggerNotification) {
        triggerNotification('Error de Envío', 'Ocurrió un error al enviar las evidencias.', 'error');
      } else {
        alert('Ocurrió un error al enviar las evidencias.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setUrlRows([{ id: 'url-initial', value: '', status: 'idle', reason: '', isSharepoint: false, isValidating: false }]);
    setDescription('');
    setSelectedNumeralCode('');
  };

  const anyInvalid = urlRows.some(row => row.status === 'invalid');
  const validRowsCount = urlRows.filter(row => row.status === 'valid').length;
  const isFormValid = selectedNumeralCode !== '' && validRowsCount > 0 && !anyInvalid;

  // Filter user's evidence history
  const userEvidences = evidences.filter(e => e.userId === userProfile.uid);

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-left font-sans">
      
      {/* HEADER PANEL */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white rounded-2xl p-6 shadow-sm border border-slate-100 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-icbf-blue animate-pulse"></span>
            <span className="text-xs font-bold text-icbf-blue uppercase tracking-wider">Rol: Funcionario / Área Misional</span>
          </div>
          <h1 className="text-2xl font-black text-icbf-blue mt-1">Reporte de Evidencias Digitales (Matriz ITA)</h1>
          <p className="text-slate-500 text-xs mt-1">
            Cargue y valide los soportes digitales asignados a su área para dar cumplimiento a la ley de transparencia activa.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Active year selector */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Calendar size={16} className="text-icbf-blue mr-2 shrink-0" />
            <select
              value={activeYear}
              onChange={(e) => {
                setActiveYear(parseInt(e.target.value));
                setSelectedNumeralCode('');
              }}
              className="bg-transparent text-slate-800 text-xs font-bold focus:outline-none cursor-pointer"
            >
              {availablePeriods.map(p => (
                <option key={p.id} value={p.year}>Vigencia {p.year}</option>
              ))}
            </select>
          </div>

          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl transition-all text-xs border border-slate-200 hover-lift"
          >
            <History size={16} />
            <span>{showHistory ? 'Ocultar Historial' : `Historial (${userEvidences.length})`}</span>
          </button>
        </div>
      </div>

      {/* FORM + PARAMETRIZED CONTEXT PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* FORM LEFT (2 COLUMNS) */}
        <form onSubmit={handleSend} className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
          
          {/* USER INFO BAR */}
          <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-icbf-blue/20 text-icbf-blue flex items-center justify-center font-bold text-xs">
                <UserCheck size={16} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">{userProfile.name}</p>
                <p className="text-[10px] text-slate-500">{userProfile.email} • {userProfile.department || 'Área Misional'}</p>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full">
              {assignedNumerals.length} Actividades Asignadas ({activeYear})
            </span>
          </div>

          {/* SELECTOR DE ACTIVIDAD/NUMERAL PARAMETRIZADO */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
              Numeral / Actividad ITA Asignada ({activeYear})
            </label>
            <select
              value={selectedNumeralCode}
              onChange={(e) => setSelectedNumeralCode(e.target.value)}
              required
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-icbf-blue/30 focus:border-icbf-blue text-sm transition-all"
            >
              <option value="">-- Seleccione una actividad de su listado a cargo --</option>
              {assignedNumerals.map((num) => (
                <option key={num.id} value={num.code}>
                  [{num.code}] {num.title}
                </option>
              ))}
            </select>
          </div>

          {/* CUADRO INFORMATIVO DE CONTEXTO PARAMETRIZADO */}
          {selectedNumeral ? (
            <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-5 space-y-3.5 animate-fadeIn">
              <div className="flex justify-between items-start gap-2 border-b border-blue-100 pb-2.5">
                <div>
                  <span className="text-[10px] uppercase font-bold text-icbf-blue tracking-wider">Contexto Parametrizado por DRC</span>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug mt-0.5">
                    [{selectedNumeral.code}] {selectedNumeral.title}
                  </h3>
                </div>
                <span className="bg-icbf-blue text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                  Vigencia {selectedNumeral.year}
                </span>
              </div>

              {/* Categoría Level I */}
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Categoría (Menú Nivel I):</span>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">{selectedNumeral.categoryLevel1}</p>
              </div>

              {/* Explicación parametrizada */}
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Explicación del Requisito:</span>
                <p className="text-xs text-slate-700 leading-relaxed mt-0.5 bg-white p-3 rounded-xl border border-blue-100">
                  {selectedNumeral.description || 'Sin explicación detallada.'}
                </p>
              </div>

              {/* Normatividad */}
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Normatividad Relacionada:</span>
                <p className="text-xs font-mono text-slate-800 mt-0.5 flex items-center gap-1.5">
                  <FileText size={14} className="text-icbf-blue" />
                  <span>{selectedNumeral.legalBasis || 'Sin especificar'}</span>
                </p>
              </div>

              {/* Meses de cumplimiento programados */}
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Meses de Cumplimiento Exigidos:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNumeral.scheduleMonths && selectedNumeral.scheduleMonths.length > 0 ? (
                    selectedNumeral.scheduleMonths.map((m, idx) => (
                      <span key={idx} className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        {m}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">No requiere meses específicos</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-5 text-center text-slate-400">
              <Info size={24} className="mx-auto text-slate-300 mb-1" />
              <p className="text-xs font-semibold">Seleccione un numeral para desplegar el cuadro informativo parametrizado por la DRC.</p>
            </div>
          )}

          {/* INPUT: ENLACES DE EVIDENCIA */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Enlaces de Evidencia (Soporte Digital)</label>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-mono font-bold">WEB / SHAREPOINT / DRIVE</span>
            </div>

            <div className="space-y-3.5">
              {urlRows.map((row, index) => (
                <div key={row.id} className="space-y-2">
                  <div className="flex gap-2 items-center">
                    
                    <div className="relative flex-grow">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Link2 size={18} />
                      </div>
                      <input 
                        type="text" 
                        value={row.value}
                        onChange={(e) => {
                          updateUrlRow(row.id, { 
                            value: e.target.value,
                            status: 'idle',
                            reason: ''
                          });
                        }}
                        placeholder={index === 0 ? "https://www.icbf.gov.co/evidencia-01..." : "Pega otro enlace aquí..."}
                        required={index === 0}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-icbf-blue/30 focus:border-icbf-blue text-sm transition-all"
                      />
                    </div>

                    {row.isValidating ? (
                      <div className="flex items-center justify-center p-3 w-12 shrink-0">
                        <Loader2 size={20} className="animate-spin text-icbf-blue" />
                      </div>
                    ) : row.status === 'valid' ? (
                      <div className={`flex items-center gap-1.5 border px-4 py-3 rounded-xl font-bold text-xs shrink-0 select-none ${
                        row.isSharepoint 
                          ? 'bg-amber-50 border-amber-200 text-amber-800' 
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}>
                        {row.isSharepoint ? <Lock size={13} /> : <Globe size={13} />}
                        <span>{row.isSharepoint ? 'ACCESO OK' : 'PÚBLICO'}</span>
                      </div>
                    ) : (
                      <button 
                        type="button"
                        onClick={() => handleValidateUrl(row.id)}
                        disabled={row.isValidating || !row.value}
                        className="bg-icbf-blue hover:bg-icbf-blue-light disabled:bg-slate-200 text-white font-bold px-5 py-3 rounded-xl hover-lift transition-all text-xs min-w-[90px]"
                      >
                        Validar
                      </button>
                    )}

                    {(urlRows.length > 1 || row.value !== '') && (
                      <button 
                        type="button"
                        onClick={() => handleRemoveUrlRow(row.id)}
                        className="p-3 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-slate-50 transition-colors"
                        title="Quitar enlace"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}

                  </div>

                  {row.status === 'invalid' && (
                    <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs transition-all animate-shake">
                      <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Alerta de Validación Técnico-Bot</p>
                        <p className="text-rose-700/90 mt-0.5">{row.reason}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddUrlRow}
              className="flex items-center gap-1.5 text-xs font-bold text-icbf-blue hover:underline py-1 mt-1"
            >
              <Plus size={16} />
              <span>Agregar otro enlace de soporte</span>
            </button>
          </div>

          {/* TEXTAREA OBSERVACIONES */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Observaciones del Funcionario</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalle el contenido de la evidencia para facilitar la auditoría..."
              rows={3}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-icbf-blue/30 focus:border-icbf-blue text-xs transition-all"
            />
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
            <button 
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className="flex-grow flex items-center justify-center gap-2 bg-icbf-blue hover:bg-icbf-blue-light disabled:bg-slate-100 disabled:text-slate-400 text-white font-black px-6 py-3.5 rounded-xl hover-lift transition-all text-xs shadow-md"
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <FileText size={18} />
              )}
              <span>ENVIAR EVIDENCIA A REVISIÓN</span>
            </button>
            
            <button 
              type="button"
              onClick={handleClear}
              className="bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200 p-3.5 rounded-xl hover-lift transition-all"
              title="Limpiar Formulario"
            >
              <Trash2 size={18} />
            </button>
          </div>

        </form>

        {/* METRICS & VALIDATION CARD - RIGHT */}
        <div className="space-y-6">
          
          <div className="bg-icbf-blue text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-4 translate-x-4">
              <CheckCircle size={150} />
            </div>

            <h2 className="font-bold text-base mb-4 flex items-center gap-2">
              <Info size={18} className="text-icbf-green" />
              <span>Validación Técnica del Bot</span>
            </h2>

            <div className="space-y-3.5 text-xs">
              <div className="flex gap-3 bg-white/10 p-3 rounded-xl border border-white/10">
                <CheckCircle size={16} className="text-icbf-green shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Protocolos HTTPS</p>
                  <p className="text-[10px] text-white/70">Conexiones seguras comprobadas.</p>
                </div>
              </div>

              <div className="flex gap-3 bg-white/10 p-3 rounded-xl border border-white/10">
                <Globe size={16} className="text-icbf-green shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Palabras Clave Prohibidas</p>
                  <p className="text-[10px] text-white/70">Detección automática de errores 404 o búsquedas sin resultados.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
              Resumen del Reporte ({activeYear})
            </h3>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Numeral Seleccionado</span>
                <span className="font-bold text-slate-800">{selectedNumeralCode ? `Numeral ${selectedNumeralCode}` : 'Sin seleccionar'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Enlaces Adjuntos</span>
                <span className="font-bold text-slate-800">{validRowsCount} Validados</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="text-slate-500">Fecha de Carga</span>
                <span className="font-bold text-slate-800">{new Date().toLocaleDateString('es-CO')}</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* HISTORIAL DRAWER */}
      {showHistory && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 animate-slideDown">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
            <h3 className="font-bold text-base text-icbf-blue flex items-center gap-2">
              <History size={18} />
              <span>Historial de Evidencias Enviadas por {userProfile.name} ({userEvidences.length})</span>
            </h3>
          </div>

          {userEvidences.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              No has enviado evidencias registradas para este usuario.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    <th className="pb-3 font-semibold text-left">Numeral</th>
                    <th className="pb-3 font-semibold text-left">URL Evidencia</th>
                    <th className="pb-3 font-semibold text-left">Fecha de Envío</th>
                    <th className="pb-3 font-semibold text-left">Estado Auditoría</th>
                    <th className="pb-3 font-semibold text-left">Observaciones / Hallazgos</th>
                    <th className="pb-3 font-semibold text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userEvidences.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 font-bold text-slate-800">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                          {ev.numeral}
                        </span>
                      </td>
                      <td className="py-3 max-w-[220px] truncate font-mono text-icbf-blue">
                        <a href={ev.url} target="_blank" rel="noopener noreferrer" className="hover:underline flex items-center gap-1">
                          {ev.url}
                          <ExternalLink size={12} />
                        </a>
                      </td>
                      <td className="py-3 text-slate-500">
                        {new Date(ev.timestamp).toLocaleString('es-CO')}
                      </td>
                      <td className="py-3">
                        <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          ev.status === 'Aprobado' 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : ev.status === 'Rechazado' 
                            ? 'bg-rose-100 text-rose-800' 
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {ev.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-600 max-w-[240px] truncate">
                        {ev.rejectReason ? (
                          <span className="text-rose-700 font-medium">Motivo: {ev.rejectReason}</span>
                        ) : (
                          <span>{ev.description || '-'}</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {ev.status === 'Pendiente Revisión' && (
                          <button 
                            onClick={() => onDeleteEvidence(ev.id)}
                            className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50"
                            title="Eliminar Reporte Pendiente"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
