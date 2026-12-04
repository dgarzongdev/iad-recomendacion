import React from 'react';
import {
  FileSpreadsheet,
  FileText,
  Package,
  MapPin,
  Lightbulb,
  ShoppingCart,
  Archive,
} from 'lucide-react';
import {
  AprioriParams,
  AssociationRule,
  BusinessRecommendation,
  DatasetSummary,
  RecommendationArea,
  SectorId,
} from '../types/apriori';
import { SECTORS } from '../engine/syntheticData';
import { exportAnalysisToCSV, exportAnalysisToPDF } from '../engine/exporters';

interface ExecutiveDecisionsSectionProps {
  topRules: AssociationRule[];
  allRules: AssociationRule[];
  recommendations: BusinessRecommendation[];
  summary: DatasetSummary;
  params: AprioriParams;
  sector: SectorId;
}

const AREA_ICONS: Record<RecommendationArea, React.ComponentType<{ className?: string }>> = {
  oferta: Package,
  ubicacion: MapPin,
  innovacion: Lightbulb,
  cross_selling: ShoppingCart,
  inventario: Archive,
};

export const ExecutiveDecisionsSection: React.FC<ExecutiveDecisionsSectionProps> = ({
  topRules,
  allRules,
  recommendations,
  summary,
  params,
  sector,
}) => {
  const sectorName = SECTORS[sector].name;

  return (
    <section
      id="paso-6"
      className="bg-white border border-slate-200 rounded-xl p-6"
      aria-labelledby="paso-6-titulo"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Paso 06</span>
            <span aria-hidden="true">·</span>
            <span>Sector: {sectorName}</span>
          </div>
          <h2 id="paso-6-titulo" className="text-xl font-semibold text-slate-900 mt-1">
            Módulo de Toma de Decisiones Gerenciales
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Traducción ejecutiva del Top 5 de reglas con mayor Lift y Confianza hacia estrategias comerciales accionables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={allRules.length === 0}
            onClick={() =>
              exportAnalysisToCSV(allRules, recommendations, summary, sectorName)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-600" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            disabled={allRules.length === 0}
            onClick={() =>
              exportAnalysisToPDF(allRules, recommendations, summary, params, sectorName)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Exportar Reporte PDF</span>
          </button>
        </div>
      </div>

      {recommendations.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500">
          Genera al menos una regla válida en los pasos anteriores para obtener el plan de acción gerencial.
        </div>
      ) : (
        <div className="space-y-8 pt-6">
          {/* Quantitative Evidence Strip: Top 5 Rules */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-3">
              Evidencia cuantitativa base (Top {topRules.length} reglas por Lift y Confianza)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
              {topRules.map((rule) => (
                <div
                  key={rule.id}
                  className="border border-slate-200 rounded-lg p-3 bg-slate-50/60 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1">
                      <span className="font-semibold text-slate-800">{rule.id}</span>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        Lift {rule.lift.toFixed(2)}x
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 leading-snug">
                      {rule.antecedent.join(' + ')} → {rule.consequent.join(' + ')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 tabular-nums pt-2 border-t border-slate-200/70">
                    <span>Conf: {(rule.confidence * 100).toFixed(0)}%</span>
                    <span>Sop: {(rule.support * 100).toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Strategic Recommendation Pillars */}
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {recommendations.map((rec) => {
              const Icon = AREA_ICONS[rec.area];
              return (
                <article key={rec.area} className="p-5 sm:p-6 bg-white">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{rec.areaLabel}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {rec.title}
                      </h3>
                      <p className="text-xs font-mono text-slate-500">
                        Basado en: {rec.referencedRules.join(' · ')}
                      </p>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {rec.rationale}
                      </p>
                      <ul className="space-y-2">
                        {rec.actions.map((action, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 leading-relaxed"
                          >
                            <span className="font-mono text-xs font-semibold text-blue-700 mt-0.5 shrink-0">
                              0{idx + 1}.
                            </span>
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
