import React, { useState } from 'react';
import { DatasetSummary, SectorId, Transaction } from '../types/apriori';
import { SECTORS } from '../engine/syntheticData';

interface TransactionPreviewSectionProps {
  transactions: Transaction[];
  summary: DatasetSummary;
  rulesCount: number;
  sector: SectorId;
}

export const TransactionPreviewSection: React.FC<TransactionPreviewSectionProps> = ({
  transactions,
  summary,
  rulesCount,
  sector,
}) => {
  const [viewMode, setViewMode] = useState<'basket' | 'onehot'>('basket');
  const firstFive = transactions.slice(0, 5);
  const matrixColumns = summary.allItems.slice(0, 8);

  return (
    <section
      id="paso-2"
      className="bg-white border border-slate-200 rounded-xl p-6"
      aria-labelledby="paso-2-titulo"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Paso 02</span>
            <span aria-hidden="true">·</span>
            <span>{SECTORS[sector].name}</span>
          </div>
          <h2 id="paso-2-titulo" className="text-xl font-semibold text-slate-900 mt-1">
            Preparación de la Base Transaccional y Vista Previa
          </h2>
        </div>

        {/* Toggle between Basket List and One-Hot Encoding Matrix */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          role="tablist"
          aria-label="Formato de vista previa"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'basket'}
            onClick={() => setViewMode('basket')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'basket'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cesta de Mercado
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'onehot'}
            onClick={() => setViewMode('onehot')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'onehot'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Matriz One-Hot Encoding
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-5 border-b border-slate-100">
        <div>
          <p className="text-xs text-slate-500">Total de transacciones</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {summary.totalTransactions.toLocaleString('es-ES')}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Productos únicos</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {summary.uniqueItemsCount.toLocaleString('es-ES')}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Ítems por transacción</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {summary.averageBasketSize.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Reglas descubiertas</p>
          <p className="font-mono text-2xl font-semibold text-blue-700 tabular-nums mt-1">
            {rulesCount.toLocaleString('es-ES')}
          </p>
        </div>
      </div>

      {/* Main Content Split: First 5 Transactions Table + Top 5 Frequent Items */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 pt-6">
        <div className="xl:col-span-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Primeras 5 transacciones ({viewMode === 'basket' ? 'formato cesta' : 'codificación binaria 0/1'})
            </h3>
            {viewMode === 'onehot' && summary.uniqueItemsCount > 8 && (
              <span className="text-xs text-slate-500">
                Mostrando los 8 ítems principales de {summary.uniqueItemsCount}
              </span>
            )}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            {viewMode === 'basket' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="py-2.5 px-3.5 whitespace-nowrap">ID Transacción</th>
                    <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Ítems</th>
                    <th className="py-2.5 px-3.5">Lista de productos adquiridos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {firstFive.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3.5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600 text-right tabular-nums whitespace-nowrap">
                        {tx.items.length}
                      </td>
                      <td className="py-2.5 px-3.5 text-xs text-slate-700 leading-relaxed">
                        {tx.items.join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
                    <th className="py-2.5 px-3 whitespace-nowrap">ID</th>
                    {matrixColumns.map((col) => (
                      <th
                        key={col}
                        className="py-2.5 px-2.5 text-center max-w-[110px] truncate"
                        title={col}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {firstFive.map((tx) => {
                    const set = new Set(tx.items);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                          {tx.id}
                        </td>
                        {matrixColumns.map((col) => {
                          const present = set.has(col);
                          return (
                            <td
                              key={col}
                              className={`py-2.5 px-2.5 text-center font-mono tabular-nums ${
                                present
                                  ? 'font-semibold text-blue-700 bg-blue-50/60'
                                  : 'text-slate-300'
                              }`}
                            >
                              {present ? '1' : '0'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Top 5 Most Frequent Items */}
        <div className="xl:col-span-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Top 5 ítems más frecuentes
          </h3>
          <div className="space-y-3.5">
            {summary.top5Items.map((entry, idx) => {
              const pct = entry.support * 100;
              return (
                <div key={entry.item}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                    <span className="font-medium text-slate-800 truncate">
                      {idx + 1}. {entry.item}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                      {entry.count} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {summary.top5Items.length === 0 && (
              <p className="text-xs text-slate-500">Sin datos disponibles.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
