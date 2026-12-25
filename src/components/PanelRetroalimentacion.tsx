import React, { useState } from 'react';
import { 
  AlertTriangle, 
  CornerDownRight, 
  Check, 
  Send, 
  ExternalLink,
  MessageSquare,
  FileText,
  FileCheck,
  FileX,
  FileQuestion,
  Loader2
} from 'lucide-react';
import { ItaEvidence, UserProfile } from '../types';

interface PanelRetroalimentacionProps {
  userProfile: UserProfile;
  appId: string;
  evidences: ItaEvidence[];
  onCorrectEvidence: (id: string, newUrl: string, correctionNote: string | null) => Promise<void>;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
}

export const PanelRetroalimentacion: React.FC<PanelRetroalimentacionProps> = ({
  userProfile,
  appId,
  evidences,
  onCorrectEvidence,
  triggerNotification
}) => {
  // Filtering only rejected records for correction
  const rejectedEvidences = evidences.filter(e => e.status === 'Rechazado' && e.userId === userProfile.uid);
  
  // Track input URL, correction notes and sending states per evidence ID
  const [correctionUrls, setCorrectionUrls] = useState<Record<string, string>>({});
  const [correctionNotes, setCorrectionNotes] = useState<Record<string, string>>({});
  const [validatingIds, setValidatingIds] = useState<Record<string, boolean>>({});
  const [submittingIds, setSubmittingIds] = useState<Record<string, boolean>>({});

  // Summary Metrics
  const approvedCount = evidences.filter(e => e.status === 'Aprobado' && e.userId === userProfile.uid).length;
  const rejectedCount = rejectedEvidences.length;
  const pendingCount = evidences.filter(e => e.status === 'Pendiente Revisión' && e.userId === userProfile.uid).length;
  const complianceRate = approvedCount + rejectedCount + pendingCount > 0 
    ? Math.round((approvedCount / (approvedCount + rejectedCount + pendingCount)) * 100) 
    : 100;

  const handleCorrectSubmit = async (e: React.FormEvent, evId: string) => {
    e.preventDefault();
    const newUrl = correctionUrls[evId];
    const correctionNote = correctionNotes[evId] || null;
    
    if (!newUrl || !newUrl.startsWith('http')) {
      if (triggerNotification) {
        triggerNotification('URL Inválida', 'Por favor ingrese una URL válida que empiece con http:// o https://', 'warning');
      } else {
        alert('Por favor ingrese una URL válida que empiece con http:// o https://');
      }
      return;
    }

    // Set loading
    setSubmittingIds(prev => ({ ...prev, [evId]: true }));

    try {
      // Inline validation simulation or real validation check
      setValidatingIds(prev => ({ ...prev, [evId]: true }));
      
      const response = await fetch('http://localhost:8000/validate-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'invalid') {
          if (triggerNotification) {
            triggerNotification('Alerta de Validación', `${data.reason}. Por favor verifique el enlace corregido.`, 'error');
          } else {
            alert(`Alerta de validación: ${data.reason}. Por favor verifique el enlace corregido.`);
          }
          setValidatingIds(prev => ({ ...prev, [evId]: false }));
          setSubmittingIds(prev => ({ ...prev, [evId]: false }));
          return;
        }
      }
    } catch (err) {
      console.warn("FastAPI validator unreachable. Proceeding with database submit directly.", err);
    } finally {
      setValidatingIds(prev => ({ ...prev, [evId]: false }));
    }

    try {
      await onCorrectEvidence(evId, newUrl, correctionNote);
      // Clean up local input state
      setCorrectionUrls(prev => {
        const copy = { ...prev };
        delete copy[evId];
        return copy;
      });
      setCorrectionNotes(prev => {
        const copy = { ...prev };
        delete copy[evId];
        return copy;
      });
      if (triggerNotification) {
        triggerNotification('Corrección Enviada', 'La corrección ha sido enviada con éxito. El estado volvió a "Pendiente Revisión".', 'success');
      } else {
        alert('La corrección ha sido enviada con éxito. El estado volvió a "Pendiente Revisión".');
      }
    } catch (err) {
      console.error(err);
      if (triggerNotification) {
        triggerNotification('Error de Guardado', 'Error al guardar la corrección.', 'error');
      } else {
        alert('Error al guardar la corrección.');
      }
    } finally {
      setSubmittingIds(prev => ({ ...prev, [evId]: false }));
    }
  };

  const handleUrlChange = (id: string, val: string) => {
    setCorrectionUrls(prev => ({ ...prev, [id]: val }));
  };

  const handleNoteChange = (id: string, val: string) => {
    setCorrectionNotes(prev => ({ ...prev, [id]: val }));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-left">
      
      {/* Header Panel */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-icbf-blue">Panel de Retroalimentación ITA</h1>
        <p className="text-slate-500 text-sm mt-1">Gestione y subsane las correcciones solicitadas por la Dirección de Relación con la Ciudadanía.</p>
      </div>

      {/* Prominent pastel red banner if there are rejected links */}
      {rejectedCount > 0 && (
        <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-900 p-5 rounded-2xl shadow-sm flex items-start gap-4 animate-shake">
          <div className="p-2 bg-rose-100 rounded-xl text-rose-600 shrink-0">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-rose-800">Atención Requerida</h3>
            <p className="text-sm text-rose-700">
              Tienes <strong className="font-extrabold">{rejectedCount}</strong> enlace(s) rechazado(s) durante la auditoría de transparencia. Por favor revisa las observaciones del auditor e ingresa una URL corregida para evitar hallazgos normativos.
            </p>
          </div>
          <span className="ml-auto bg-rose-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-md shrink-0">
            {rejectedCount < 10 ? `0${rejectedCount}` : rejectedCount} PENDIENTES
          </span>
        </div>
      )}

      {/* Main Grid: Left = Cases to Correct, Right = Summary metrics & Integrity guide */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* CASES TO CORRECT - LEFT (2 Columns) */}
        <div className="lg:col-span-2 space-y-5">
          <h2 className="font-bold text-slate-800 text-sm uppercase tracking-wider pl-1 mb-2">Lista de Casos a Corregir</h2>
          
          {rejectedEvidences.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-100 shadow-sm flex flex-col items-center justify-center space-y-3">
              <div className="p-3 bg-emerald-50 rounded-full text-emerald-500">
                <Check size={28} />
              </div>
              <h3 className="font-bold text-slate-800">¡Al día!</h3>
              <p className="text-slate-400 text-sm max-w-md">No tienes evidencias rechazadas pendientes de corrección. Tus reportes públicos están al día o en proceso de revisión.</p>
            </div>
          ) : (
            rejectedEvidences.map((ev) => (
              <div key={ev.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-4">
                
                {/* Header card meta */}
                <div className="flex justify-between items-center border-b border-slate-50 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs font-mono font-bold">
                      NUMERAL {ev.numeral}
                    </span>
                    <span className="text-xs text-slate-400">Institucional / Organigrama</span>
                  </div>
                  <span className="text-[10px] bg-rose-50 border border-rose-200 text-rose-600 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                    Acción Requerida
                  </span>
                </div>

                {/* Original URL details */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Enlace Reportado Originalmente:</p>
                  <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-150">
                    <span className="truncate text-xs font-mono text-slate-600 select-all">{ev.url}</span>
                    <a 
                      href={ev.url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-icbf-blue hover:text-icbf-blue-light text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>

                {/* Auditor Observations Panel */}
                <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-4 flex gap-3">
                  <div className="text-rose-500 mt-0.5 shrink-0">
                    <MessageSquare size={16} />
                  </div>
                  <div>
                    <p className="font-bold text-rose-800 text-xs uppercase tracking-wider text-[9px] mb-1">Observación del Auditor (DRC):</p>
                    <p className="text-xs text-rose-900 italic">"{ev.rejectReason || 'No se ingresaron observaciones.'}"</p>
                  </div>
                </div>

                {/* Action Correction Form */}
                <form onSubmit={(e) => handleCorrectSubmit(e, ev.id)} className="space-y-3.5 pt-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Corregir enlace público:</p>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={correctionUrls[ev.id] || ''}
                      onChange={(e) => handleUrlChange(ev.id, e.target.value)}
                      placeholder="https://www.icbf.gov.co/nueva-url-corregida-de-evidencia..."
                      required
                      className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue"
                    />
                    <button 
                      type="submit"
                      disabled={submittingIds[ev.id]}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white font-bold px-4 py-2.5 rounded-xl text-xs hover-lift transition-all flex items-center gap-1.5 shrink-0"
                    >
                      {submittingIds[ev.id] ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Send size={14} />
                      )}
                      <span>Actualizar</span>
                    </button>
                  </div>
                  
                  {/* Correction note text area */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Notas aclaratorias de la corrección (Opcional):</label>
                    <textarea 
                      value={correctionNotes[ev.id] || ''}
                      onChange={(e) => handleNoteChange(ev.id, e.target.value)}
                      placeholder="Ej. Se corrigió el enlace a la versión pública de la resolución. Acceso verificado sin restricciones."
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-icbf-blue focus:border-icbf-blue resize-none"
                    />
                  </div>

                  <span className="block text-[10px] text-slate-400 mt-1 pl-1">
                    El sistema verificará automáticamente si el nuevo enlace es accesible desde internet al enviarlo.
                  </span>
                </form>

              </div>
            ))
          )}

          {/* Render Approved Evidences list summary to show compliance */}
          {evidences.filter(e => e.status === 'Aprobado' && e.userId === userProfile.uid).length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-left">
              <h3 className="font-bold text-sm text-slate-800 mb-3 uppercase tracking-wider">Elementos Validados (Aprobados)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {evidences.filter(e => e.status === 'Aprobado' && e.userId === userProfile.uid).map(ev => (
                  <div key={ev.id} className="bg-slate-50 border border-emerald-100 p-3.5 rounded-xl flex flex-col justify-between h-28">
                    <div className="flex justify-between items-center">
                      <span className="bg-emerald-50 text-emerald-800 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-emerald-200">
                        NUMERAL {ev.numeral}
                      </span>
                      <span className="text-xs text-emerald-500">✓</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 truncate mt-2">{ev.url}</p>
                    <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2 border-t border-slate-150 pt-1.5">
                      <span>Valido</span>
                      <a href={ev.url} target="_blank" rel="noopener noreferrer" className="hover:text-icbf-blue">VER FICHA</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* METRICS & STATS SIDEBAR - RIGHT (1 Column) */}
        <div className="space-y-6">
          
          {/* Global Status Chart Card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 text-left">
            <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-3 mb-4">Estado Global</h3>
            
            <div className="space-y-4">
              {/* Approved Bar */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>Aprobados</span>
                  </span>
                  <span className="font-bold text-slate-800">
                    {approvedCount < 10 ? `0${approvedCount}` : approvedCount}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${approvedCount + rejectedCount + pendingCount > 0 ? (approvedCount / (approvedCount + rejectedCount + pendingCount)) * 100 : 0}%` }}
                  />
                </div>
              </div>

              {/* Rejected Bar */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                    <span>Rechazados</span>
                  </span>
                  <span className="font-bold text-slate-800">
                    {rejectedCount < 10 ? `0${rejectedCount}` : rejectedCount}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${approvedCount + rejectedCount + pendingCount > 0 ? (rejectedCount / (approvedCount + rejectedCount + pendingCount)) * 100 : 0}%` }}
                  />
                </div>
              </div>

              {/* Pending Bar */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                    <span>Pendientes</span>
                  </span>
                  <span className="font-bold text-slate-800">
                    {pendingCount < 10 ? `0${pendingCount}` : pendingCount}
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${approvedCount + rejectedCount + pendingCount > 0 ? (pendingCount / (approvedCount + rejectedCount + pendingCount)) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mt-5 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-bold">Índice de Cumplimiento:</span>
              <span className="text-base font-extrabold text-icbf-blue">{complianceRate}%</span>
            </div>
          </div>

          {/* Latest Movements Activities Feed */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 text-left">
            <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-3 mb-4">Últimos Movimientos</h3>
            
            <div className="space-y-4">
              
              {/* Event 1 */}
              <div className="flex gap-3 text-xs">
                <div className="w-7 h-7 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <FileX size={14} />
                </div>
                <div>
                  <p className="font-bold text-slate-700">Rechazo de Enlace</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Numeral 1.2 • Hace 2 horas</p>
                </div>
              </div>

              {/* Event 2 */}
              <div className="flex gap-3 text-xs">
                <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
                  <FileCheck size={14} />
                </div>
                <div>
                  <p className="font-bold text-slate-700">Aprobación Técnica</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Numeral 2.1 • Hace 5 horas</p>
                </div>
              </div>

              {/* Event 3 */}
              <div className="flex gap-3 text-xs">
                <div className="w-7 h-7 rounded-full bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
                  <FileQuestion size={14} />
                </div>
                <div>
                  <p className="font-bold text-slate-700">Carga de Reporte</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Numeral 4.1 • Hace 1 día</p>
                </div>
              </div>
            </div>
          </div>

          {/* Guideline Banner */}
          <div className="bg-gradient-to-br from-icbf-blue to-icbf-blue-dark text-white rounded-2xl p-5 shadow-sm text-left relative overflow-hidden">
            {/* Design badge */}
            <div className="absolute -right-3 -bottom-3 text-white/5 font-bold text-7xl select-none">
              ICBF
            </div>
            
            <p className="text-[9px] uppercase tracking-wider bg-icbf-green/30 text-icbf-green border border-icbf-green/30 px-2 py-0.5 rounded font-bold inline-block mb-3">Guía de Integridad</p>
            <h4 className="font-bold text-sm mb-1.5 leading-snug">Manual de transparencia para funcionarios</h4>
            <p className="text-[10px] text-white/80 leading-normal">
              Conozca las normativas de la Ley 1712 de 2014 para la publicación de información pública de manera proactiva y estructurada.
            </p>
            
            <button className="bg-white hover:bg-slate-100 text-icbf-blue text-xs font-bold w-full py-2 rounded-xl mt-4 hover-lift transition-all">
              Leer Manual
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
