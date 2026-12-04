import {
  AssociationRule,
  BusinessRecommendation,
  DatasetSummary,
  SectorId,
} from '../types/apriori';
import { SECTORS } from './syntheticData';

function formatList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

function pct(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}

export function getTopRulesForDecisions(rules: AssociationRule[], limit = 5): AssociationRule[] {
  if (rules.length === 0) return [];
  // Prioritize rules with highest Lift and Confidence combined
  const sorted = [...rules].sort((a, b) => {
    const scoreA = a.lift * 0.65 + a.confidence * 2.5;
    const scoreB = b.lift * 0.65 + b.confidence * 2.5;
    return scoreB - scoreA || b.lift - a.lift || b.confidence - a.confidence;
  });
  return sorted.slice(0, limit);
}

export function generateExecutiveRecommendations(
  rules: AssociationRule[],
  summary: DatasetSummary,
  sectorId: SectorId
): { topRules: AssociationRule[]; recommendations: BusinessRecommendation[] } {
  const topRules = getTopRulesForDecisions(rules, 5);
  if (topRules.length === 0) {
    return { topRules: [], recommendations: [] };
  }

  const sector = SECTORS[sectorId];
  const r1 = topRules[0];
  const r2 = topRules[1] ?? r1;
  const r3 = topRules[2] ?? r1;
  const r4 = topRules[3] ?? r2;
  const r5 = topRules[4] ?? r3;

  const r1LHS = formatList(r1.antecedent);
  const r1RHS = formatList(r1.consequent);
  const r2LHS = formatList(r2.antecedent);
  const r2RHS = formatList(r2.consequent);
  const r3LHS = formatList(r3.antecedent);
  const r3RHS = formatList(r3.consequent);
  const r4LHS = formatList(r4.antecedent);
  const r4RHS = formatList(r4.consequent);

  const anchorItem = summary.top5Items[0]?.item ?? r1.antecedent[0];
  const anchorPct = summary.top5Items[0] ? pct(summary.top5Items[0].support) : pct(r1.coverage);
  const secondAnchor = summary.top5Items[1]?.item ?? r2.antecedent[0];

  const slowItem1 =
    summary.slowItems[0]?.item ??
    r5.consequent[0];
  const slowPct1 = summary.slowItems[0]
    ? pct(summary.slowItems[0].support)
    : pct(r5.consequentSupport);
  const slowItem2 = summary.slowItems[1]?.item ?? r4.consequent[0];

  // Sector-specific domain phrasing
  const layoutContext = (() => {
    switch (sectorId) {
      case 'supermercado':
        return {
          near: `Ubica ${r1RHS} en exhibidores laterales junto a ${r1LHS} para capturar la compra impulsiva inmediata.`,
          far: `Evalúa separar estratégicamente ${r2LHS} y ${r2RHS} en pasillos opuestos con señalización cruzada para incrementar el recorrido por zonas de mayor margen.`,
        };
      case 'telecomunicaciones':
        return {
          near: `Agrupa ${r1RHS} directamente dentro del flujo de contratación de ${r1LHS} como módulo preseleccionado en el configurador.`,
          far: `Presenta ${r2RHS} en una pantalla intermedia del recorrido de autogestión tras confirmar ${r2LHS} para exponer servicios de valor agregado.`,
        };
      case 'farmacia':
        return {
          near: `Coloca ${r1RHS} en la misma bahía o anaquel adyacente a ${r1LHS} para facilitar la solución integral al paciente.`,
          far: `Sitúa categorías complementarias como ${r2RHS} camino a la zona de caja desde el área de ${r2LHS} para estimular el descubrimiento en tienda.`,
        };
      case 'tecnologia':
        return {
          near: `Integra ${r1RHS} en el bloque superior "Frecuentemente comprados juntos" dentro de la ficha de ${r1LHS}.`,
          far: `Posiciona ${r2RHS} dentro de una colección curada en el paso de configuración previa al carrito para aumentar páginas vistas por sesión.`,
        };
      case 'restaurante':
        return {
          near: `Destaca ${r1RHS} en el mismo recuadro visual de la carta junto a ${r1LHS} como acompañamiento sugerido.`,
          far: `Promociona ${r2RHS} en la barra de entrega o pantalla de confirmación después de ordenar ${r2LHS} para elevar el ticket sin saturar la orden inicial.`,
        };
      case 'ferreteria':
        return {
          near: `Exhibe ${r1RHS} en gancheras frontales directamente debajo o al costado de ${r1LHS} para evitar olvidos en obra.`,
          far: `Ubica insumos complementarios de ${r2RHS} en una isla intermedia entre el pasillo de ${r2LHS} y cajas para impulsar la venta de consumibles.`,
        };
      default:
        return {
          near: `Coloca ${r1RHS} en contacto visual directo con ${r1LHS} en ${sector.channelTerm}.`,
          far: `Separa estratégicamente ${r2LHS} y ${r2RHS} con señalética conectora para extender el recorrido del cliente.`,
        };
    }
  })();

  const innovationIdea = (() => {
    switch (sectorId) {
      case 'supermercado':
        return `Desarrollar una línea de kits listos para preparar o presentaciones co-empacadas que integren ${r3LHS} + ${r3RHS} bajo marca propia.`;
      case 'telecomunicaciones':
        return `Diseñar un plan convergente todo-en-uno ("Pack Conectividad Total") que fusione ${r3LHS} con ${r3RHS} en una sola factura mensual simplificada.`;
      case 'farmacia':
        return `Crear un estuche terapéutico o protocolo de cuidado estacional que reúna ${r3LHS} y ${r3RHS} con dosificación guiada.`;
      case 'tecnologia':
        return `Lanzar un "Workspace Kit" preconfigurado y certificado en compatibilidad que incluya ${r3LHS} junto a ${r3RHS}.`;
      case 'restaurante':
        return `Introducir una nueva receta o menú degustación estacional inspirado en la afinidad demostrada entre ${r3LHS} y ${r3RHS}.`;
      case 'ferreteria':
        return `Comercializar un maletín "Proyecto Llave en Mano" que integre ${r3LHS} con ${r3RHS} y guía rápida de instalación.`;
      default:
        return `Crear una nueva solución o servicio empaquetado que resuelva en un solo paso la necesidad conjunta entre ${r3LHS} y ${r3RHS}.`;
    }
  })();

  const recommendations: BusinessRecommendation[] = [
    {
      area: 'oferta',
      areaLabel: '1. Oferta de Productos (Bundles)',
      title: `Paquete promocional "${r1LHS} + ${r1RHS}"`,
      rationale: `La regla ${r1.id} muestra un Lift de ${r1.lift.toFixed(2)}x y una confianza de ${pct(r1.confidence)}: quienes adquieren ${r1LHS} tienen alta probabilidad de sumar ${r1RHS}.`,
      actions: [
        `Crear un combo con descuento escalonado (8%–12%) al llevar ${r1LHS} junto con ${r1RHS}.`,
        `Estructurar un segundo paquete de nivel medio combinando ${r2LHS} y ${r2RHS} (Lift ${r2.lift.toFixed(2)}x, ${r2.count} transacciones conjuntas).`,
      ],
      referencedRules: [r1.id, ...(r2 !== r1 ? [r2.id] : [])],
    },
    {
      area: 'ubicacion',
      areaLabel: '2. Ubicación (Layout Estratégico)',
      title: `Arquitectura de proximidad y recorrido en ${sector.storeTerm}`,
      rationale: `Aprovecha el tráfico natural de las asociaciones ${r1.id} (soporte ${pct(r1.support)}) y ${r2.id} para equilibrar conversión inmediata y exploración.`,
      actions: [layoutContext.near, layoutContext.far],
      referencedRules: [r1.id, ...(r2 !== r1 ? [r2.id] : [])],
    },
    {
      area: 'innovacion',
      areaLabel: '3. Innovaciones de Portafolio',
      title: `Nuevo concepto conjunto basado en ${r3LHS} y ${r3RHS}`,
      rationale: `La co-ocurrencia sistemática en ${r3.id} (Confianza ${pct(r3.confidence)}, Lift ${r3.lift.toFixed(2)}x) revela una necesidad latente que hoy el cliente resuelve comprando ítems por separado.`,
      actions: [
        innovationIdea,
        `Validar con una edición piloto de 60 días midiendo la tasa de adopción frente a la compra individual de ${r3LHS}.`,
      ],
      referencedRules: [r3.id],
    },
    {
      area: 'cross_selling',
      areaLabel: '4. Ventas Conjuntas (Cross-selling)',
      title: `Disparador automático en carrito y punto de venta`,
      rationale: `Las reglas ${r1.id} (${pct(r1.confidence)} de confianza) y ${r4.id} (${pct(r4.confidence)} de confianza) ofrecen disparadores de altísima precisión en tiempo real.`,
      actions: [
        `Configurar regla en checkout/POS: si la cesta contiene ${r1LHS} sin ${r1RHS}, sugerir ${r1RHS} con un solo clic.`,
        `Activar recordatorio en caja o pop-up previo al pago para clientes que llevan ${r4LHS} ofreciendo ${r4RHS} como complemento directo.`,
      ],
      referencedRules: Array.from(new Set([r1.id, r4.id])),
    },
    {
      area: 'inventario',
      areaLabel: '5. Movimiento de Inventario',
      title: `Tracción de baja rotación mediante producto ancla (${anchorItem})`,
      rationale: `${anchorItem} aparece en el ${anchorPct} de las transacciones, mientras que ${slowItem1} apenas alcanza ${slowPct1}. Emparejarlos acelera la liquidación de stock estancado.`,
      actions: [
        `Vincular ${slowItem1} como "complemento con precio preferencial" exclusivamente al comprar el producto ancla ${anchorItem}.`,
        `Incluir ${slowItem2} en campañas de bonificación o muestras ligadas a cestas que contengan ${secondAnchor} para liberar capital de trabajo.`,
      ],
      referencedRules: [r5.id],
    },
  ];

  return { topRules, recommendations };
}
