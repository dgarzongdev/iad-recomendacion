import React from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { AprioriParams } from '../types/apriori';

interface AprioriControlsPanelProps {
  params: AprioriParams;
  onChange: (next: AprioriParams) => void;
  onReset: () => void;
  rulesCount: number;
  rawRulesCount: number;
  truncated: boolean;
}

export const AprioriControlsPanel: React.FC<AprioriControlsPanelProps> = ({
  params,
  onChange,
  onReset,
  rulesCount,
  rawRulesCount,
  truncated,
}) => {
  const removedCount = Math.max(0, rawRulesCount - rulesCount);

  return (
    <section
      id="paso-3"
      className="bg-white border border-slate-200 rounded-xl p-5"
      aria-labelledby="paso-3-titulo"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Paso 03</p>
          <h2 id="paso-3-titulo" className="text-base font-semibold text-slate-900 mt-0.5">
            Parámetros Apriori y Acotamientos
          </h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          title="Restablecer parámetros recomendados"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restablecer</span>
        </button>
      </div>

      <div className="space-y-5">
        {/* Soporte mínimo */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="min-support" className="text-xs font-medium text-slate-700">
              Soporte mínimo
            </label>
            <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
              {(params.minSupport * 100).toFixed(1)}% ({params.minSupport.toFixed(2)})
            </span>
          </div>
          <input
            id="min-support"
            type="range"
            min={0.01}
            max={0.45}
            step={0.01}
            value={params.minSupport}
            onChange={(e) =>
              onChange({ ...params, minSupport: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Frecuencia mínima de aparición conjunta en el total de cestas.
          </p>
        </div>

        {/* Confianza mínima */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="min-confidence" className="text-xs font-medium text-slate-700">
              Confianza mínima
            </label>
            <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
              {(params.minConfidence * 100).toFixed(0)}% ({params.minConfidence.toFixed(2)})
            </span>
          </div>
          <input
            id="min-confidence"
            type="range"
            min={0.1}
            max={0.95}
            step={0.05}
            value={params.minConfidence}
            onChange={(e) =>
              onChange({ ...params, minConfidence: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Probabilidad condicional de compra del consecuente dado el antecedente.
          </p>
        </div>

        {/* Lift mínimo */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="min-lift" className="text-xs font-medium text-slate-700">
              Lift mínimo
            </label>
            <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
              {params.minLift.toFixed(1)}x
            </span>
          </div>
          <input
            id="min-lift"
            type="range"
            min={1.0}
            max={4.5}
            step={0.1}
            value={params.minLift}
            onChange={(e) =>
              onChange({ ...params, minLift: Number(e.target.value) })
            }
            className="w-full apriori-slider"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Fuerza real de la asociación frente al azar (valores &gt; 1.0x indican sinergia).
          </p>
        </div>

        {/* Redundancy toggle */}
        <div className="pt-3 border-t border-slate-100">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={params.removeRedundant}
              onClick={() =>
                onChange({ ...params, removeRedundant: !params.removeRedundant })
              }
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors mt-0.5 cursor-pointer ${
                params.removeRedundant ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  params.removeRedundant ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
            <div>
              <span className="block text-xs font-medium text-slate-900">
                Eliminar reglas duplicadas y redundantes
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Filtra subconjuntos sin ganancia de confianza y conserva la dirección más fuerte entre pares simétricos.
              </span>
            </div>
          </label>
        </div>

        {/* Result summary strip */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <span>Reglas válidas</span>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {rulesCount}
            {params.removeRedundant && removedCount > 0 && (
              <span className="font-normal text-slate-400 ml-1">
                ({removedCount} depuradas)
              </span>
            )}
          </span>
        </div>

        {truncated && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
            Se alcanzó el límite de combinaciones por nivel para mantener la fluidez. Aumenta ligeramente el Soporte mínimo para explorar menos combinaciones.
          </p>
        )}
      </div>
    </section>
  );
};
