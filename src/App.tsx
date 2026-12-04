import { useMemo, useState } from 'react';
import {
  AprioriParams,
  SectorId,
  Transaction,
} from './types/apriori';
import { buildDatasetSummary, runApriori } from './engine/apriori';
import { generateSyntheticTransactions, SECTORS } from './engine/syntheticData';
import { generateExecutiveRecommendations } from './engine/recommendations';
import { exportAnalysisToPDF } from './engine/exporters';
import { DataConfigPanel } from './components/DataConfigPanel';
import { AprioriControlsPanel } from './components/AprioriControlsPanel';
import { TransactionPreviewSection } from './components/TransactionPreviewSection';
import { RulesRankingSection } from './components/RulesRankingSection';
import { RulesGraphSection } from './components/RulesGraphSection';
import { ExecutiveDecisionsSection } from './components/ExecutiveDecisionsSection';

const DEFAULT_PARAMS: AprioriParams = {
  minSupport: 0.06,
  minConfidence: 0.45,
  minLift: 1.2,
  removeRedundant: true,
};

export default function App() {
  const [dataMode, setDataMode] = useState<'synthetic' | 'upload'>('synthetic');
  const [sector, setSector] = useState<SectorId>('supermercado');
  const [txCount, setTxCount] = useState<number>(250);
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    generateSyntheticTransactions('supermercado', 250)
  );
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);

  const [params, setParams] = useState<AprioriParams>(DEFAULT_PARAMS);
  const [graphFilter, setGraphFilter] = useState<string>('all');

  const summary = useMemo(() => buildDatasetSummary(transactions), [transactions]);

  const aprioriResult = useMemo(
    () => runApriori(transactions, params),
    [transactions, params]
  );

  const { topRules, recommendations } = useMemo(
    () => generateExecutiveRecommendations(aprioriResult.rules, summary, sector),
    [aprioriResult.rules, summary, sector]
  );

  const handleGenerateSynthetic = (
    nextSector: Exclude<SectorId, 'personalizado'>,
    count: number
  ) => {
    setSector(nextSector);
    setTxCount(count);
    setTransactions(generateSyntheticTransactions(nextSector, count));
    setLoadedFileName(null);
    setParseWarnings([]);
    setGraphFilter('all');
  };

  const handleFileLoaded = (
    parsedTransactions: Transaction[],
    fileName: string,
    warnings: string[]
  ) => {
    setSector('personalizado');
    setTransactions(parsedTransactions);
    setLoadedFileName(fileName);
    setParseWarnings(warnings);
    setGraphFilter('all');

    // Auto-calibrate support if dataset is small so rules remain discoverable
    if (parsedTransactions.length < 30 && params.minSupport > 0.1) {
      setParams((prev) => ({ ...prev, minSupport: 0.08, minConfidence: 0.4 }));
    }
  };

  const handleRelaxThresholds = () => {
    setParams((prev) => ({
      ...prev,
      minSupport: Math.max(0.02, Number((prev.minSupport * 0.5).toFixed(2))),
      minConfidence: Math.max(0.25, Number((prev.minConfidence - 0.15).toFixed(2))),
      minLift: 1.0,
    }));
  };

  const handleSelectRuleForGraph = (ruleId: string) => {
    setGraphFilter(`rule:${ruleId}`);
    const graphEl = document.getElementById('paso-5');
    if (graphEl) {
      graphEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const selectedRuleId = graphFilter.startsWith('rule:') ? graphFilter.slice(5) : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Apriori Studio
          </a>

          <nav
            aria-label="Navegación del flujo analítico"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#paso-1"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Datos
            </a>
            <a
              href="#paso-2"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Base Transaccional
            </a>
            <a
              href="#paso-4"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Ranking
            </a>
            <a
              href="#paso-5"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Grafo
            </a>
            <a
              href="#paso-6"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Decisiones
            </a>
          </nav>

          <button
            type="button"
            disabled={aprioriResult.rules.length === 0}
            onClick={() =>
              exportAnalysisToPDF(
                aprioriResult.rules,
                recommendations,
                summary,
                params,
                SECTORS[sector].name
              )
            }
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Exportar PDF
          </button>
        </div>
      </header>

      {/* Main Analytical Workspace */}
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 max-w-3xl">
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Sistema de Recomendación mediante Reglas de Asociación Apriori
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            Carga datos transaccionales o genera escenarios por sector económico, calibra los umbrales de Soporte, Confianza y Lift, explora el grafo de afinidad y traduce los hallazgos en decisiones gerenciales.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-6 items-start">
          {/* Left Control Rail: Step 1 & Step 3 */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <DataConfigPanel
              activeMode={dataMode}
              onModeChange={setDataMode}
              sector={sector}
              txCount={txCount}
              onGenerateSynthetic={handleGenerateSynthetic}
              onFileLoaded={handleFileLoaded}
              loadedFileName={loadedFileName}
              parseWarnings={parseWarnings}
            />

            <AprioriControlsPanel
              params={params}
              onChange={setParams}
              onReset={() => setParams(DEFAULT_PARAMS)}
              rulesCount={aprioriResult.rules.length}
              rawRulesCount={aprioriResult.rawRulesCount}
              truncated={aprioriResult.truncated}
            />
          </aside>

          {/* Right Main Analytical Canvas: Step 2, Step 4, Step 5, Step 6 */}
          <div className="space-y-6 min-w-0">
            <TransactionPreviewSection
              transactions={transactions}
              summary={summary}
              rulesCount={aprioriResult.rules.length}
              sector={sector}
            />

            <RulesRankingSection
              rules={aprioriResult.rules}
              onSelectRuleForGraph={handleSelectRuleForGraph}
              onRelaxThresholds={handleRelaxThresholds}
              selectedRuleId={selectedRuleId}
            />

            <RulesGraphSection
              rules={aprioriResult.rules}
              itemFrequencies={summary.itemFrequencies}
              filterValue={graphFilter}
              onFilterChange={setGraphFilter}
            />

            <ExecutiveDecisionsSection
              topRules={topRules}
              allRules={aprioriResult.rules}
              recommendations={recommendations}
              summary={summary}
              params={params}
              sector={sector}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Apriori Studio · Analítica de Cesta de Mercado y Reglas de Asociación</span>
          <span className="font-mono tabular-nums">
            {summary.totalTransactions} transacciones procesadas · {aprioriResult.frequentItemsetsCount} conjuntos frecuentes
          </span>
        </div>
      </footer>
    </div>
  );
}
