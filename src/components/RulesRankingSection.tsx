import React, { useMemo, useState } from 'react';
import { ArrowDownUp, ArrowRight, HelpCircle, Search, Network } from 'lucide-react';
import {
  AssociationRule,
  RuleSortField,
  SortDirection,
} from '../types/apriori';

interface RulesRankingSectionProps {
  rules: AssociationRule[];
  onSelectRuleForGraph: (ruleId: string) => void;
  onRelaxThresholds: () => void;
  selectedRuleId: string | null;
}

const METRIC_GUIDE = [
  {
    name: 'Soporte (Support)',
    formula: 'Frecuencia conjunta / Total cestas',
    plain:
      'Mide qué porcentaje de todas las ventas incluye ambos productos a la vez. Indica el volumen real del patrón.',
  },
  {
    name: 'Confianza (Confidence)',
    formula: 'Cestas con A y B / Cestas con A',
    plain:
      'Si el cliente ya lleva el antecedente (A), indica la probabilidad (%) de que también agregue el consecuente (B).',
  },
  {
    name: 'Lift (Elevación)',
    formula: 'Confianza / Soporte de B',
    plain:
      'Evalúa cuántas veces más probable es la compra conjunta frente a la casualidad. Mayor a 1.0x significa atracción real.',
  },
  {
    name: 'Cobertura y Conteo',
    formula: 'Soporte(A) · N° de tickets',
    plain:
      'La cobertura muestra cuántas cestas activan la regla; el conteo es el número exacto de tickets donde ocurrió.',
  },
];

export const RulesRankingSection: React.FC<RulesRankingSectionProps> = ({
  rules,
  onSelectRuleForGraph,
  onRelaxThresholds,
  selectedRuleId,
}) => {
  const [sortField, setSortField] = useState<RuleSortField>('lift');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [showGuide, setShowGuide] = useState(true);

  const handleSort = (field: RuleSortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? rules.filter(
          (r) =>
            r.id.toLowerCase().includes(q) ||
            r.antecedent.some((item) => item.toLowerCase().includes(q)) ||
            r.consequent.some((item) => item.toLowerCase().includes(q))
        )
      : [...rules];

    list.sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortDir === 'desc' ? -diff : diff;
    });

    return list;
  }, [rules, searchQuery, sortField, sortDir]);

  const liftLabel = (lift: number) => {
    if (lift >= 2.5) return { text: 'Muy alto', cls: 'text-emerald-700' };
    if (lift >= 1.5) return { text: 'Alto', cls: 'text-blue-700' };
    return { text: 'Moderado', cls: 'text-slate-600' };
  };

  return (
    <section
      id="paso-4"
      className="bg-white border border-slate-200 rounded-xl p-6"
      aria-labelledby="paso-4-titulo"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Paso 04</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{rules.length} reglas activas</span>
          </div>
          <h2 id="paso-4-titulo" className="text-xl font-semibold text-slate-900 mt-1">
            Cálculo de Métricas y Ranking de Reglas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar por producto o ID..."
              aria-label="Filtrar reglas por producto o ID"
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 w-52"
            />
          </div>

          {/* Sort segmented control */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Ordenar reglas por métrica"
          >
            {(
              [
                { field: 'lift', label: 'Lift' },
                { field: 'confidence', label: 'Confianza' },
                { field: 'support', label: 'Soporte' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.field}
                type="button"
                onClick={() => handleSort(opt.field)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortField === opt.field
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
                {sortField === opt.field && (
                  <ArrowDownUp className="w-3 h-3 text-blue-700" />
                )}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            <span>{showGuide ? 'Ocultar guía' : 'Guía de métricas'}</span>
          </button>
        </div>
      </div>

      {/* Plain-Spanish Metric Explanation Cards */}
      {showGuide && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 py-5 border-b border-slate-100">
          {METRIC_GUIDE.map((m) => (
            <div key={m.name} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900">{m.name}</h3>
              </div>
              <p className="font-mono text-[11px] text-blue-700">{m.formula}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{m.plain}</p>
            </div>
          ))}
        </div>
      )}

      {/* Rules Table */}
      {rules.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            Ninguna regla cumple los umbrales actuales de Soporte, Confianza y Lift.
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Reduce ligeramente el Soporte mínimo o la Confianza mínima para descubrir más asociaciones.
          </p>
          <button
            type="button"
            onClick={onRelaxThresholds}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ajustar umbrales automáticamente
          </button>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No hay reglas que coincidan con "{searchQuery}".
        </div>
      ) : (
        <div className="pt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-3 whitespace-nowrap">ID</th>
                <th className="py-2.5 px-3 min-w-[200px]">
                  <span title="Productos que el cliente ya colocó en su cesta">
                    Antecedente (LHS) · Si compra...
                  </span>
                </th>
                <th className="py-2.5 px-1 text-center w-6" aria-hidden="true" />
                <th className="py-2.5 px-3 min-w-[180px]">
                  <span title="Productos recomendados que suele adquirir junto al antecedente">
                    Consecuente (RHS) · También compra
                  </span>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('support')}
                    title="Porcentaje del total de transacciones que contienen LHS y RHS juntos"
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Soporte</span>
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('confidence')}
                    title="Probabilidad de comprar RHS dado que ya compró LHS"
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Confianza</span>
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('lift')}
                    title="Multiplicador de afinidad respecto a compras independientes"
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Lift</span>
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('coverage')}
                    title="Porcentaje de transacciones que contienen el antecedente (LHS)"
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Cobertura</span>
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('count')}
                    title="Número absoluto de transacciones donde ocurre la regla"
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Conteo</span>
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Grafo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredAndSorted.slice(0, 50).map((rule) => {
                const liftInfo = liftLabel(rule.lift);
                const isSelected = selectedRuleId === rule.id;
                return (
                  <tr
                    key={rule.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap">
                      {rule.id}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {rule.antecedent.join(' + ')}
                    </td>
                    <td className="py-2.5 px-1 text-slate-400 text-center">
                      <ArrowRight className="w-3.5 h-3.5 inline" />
                    </td>
                    <td className="py-2.5 px-3 font-medium text-blue-800">
                      {rule.consequent.join(' + ')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {(rule.support * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {(rule.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <span className={`font-mono tabular-nums font-semibold ${liftInfo.cls}`}>
                        {rule.lift.toFixed(2)}x
                      </span>
                      <span className="text-[11px] text-slate-400 ml-1.5">
                        {liftInfo.text}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {(rule.coverage * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {rule.count}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectRuleForGraph(rule.id)}
                        title={`Resaltar ${rule.id} en el grafo de red`}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                      >
                        <Network className="w-3 h-3" />
                        <span>Ver</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredAndSorted.length > 50 && (
            <p className="text-[11px] text-slate-500 pt-3 px-3">
              Mostrando las primeras 50 de {filteredAndSorted.length} reglas. Usa el exportador CSV/PDF para descargar el listado completo.
            </p>
          )}
        </div>
      )}
    </section>
  );
};
