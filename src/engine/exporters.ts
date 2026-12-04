import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AprioriParams,
  AssociationRule,
  BusinessRecommendation,
  DatasetSummary,
} from '../types/apriori';

function escapeCsv(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAnalysisToCSV(
  rules: AssociationRule[],
  recommendations: BusinessRecommendation[],
  summary: DatasetSummary,
  sectorName: string
): void {
  const lines: string[] = [];

  lines.push('REPORTE DE REGLAS DE ASOCIACION (ALGORITMO APRIORI)');
  lines.push(`Sector,${escapeCsv(sectorName)}`);
  lines.push(`Total Transacciones,${summary.totalTransactions}`);
  lines.push(`Productos Unicos,${summary.uniqueItemsCount}`);
  lines.push('');

  lines.push(
    'ID Regla,Antecedente (LHS),Consecuente (RHS),Soporte (%),Confianza (%),Lift,Cobertura (%),Conteo'
  );
  for (const r of rules) {
    lines.push(
      [
        r.id,
        escapeCsv(r.antecedent.join(' + ')),
        escapeCsv(r.consequent.join(' + ')),
        (r.support * 100).toFixed(2),
        (r.confidence * 100).toFixed(2),
        r.lift.toFixed(3),
        (r.coverage * 100).toFixed(2),
        r.count,
      ].join(',')
    );
  }

  lines.push('');
  lines.push('RECOMENDACIONES GERENCIALES');
  lines.push('Area,Titulo,Fundamento,Acciones,Reglas Referenciadas');
  for (const rec of recommendations) {
    lines.push(
      [
        escapeCsv(rec.areaLabel),
        escapeCsv(rec.title),
        escapeCsv(rec.rationale),
        escapeCsv(rec.actions.join(' | ')),
        escapeCsv(rec.referencedRules.join(', ')),
      ].join(',')
    );
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `apriori_reporte_${sectorName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAnalysisToPDF(
  rules: AssociationRule[],
  recommendations: BusinessRecommendation[],
  summary: DatasetSummary,
  params: AprioriParams,
  sectorName: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Apriori Studio - Reporte Ejecutivo de Asociacion', 14, 13);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Sector: ${sectorName}  |  Transacciones: ${summary.totalTransactions}  |  Productos unicos: ${summary.uniqueItemsCount}`,
    14,
    21
  );

  // Parameters summary
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Parametros del Algoritmo Apriori', 14, 37);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Soporte minimo: ${(params.minSupport * 100).toFixed(1)}%   |   Confianza minima: ${(params.minConfidence * 100).toFixed(0)}%   |   Lift minimo: ${params.minLift.toFixed(1)}x   |   Filtro redundancia: ${params.removeRedundant ? 'Activo' : 'Inactivo'}   |   Reglas obtenidas: ${rules.length}`,
    14,
    43
  );

  // Rules table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Ranking de Reglas de Asociacion (Top 20)', 14, 52);

  const tableRows = rules.slice(0, 20).map((r) => [
    r.id,
    r.antecedent.join(' + '),
    r.consequent.join(' + '),
    `${(r.support * 100).toFixed(1)}%`,
    `${(r.confidence * 100).toFixed(1)}%`,
    `${r.lift.toFixed(2)}x`,
    `${(r.coverage * 100).toFixed(1)}%`,
    String(r.count),
  ]);

  autoTable(doc, {
    startY: 55,
    head: [['ID', 'Antecedente (LHS)', 'Consecuente (RHS)', 'Soporte', 'Confianza', 'Lift', 'Cobertura', 'Conteo']],
    body: tableRows,
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  // Executive recommendations
  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  let y = finalY + 10;
  if (y > 240) {
    doc.addPage();
    y = 18;
  }

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Modulo de Toma de Decisiones Gerenciales', 14, y);
  y += 6;

  const recRows = recommendations.map((rec) => [
    rec.areaLabel,
    `${rec.title}\n${rec.rationale}`,
    rec.actions.map((a) => `- ${a}`).join('\n'),
    rec.referencedRules.join(', '),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Area Estrategica', 'Diagnostico', 'Acciones Recomendadas', 'Reglas']],
    body: recRows,
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [15, 23, 42], overflow: 'linebreak' },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold' },
      1: { cellWidth: 58 },
      2: { cellWidth: 72 },
      3: { cellWidth: 18 },
    },
    margin: { left: 14, right: 14 },
  });

  doc.save(`apriori_ejecutivo_${sectorName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`);
}
