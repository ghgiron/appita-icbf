import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  Check, 
  Loader2, 
  Building2, 
  Bookmark, 
  Activity, 
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { UserProfile } from '../types';

interface ConfiguracionListasProps {
  userProfile: UserProfile;
  areas: string[];
  numerals: { code: string; label: string }[];
  actividades: string[];
  onSaveConfig: (newConfig: { areas: string[]; numerals: { code: string; label: string }[]; actividades: string[] }) => Promise<void>;
  triggerNotification?: (title: string, message: string, type: 'success' | 'info' | 'warning' | 'error') => void;
}

export const ConfiguracionListas: React.FC<ConfiguracionListasProps> = ({
  userProfile,
  areas: initialAreas,
  numerals: initialNumerals,
  actividades: initialActividades,
  onSaveConfig,
  triggerNotification
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'areas' | 'numerals' | 'actividades'>('areas');
  
  // Local draft states
  const [areas, setAreas] = useState<string[]>([]);
  const [numerals, setNumerals] = useState<{ code: string; label: string }[]>([]);
  const [actividades, setActividades] = useState<string[]>([]);
  
  // Form input states
  const [newArea, setNewArea] = useState('');
  const [newNumeralCode, setNewNumeralCode] = useState('');
  const [newNumeralLabel, setNewNumeralLabel] = useState('');
  const [newActividad, setNewActividad] = useState('');
  
  // Editing states
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [editingNumeralCode, setEditingNumeralCode] = useState('');
  const [editingNumeralLabel, setEditingNumeralLabel] = useState('');

  // Submit / status states
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Sync draft states with initial props when they change
  useEffect(() => {
    setAreas([...initialAreas]);
    setNumerals(initialNumerals.map(n => ({ ...n })));
    setActividades([...initialActividades]);
    setHasChanges(false);
  }, [initialAreas, initialNumerals, initialActividades]);

  // Track if any change has been made compared to initial values
  const checkIfChanged = (
    currentAreas: string[], 
    currentNumerals: { code: string; label: string }[], 
    currentActividades: string[]
  ) => {
    const areasChanged = JSON.stringify(currentAreas) !== JSON.stringify(initialAreas);
    const numeralsChanged = JSON.stringify(currentNumerals) !== JSON.stringify(initialNumerals);
    const actividadesChanged = JSON.stringify(currentActividades) !== JSON.stringify(initialActividades);
    setHasChanges(areasChanged || numeralsChanged || actividadesChanged);
  };

  // Add Item Handlers
  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newArea.trim()) return;
    if (areas.includes(newArea.trim())) {
      alert('Esta área ya existe.');
      return;
    }
    const updated = [...areas, newArea.trim()];
    setAreas(updated);
    setNewArea('');
    checkIfChanged(updated, numerals, actividades);
  };

  const handleAddNumeral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNumeralCode.trim() || !newNumeralLabel.trim()) return;
    if (numerals.some(n => n.code === newNumeralCode.trim())) {
      alert('Este código de numeral ya existe.');
      return;
    }
    const updated = [...numerals, { code: newNumeralCode.trim(), label: `${newNumeralCode.trim()} ${newNumeralLabel.trim()}` }];
    setNumerals(updated);
    setNewNumeralCode('');
    setNewNumeralLabel('');
    checkIfChanged(areas, updated, actividades);
  };

  const handleAddActividad = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActividad.trim()) return;
    if (actividades.includes(newActividad.trim())) {
      alert('Esta actividad ya existe.');
      return;
    }
    const updated = [...actividades, newActividad.trim()];
    setActividades(updated);
    setNewActividad('');
    checkIfChanged(areas, numerals, updated);
  };

  // Delete Item Handlers
  const handleDeleteArea = (index: number) => {
    if (window.confirm('¿Está seguro de eliminar esta área?')) {
      const updated = areas.filter((_, i) => i !== index);
      setAreas(updated);
      checkIfChanged(updated, numerals, actividades);
    }
  };

  const handleDeleteNumeral = (index: number) => {
    if (window.confirm('¿Está seguro de eliminar este numeral?')) {
      const updated = numerals.filter((_, i) => i !== index);
      setNumerals(updated);
      checkIfChanged(areas, updated, actividades);
    }
  };

  const handleDeleteActividad = (index: number) => {
    if (window.confirm('¿Está seguro de eliminar esta actividad?')) {
      const updated = actividades.filter((_, i) => i !== index);
      setActividades(updated);
      checkIfChanged(areas, numerals, updated);
    }
  };

  // Edit Item Handlers
  const startEditingArea = (index: number) => {
    setEditingIndex(index);
    setEditingValue(areas[index]);
  };

  const saveEditingArea = (index: number) => {
    if (!editingValue.trim()) return;
    const updated = [...areas];
    updated[index] = editingValue.trim();
    setAreas(updated);
    setEditingIndex(null);
    checkIfChanged(updated, numerals, actividades);
  };

  const startEditingNumeral = (index: number) => {
    setEditingIndex(index);
    const item = numerals[index];
    setEditingNumeralCode(item.code);
    // Remove the prefix from label for easier editing if it starts with the code
    const cleanLabel = item.label.startsWith(item.code) 
      ? item.label.substring(item.code.length).trim() 
      : item.label;
    setEditingNumeralLabel(cleanLabel);
  };

  const saveEditingNumeral = (index: number) => {
    if (!editingNumeralCode.trim() || !editingNumeralLabel.trim()) return;
    const updated = [...numerals];
    updated[index] = { 
      code: editingNumeralCode.trim(), 
      label: `${editingNumeralCode.trim()} ${editingNumeralLabel.trim()}` 
    };
    setNumerals(updated);
    setEditingIndex(null);
    checkIfChanged(areas, updated, actividades);
  };

  const startEditingActividad = (index: number) => {
    setEditingIndex(index);
    setEditingValue(actividades[index]);
  };

  const saveEditingActividad = (index: number) => {
    if (!editingValue.trim()) return;
    const updated = [...actividades];
    updated[index] = editingValue.trim();
    setActividades(updated);
    setEditingIndex(null);
    checkIfChanged(areas, numerals, updated);
  };

  // Save All Changes to Database/State
  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await onSaveConfig({ areas, numerals, actividades });
      setHasChanges(false);
      if (triggerNotification) {
        triggerNotification('Configuración Guardada', 'Todos los parámetros fueron actualizados con éxito.', 'success');
      }
    } catch (err: any) {
      console.error(err);
      if (triggerNotification) {
        triggerNotification('Error de Guardado', err.message || 'No se pudo guardar la configuración.', 'error');
      } else {
        alert('Error al guardar: ' + err.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Reset Draft
  const handleResetDraft = () => {
    if (window.confirm('¿Desea descartar todos los cambios no guardados?')) {
      setAreas([...initialAreas]);
      setNumerals(initialNumerals.map(n => ({ ...n })));
      setActividades([...initialActividades]);
      setEditingIndex(null);
      setHasChanges(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-left">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white rounded-2xl p-6 shadow-sm border border-slate-100 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-icbf-blue font-sans flex items-center gap-2">
            <Activity size={24} className="text-icbf-blue" />
            <span>Configuración de Listas y Parámetros</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1 font-sans">
            Administre los catálogos y listas desplegables que los funcionarios utilizan al cargar evidencias de la Matriz ITA.
          </p>
        </div>
        
        {/* Floating actions */}
        <div className="flex items-center gap-3">
          {hasChanges && (
            <button 
              onClick={handleResetDraft}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold px-4 py-2.5 rounded-xl hover-lift transition-all text-xs"
            >
              <RefreshCw size={15} />
              <span>Descartar Cambios</span>
            </button>
          )}
          <button 
            onClick={handleSaveAll}
            disabled={!hasChanges || isSaving}
            className={`flex items-center justify-center gap-2 font-bold px-5 py-2.5 rounded-xl hover-lift transition-all text-xs shadow-md ${
              hasChanges 
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/10' 
                : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 shadow-none'
            }`}
          >
            {isSaving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            <span>{isSaving ? 'Guardando...' : 'Guardar Configuración'}</span>
          </button>
        </div>
      </div>

      {/* Warning banner for unsaved changes */}
      {hasChanges && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-5 py-3.5 rounded-2xl shadow-sm flex items-center gap-3">
          <AlertCircle size={20} className="text-amber-600 shrink-0" />
          <p className="text-xs font-semibold">
            Tienes cambios sin guardar en tus configuraciones. Recuerda hacer clic en <strong>Guardar Configuración</strong> para aplicar los cambios en el sistema.
          </p>
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm max-w-md">
        <button 
          onClick={() => { setActiveSubTab('areas'); setEditingIndex(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'areas' 
              ? 'bg-icbf-blue text-white shadow' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 size={14} />
          <span>Áreas ({areas.length})</span>
        </button>
        <button 
          onClick={() => { setActiveSubTab('numerals'); setEditingIndex(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'numerals' 
              ? 'bg-icbf-blue text-white shadow' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bookmark size={14} />
          <span>Numerales ({numerals.length})</span>
        </button>
        <button 
          onClick={() => { setActiveSubTab('actividades'); setEditingIndex(null); }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            activeSubTab === 'actividades' 
              ? 'bg-icbf-blue text-white shadow' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Activity size={14} />
          <span>Actividades ({actividades.length})</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LIST & EDITING CONTAINER - LEFT (2 Columns) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
              {activeSubTab === 'areas' ? 'Lista de Áreas que Reportan' :
               activeSubTab === 'numerals' ? 'Lista de Numerales ITA' :
               'Lista de Actividades ITA'}
            </h2>
          </div>

          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-2">
            
            {/* AREA TAB RENDERING */}
            {activeSubTab === 'areas' && areas.map((areaItem, index) => (
              <div key={index} className="py-3.5 flex items-center justify-between gap-4">
                {editingIndex === index ? (
                  <div className="flex-grow flex gap-2">
                    <input 
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                    />
                    <button 
                      onClick={() => saveEditingArea(index)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl flex items-center justify-center"
                    >
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs shrink-0">{index + 1}</span>
                      <span className="text-xs font-semibold text-slate-700">{areaItem}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => startEditingArea(index)}
                        className="text-slate-400 hover:text-icbf-blue p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Editar área"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteArea(index)}
                        className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Eliminar área"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {/* NUMERALS TAB RENDERING */}
            {activeSubTab === 'numerals' && numerals.map((numeralItem, index) => (
              <div key={index} className="py-3.5 flex items-center justify-between gap-4">
                {editingIndex === index ? (
                  <div className="flex-grow flex flex-col sm:flex-row gap-2">
                    <input 
                      type="text"
                      placeholder="Cod. Ej: 1.1"
                      value={editingNumeralCode}
                      onChange={(e) => setEditingNumeralCode(e.target.value)}
                      className="sm:w-24 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                    />
                    <input 
                      type="text"
                      placeholder="Etiqueta. Ej: Misión y Visión"
                      value={editingNumeralLabel}
                      onChange={(e) => setEditingNumeralLabel(e.target.value)}
                      className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                    />
                    <button 
                      onClick={() => saveEditingNumeral(index)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl flex items-center justify-center shrink-0 self-end sm:self-auto"
                    >
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs font-mono font-bold shrink-0">{numeralItem.code}</span>
                      <span className="text-xs font-semibold text-slate-700">{numeralItem.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => startEditingNumeral(index)}
                        className="text-slate-400 hover:text-icbf-blue p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Editar numeral"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteNumeral(index)}
                        className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Eliminar numeral"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {/* ACTIVIDADES TAB RENDERING */}
            {activeSubTab === 'actividades' && actividades.map((actividadItem, index) => (
              <div key={index} className="py-3.5 flex items-center justify-between gap-4">
                {editingIndex === index ? (
                  <div className="flex-grow flex gap-2">
                    <input 
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                    />
                    <button 
                      onClick={() => saveEditingActividad(index)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl flex items-center justify-center"
                    >
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs shrink-0">{index + 1}</span>
                      <span className="text-xs font-semibold text-slate-700">{actividadItem}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => startEditingActividad(index)}
                        className="text-slate-400 hover:text-icbf-blue p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Editar actividad"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteActividad(index)}
                        className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Eliminar actividad"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

          </div>
        </div>

        {/* ADD NEW ITEM FORM PANEL - RIGHT (1 Column) */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5 h-fit text-left">
          
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
              <Plus size={16} className="text-icbf-blue" />
              <span>Agregar Nuevo Parámetro</span>
            </h3>
          </div>

          {/* AREA FORM ADD */}
          {activeSubTab === 'areas' && (
            <form onSubmit={handleAddArea} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Nombre del Área</label>
                <input 
                  type="text" 
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="Ej. Dirección de Familias y Comunidades"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-icbf-blue hover:bg-icbf-blue-light text-white font-bold py-2.5 rounded-xl text-xs hover-lift transition-all flex items-center justify-center gap-2 shadow"
              >
                <Plus size={14} />
                <span>Agregar Área</span>
              </button>
            </form>
          )}

          {/* NUMERAL FORM ADD */}
          {activeSubTab === 'numerals' && (
            <form onSubmit={handleAddNumeral} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Código del Numeral</label>
                <input 
                  type="text" 
                  value={newNumeralCode}
                  onChange={(e) => setNewNumeralCode(e.target.value)}
                  placeholder="Ej. 1.3"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Descripción o Nombre</label>
                <input 
                  type="text" 
                  value={newNumeralLabel}
                  onChange={(e) => setNewNumeralLabel(e.target.value)}
                  placeholder="Ej. Directorio de Entidades y Sedes"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-icbf-blue hover:bg-icbf-blue-light text-white font-bold py-2.5 rounded-xl text-xs hover-lift transition-all flex items-center justify-center gap-2 shadow"
              >
                <Plus size={14} />
                <span>Agregar Numeral</span>
              </button>
            </form>
          )}

          {/* ACTIVIDAD FORM ADD */}
          {activeSubTab === 'actividades' && (
            <form onSubmit={handleAddActividad} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Nombre de la Actividad</label>
                <textarea 
                  value={newActividad}
                  onChange={(e) => setNewActividad(e.target.value)}
                  placeholder="Ej. Publicación de Informes de PQRSDF y Peticiones del Ciudadano"
                  required
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-icbf-blue resize-none"
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-icbf-blue hover:bg-icbf-blue-light text-white font-bold py-2.5 rounded-xl text-xs hover-lift transition-all flex items-center justify-center gap-2 shadow"
              >
                <Plus size={14} />
                <span>Agregar Actividad</span>
              </button>
            </form>
          )}

          <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-[10px] text-slate-500 space-y-2">
            <p className="font-bold uppercase tracking-wider">💡 Sugerencia:</p>
            <p className="leading-relaxed">
              Los cambios que realice en estas listas estarán disponibles inmediatamente en el formulario de reporte de evidencias de los funcionarios una vez guardada la configuración.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};
