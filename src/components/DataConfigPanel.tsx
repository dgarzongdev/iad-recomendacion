import React, { useRef, useState } from 'react';
import { Upload, Database, RefreshCw, FileSpreadsheet, AlertCircle, Download } from 'lucide-react';
import { DataInputFormat, FileDelimiter, SectorId } from '../types/apriori';
import { SECTORS } from '../engine/syntheticData';
import { parseTransactionFile } from '../engine/fileParser';
import { Transaction } from '../types/apriori';

interface DataConfigPanelProps {
  activeMode: 'synthetic' | 'upload';
  onModeChange: (mode: 'synthetic' | 'upload') => void;
  sector: SectorId;
  txCount: number;
  onGenerateSynthetic: (sector: Exclude<SectorId, 'personalizado'>, count: number) => void;
  onFileLoaded: (transactions: Transaction[], fileName: string, warnings: string[]) => void;
  loadedFileName: string | null;
  parseWarnings: string[];
}

const SECTOR_OPTIONS: Exclude<SectorId, 'personalizado'>[] = [
  'supermercado',
  'telecomunicaciones',
  'farmacia',
  'tecnologia',
  'restaurante',
  'ferreteria',
];

export const DataConfigPanel: React.FC<DataConfigPanelProps> = ({
  activeMode,
  onModeChange,
  sector,
  txCount,
  onGenerateSynthetic,
  onFileLoaded,
  loadedFileName,
  parseWarnings,
}) => {
  const [selectedSector, setSelectedSector] = useState<Exclude<SectorId, 'personalizado'>>(
    sector === 'personalizado' ? 'supermercado' : sector
  );
  const [simCount, setSimCount] = useState<number>(txCount);
  const [delimiter, setDelimiter] = useState<FileDelimiter>(',');
  const [inputFormat, setInputFormat] = useState<DataInputFormat>('basket_row');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSectorChange = (newSector: Exclude<SectorId, 'personalizado'>) => {
    setSelectedSector(newSector);
    onGenerateSynthetic(newSector, simCount);
  };

  const handleCountChange = (val: number) => {
    const clamped = Math.max(20, Math.min(1000, val));
    setSimCount(clamped);
  };

  const processFile = async (file: File) => {
    setUploadError(null);
    setIsParsing(true);
    try {
      const result = await parseTransactionFile(file, {
        delimiter,
        format: inputFormat,
      });
      onFileLoaded(result.transactions, result.fileName, result.warnings);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error al leer el archivo.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDownloadSample = () => {
    const sep = delimiter;
    const content =
      inputFormat === 'basket_row'
        ? [
            ['Leche', 'Huevos', 'Pan', 'Mantequilla'].join(sep),
            ['Cafe', 'Azucar', 'Leche'].join(sep),
            ['Pan', 'Mantequilla', 'Mermelada'].join(sep),
            ['Pasta', 'Salsa de Tomate', 'Queso Parmesano'].join(sep),
            ['Cerveza', 'Papas Fritas', 'Guacamole'].join(sep),
            ['Leche', 'Pan', 'Huevos', 'Cafe'].join(sep),
          ].join('\n')
        : [
            ['ID_Transaccion', 'Producto'].join(sep),
            ['T001', 'Leche'].join(sep),
            ['T001', 'Huevos'].join(sep),
            ['T001', 'Pan'].join(sep),
            ['T002', 'Cafe'].join(sep),
            ['T002', 'Azucar'].join(sep),
            ['T003', 'Pan'].join(sep),
            ['T003', 'Mantequilla'].join(sep),
          ].join('\n');

    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ejemplo_${inputFormat}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="paso-1"
      className="bg-white border border-slate-200 rounded-xl p-5"
      aria-labelledby="paso-1-titulo"
    >
      <div className="mb-4">
        <p className="text-xs font-medium text-slate-500">Paso 01</p>
        <h2 id="paso-1-titulo" className="text-base font-semibold text-slate-900 mt-0.5">
          Configuración de Datos
        </h2>
      </div>

      {/* Mode Switcher */}
      <div
        className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-5"
        role="tablist"
        aria-label="Fuente de datos"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'synthetic'}
          onClick={() => onModeChange('synthetic')}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeMode === 'synthetic'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span>Data Sintética</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'upload'}
          onClick={() => onModeChange('upload')}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeMode === 'upload'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>Subir Archivo</span>
        </button>
      </div>

      {activeMode === 'synthetic' ? (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="sector-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Sector económico
            </label>
            <select
              id="sector-select"
              value={selectedSector}
              onChange={(e) =>
                handleSectorChange(e.target.value as Exclude<SectorId, 'personalizado'>)
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              {SECTOR_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {SECTORS[opt].name}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {SECTORS[selectedSector].description}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="tx-count-slider"
                className="text-xs font-medium text-slate-700"
              >
                Transacciones a simular
              </label>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {simCount}
              </span>
            </div>
            <input
              id="tx-count-slider"
              type="range"
              min={20}
              max={1000}
              step={10}
              value={simCount}
              onChange={(e) => handleCountChange(Number(e.target.value))}
              className="w-full apriori-slider"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>20</span>
              <span>500</span>
              <span>1,000</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGenerateSynthetic(selectedSector, simCount)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Generar base transaccional</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="format-select"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Estructura de los datos
            </label>
            <select
              id="format-select"
              value={inputFormat}
              onChange={(e) => setInputFormat(e.target.value as DataInputFormat)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="basket_row">Una transacción por fila (ítems separados)</option>
              <option value="tx_item_pair">ID de Transacción + Ítem (2 columnas)</option>
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Delimitador (CSV / TXT)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { val: ',', label: 'Coma (,)' },
                  { val: ';', label: 'Punto y coma (;)' },
                  { val: '\t', label: 'Tabulación' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setDelimiter(opt.val)}
                  className={`px-2 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    delimiter === opt.val
                      ? 'border-blue-700 bg-blue-50 text-blue-800 font-medium'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-blue-600 bg-blue-50'
                : 'border-slate-300 hover:border-slate-400 bg-slate-50/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,.xlsx,.xls,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processFile(file);
                e.target.value = '';
              }}
            />
            <FileSpreadsheet className="w-6 h-6 text-slate-500 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-800">
              {isParsing
                ? 'Procesando archivo...'
                : 'Arrastra un archivo o haz clic para seleccionar'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Formatos aceptados: .csv · .txt · .xlsx · .json
            </p>
          </div>

          {loadedFileName && (
            <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              Archivo activo: <span className="font-medium text-slate-900">{loadedFileName}</span>
            </div>
          )}

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {parseWarnings.length > 0 && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-1">
              {parseWarnings.map((w, idx) => (
                <p key={idx}>{w}</p>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadSample}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Descargar plantilla de ejemplo</span>
          </button>
        </div>
      )}
    </section>
  );
};
