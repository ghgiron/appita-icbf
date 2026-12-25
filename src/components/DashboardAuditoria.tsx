import React, { useState } from 'react';
import { 
  FileCheck, 
  FileQuestion, 
  FileX, 
  Files, 
  Search, 
  Check, 
  X, 
  MessageSquare, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  CheckCircle
} from 'lucide-react';
import { ItaEvidence, UserProfile } from '../types';

interface DashboardAuditoriaProps {
  userProfile: UserProfile;
  evidences: ItaEvidence[];
  onAuditEvidence: (id: string, decision: 'Aprobado' | 'Rechazado', rejectReason: string | null) => Promise<void>;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
}

export const DashboardAuditoria: React.FC<DashboardAuditoriaProps> = ({
  userProfile,
  evidences,
  onAuditEvidence,
  triggerNotification
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pendiente Revisión' | 'Aprobado' | 'Rechazado'>('Todos');
  
  // Track which evidence ID is currently showing the rejection textarea
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('');

  // 1. Calculate KPI Metrics
  const totalReports = evidences.length;
  const pendingReports = evidences.filter(e => e.status === 'Pendiente Revisión').length;
  const approvedReports = evidences.filter(e => e.status === 'Aprobado').length;
  const rejectedReports = evidences.filter(e => e.status === 'Rechazado').length;

  // 2. Filter Evidences
  const filteredEvidences = evidences.filter(ev => {
    // Text search on URL or numeral
    const matchesSearch = ev.url.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ev.numeral.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'Todos' || ev.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (id: string) => {
    if (window.confirm('¿Está seguro de aprobar este enlace de evidencia?')) {
      try {
        await onAuditEvidence(id, 'Aprobado', null);
      } catch (err) {
        console.error(err);
        if (triggerNotification) {
          triggerNotification('Error de Auditoría', 'No se pudo aprobar la evidencia.', 'error');
        } else {
          alert('Error al aprobar la evidencia.');
        }
      }
    }
  };

  const handleRejectSubmit = async (id: string) => {
    if (!rejectReasonText.trim()) {
      if (triggerNotification) {
        triggerNotification('Campo Requerido', 'Debe ingresar obligatoriamente un motivo para el rechazo de la evidencia.', 'warning');
      } else {
        alert('Debe ingresar obligatoriamente un motivo para el rechazo de la evidencia.');
      }
      return;
    }

    try {
      await onAuditEvidence(id, 'Rechazado', rejectReasonText);
      setRejectingId(null);
      setRejectReasonText('');
    } catch (err) {
      console.error(err);
      if (triggerNotification) {
        triggerNotification('Error de Auditoría', 'No se pudo registrar el rechazo de la evidencia.', 'error');
      } else {
        alert('Error al rechazar la evidencia.');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white rounded-2xl p-6 shadow-sm border border-slate-100 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-icbf-blue text-left font-sans">Dashboard de Revisión y Control</h1>
          <p className="text-slate-500 text-sm mt-1 text-left font-sans">Dirección de Relación con el Ciudadano • Matriz ITA del ICBF</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="bg-icbf-blue/10 text-icbf-blue font-bold px-3 py-1.5 rounded-lg text-xs tracking-wider">
            ROL: Auditor DRC
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Total */}
        <button 
          onClick={() => setStatusFilter('Todos')}
          className={`flex items-center justify-between p-5 rounded-2xl border text-left transition-all hover-lift ${
            statusFilter === 'Todos' 
              ? 'bg-slate-800 text-white border-slate-800' 
              : 'bg-white text-slate-800 border-slate-100 shadow-sm'
          }`}
        >
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'Todos' ? 'text-slate-400' : 'text-slate-500'}`}>Total Reportes</p>
            <p className="text-3xl font-bold mt-2">{totalReports}</p>
            <p className={`text-[10px] mt-1 ${statusFilter === 'Todos' ? 'text-slate-400' : 'text-slate-500'}`}>+4 esta semana</p>
          </div>
          <div className={`p-3.5 rounded-xl ${statusFilter === 'Todos' ? 'bg-white/10' : 'bg-slate-50'}`}>
            <Files size={24} className={statusFilter === 'Todos' ? 'text-white' : 'text-slate-500'} />
          </div>
        </button>

        {/* KPI 2: Pending */}
        <button 
          onClick={() => setStatusFilter('Pendiente Revisión')}
          className={`flex items-center justify-between p-5 rounded-2xl border text-left transition-all hover-lift ${
            statusFilter === 'Pendiente Revisión' 
              ? 'bg-amber-500 text-white border-amber-500' 
              : 'bg-white text-slate-800 border-slate-100 shadow-sm'
          }`}
        >
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'Pendiente Revisión' ? 'text-white/80' : 'text-slate-500'}`}>Por Revisar</p>
            <p className="text-3xl font-bold mt-2">{pendingReports}</p>
            <p className={`text-[10px] mt-1 ${statusFilter === 'Pendiente Revisión' ? 'text-white/80' : 'text-amber-500 font-bold'}`}>
              {pendingReports} requieren atención
            </p>
          </div>
          <div className={`p-3.5 rounded-xl ${statusFilter === 'Pendiente Revisión' ? 'bg-white/10' : 'bg-amber-50'}`}>
            <FileQuestion size={24} className={statusFilter === 'Pendiente Revisión' ? 'text-white' : 'text-amber-500'} />
          </div>
        </button>

        {/* KPI 3: Approved */}
        <button 
          onClick={() => setStatusFilter('Aprobado')}
          className={`flex items-center justify-between p-5 rounded-2xl border text-left transition-all hover-lift ${
            statusFilter === 'Aprobado' 
              ? 'bg-emerald-500 text-white border-emerald-500' 
              : 'bg-white text-slate-800 border-slate-100 shadow-sm'
          }`}
        >
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'Aprobado' ? 'text-white/80' : 'text-slate-500'}`}>Aprobados</p>
            <p className="text-3xl font-bold mt-2">{approvedReports}</p>
            <p className={`text-[10px] mt-1 ${statusFilter === 'Aprobado' ? 'text-white/80' : 'text-emerald-600 font-bold'}`}>
              {totalReports > 0 ? `${Math.round((approvedReports / totalReports) * 100)}% del cumplimiento` : '0%'}
            </p>
          </div>
          <div className={`p-3.5 rounded-xl ${statusFilter === 'Aprobado' ? 'bg-white/10' : 'bg-emerald-50'}`}>
            <FileCheck size={24} className={statusFilter === 'Aprobado' ? 'text-white' : 'text-emerald-500'} />
          </div>
        </button>

        {/* KPI 4: Rejected */}
        <button 
          onClick={() => setStatusFilter('Rechazado')}
          className={`flex items-center justify-between p-5 rounded-2xl border text-left transition-all hover-lift ${
            statusFilter === 'Rechazado' 
              ? 'bg-rose-500 text-white border-rose-500' 
              : 'bg-white text-slate-800 border-slate-100 shadow-sm'
          }`}
        >
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${statusFilter === 'Rechazado' ? 'text-white/80' : 'text-slate-500'}`}>Rechazados</p>
            <p className="text-3xl font-bold mt-2">{rejectedReports}</p>
            <p className={`text-[10px] mt-1 ${statusFilter === 'Rechazado' ? 'text-white/80' : 'text-rose-500 font-bold'}`}>Justificación obligatoria</p>
          </div>
          <div className={`p-3.5 rounded-xl ${statusFilter === 'Rechazado' ? 'bg-white/10' : 'bg-rose-50'}`}>
            <FileX size={24} className={statusFilter === 'Rechazado' ? 'text-white' : 'text-rose-500'} />
          </div>
        </button>

      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center bg-white rounded-2xl p-4 shadow-sm border border-slate-100 gap-4">
        
        {/* Search */}
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por numeral (ej: 2.1) o términos de la URL..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-icbf-blue/30 focus:border-icbf-blue transition-all"
          />
        </div>

        {/* Filter Quick Tags */}
        <div className="flex items-center gap-1.5 overflow-x-auto self-start md:self-center">
          <span className="text-xs text-slate-400 font-bold px-2 whitespace-nowrap">Filtrar:</span>
          {(['Todos', 'Pendiente Revisión', 'Aprobado', 'Rechazado'] as const).map((tag, idx) => (
            <button
              key={idx}
              onClick={() => setStatusFilter(tag)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border whitespace-nowrap transition-all ${
                statusFilter === tag 
                  ? 'bg-icbf-blue border-icbf-blue text-white shadow-sm' 
                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              {tag === 'Pendiente Revisión' ? 'Pendientes' : tag}
            </button>
          ))}
        </div>

      </div>

      {/* Audit Cases List */}
      <div className="space-y-4">
        {filteredEvidences.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-sm">
            <p className="text-slate-400 text-sm">No se encontraron evidencias registradas bajo los criterios de búsqueda.</p>
          </div>
        ) : (
          filteredEvidences.map((ev) => (
            <div key={ev.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-5 transition-all text-left">
              
              {/* Evidence details left side */}
              <div className="flex-grow space-y-4">
                
                {/* Meta block */}
                <div className="flex flex-wrap items-center gap-3.5">
                  <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-xl text-xs font-mono font-extrabold border border-slate-200">
                    NUMERAL {ev.numeral}
                  </span>
                  
                  {/* Sender Validation Tag */}
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1.5 shadow-sm">
                    <CheckCircle size={12} className="text-emerald-600" />
                    <span>✓ Validado por Reportante</span>
                  </span>
                  
                  <span className="text-xs text-slate-400">
                    Reportado por: <strong className="text-slate-600 font-semibold">{ev.userName}</strong>
                  </span>

                  <span className="text-xs text-slate-400">
                    Fecha: <strong className="text-slate-600 font-semibold">
                      {new Date(ev.timestamp).toLocaleString('es-CO', { 
                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
                      })}
                    </strong>
                  </span>
                </div>

                {/* Link card */}
                <div className="bg-slate-50 hover:bg-slate-100/70 border border-slate-200/60 rounded-xl p-3.5 flex items-center justify-between gap-4 transition-all">
                  <div className="truncate text-xs font-mono text-slate-600 select-all flex items-center gap-1.5">
                    <span className="text-slate-400">🔗</span>
                    <span className="truncate">{ev.url}</span>
                  </div>
                  <a 
                    href={ev.url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-icbf-blue text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0 hover-lift transition-all"
                  >
                    <span>VER LINK</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                {/* Submitter Notes */}
                {ev.description && (
                  <div className="text-xs text-slate-600 pl-3 border-l-2 border-slate-300">
                    <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px] mb-1">Nota del Funcionario:</p>
                    <p className="italic">"{ev.description}"</p>
                  </div>
                )}

                {/* Correction Notes */}
                {ev.correctionNote && (
                  <div className="text-xs text-emerald-800 bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-100/50 pl-3.5 border-l-2 border-l-emerald-500">
                    <p className="font-semibold text-emerald-700 uppercase tracking-wider text-[10px] mb-1">Nota de la Corrección:</p>
                    <p className="italic">"{ev.correctionNote}"</p>
                  </div>
                )}

                {/* Rejection box (if already rejected) */}
                {ev.status === 'Rechazado' && ev.rejectReason && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-800 rounded-xl p-3.5 text-xs">
                    <p className="font-bold text-rose-700 uppercase tracking-wider text-[9px] mb-1 flex items-center gap-1">
                      <MessageSquare size={12} />
                      <span>HALLAZGO DEL AUDITOR (feedback):</span>
                    </p>
                    <p className="font-medium">"{ev.rejectReason}"</p>
                  </div>
                )}
              </div>

              {/* Action and state control right side */}
              <div className="md:w-[280px] shrink-0 flex flex-col justify-center border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-5">
                
                {/* 1. Pending Actions */}
                {ev.status === 'Pendiente Revisión' && (
                  <div className="space-y-3 w-full">
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider mb-2 text-center">¿Cumple con la Ley de Transparencia?</p>
                    
                    <button 
                      onClick={() => handleApprove(ev.id)}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl hover-lift transition-all text-xs"
                    >
                      <Check size={16} />
                      <span>Aprobar Enlace</span>
                    </button>

                    {rejectingId !== ev.id ? (
                      <button 
                        onClick={() => {
                          setRejectingId(ev.id);
                          setRejectReasonText('');
                        }}
                        className="w-full flex items-center justify-center gap-2 bg-white border border-rose-300 text-rose-600 hover:bg-rose-50 font-bold py-2.5 px-4 rounded-xl hover-lift transition-all text-xs"
                      >
                        <X size={16} />
                        <span>Rechazar Enlace</span>
                      </button>
                    ) : (
                      <div className="space-y-2 mt-2 bg-slate-50 border border-slate-200 p-3 rounded-xl animate-slideDown">
                        <label className="block text-[10px] font-bold text-rose-700 uppercase">Motivo del Rechazo:</label>
                        <textarea
                          value={rejectReasonText}
                          onChange={(e) => setRejectReasonText(e.target.value)}
                          placeholder="Ingrese las observaciones o hallazgo normativo..."
                          rows={3}
                          required
                          className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-rose-500"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleRejectSubmit(ev.id)}
                            className="flex-grow bg-rose-600 hover:bg-rose-700 text-white font-bold py-1.5 rounded-lg text-[10px]"
                          >
                            Confirmar Rechazo
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingId(null)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-2 py-1.5 rounded-lg text-[10px]"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Approved Status view */}
                {ev.status === 'Aprobado' && (
                  <div className="space-y-2 text-center py-2">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-xs px-3.5 py-1.5 rounded-xl uppercase tracking-wider">
                      <Check size={14} />
                      <span>Estado: Aprobado</span>
                    </span>
                    <div className="text-[9px] text-slate-400 mt-2">
                      <p className="font-semibold">GESTIONADO POR:</p>
                      <p className="text-slate-500 font-medium">Dirección de Relación con el Ciudadano</p>
                      <p className="text-slate-500 mt-0.5">Auditoría el {ev.auditDate ? new Date(ev.auditDate).toLocaleDateString('es-CO') : ''}</p>
                    </div>
                  </div>
                )}

                {/* 3. Rejected Status view */}
                {ev.status === 'Rechazado' && (
                  <div className="space-y-2 text-center py-2">
                    <span className="inline-flex items-center gap-1.5 bg-rose-100 border border-rose-200 text-rose-800 font-bold text-xs px-3.5 py-1.5 rounded-xl uppercase tracking-wider">
                      <X size={14} />
                      <span>Estado: Rechazado</span>
                    </span>
                    <div className="text-[9px] text-slate-400 mt-2">
                      <p className="font-semibold text-rose-600">AUDITORÍA: HALLAZGO DE LEY</p>
                      <p className="text-slate-500 font-medium">Revisado el {ev.auditDate ? new Date(ev.auditDate).toLocaleDateString('es-CO') : ''}</p>
                    </div>
                  </div>
                )}

              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
};
