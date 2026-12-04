import { SectorConfig, SectorId, Transaction } from '../types/apriori';

export const SECTORS: Record<SectorId, SectorConfig> = {
  supermercado: {
    id: 'supermercado',
    name: 'Supermercado / Retail',
    description: 'Consumo masivo, abarrotes, frescos y cuidado del hogar.',
    channelTerm: 'góndolas físicas y carrito e-commerce',
    storeTerm: 'tienda y supermercado',
  },
  telecomunicaciones: {
    id: 'telecomunicaciones',
    name: 'Telecomunicaciones',
    description: 'Planes de fibra, telefonía móvil, hardware de red y servicios digitales.',
    channelTerm: 'portal de autogestión y puntos de venta',
    storeTerm: 'canal digital y centros de atención',
  },
  farmacia: {
    id: 'farmacia',
    name: 'Farmacia',
    description: 'Medicamentos OTC, dermocosmética, vitaminas y cuidado infantil.',
    channelTerm: 'mostrador farmacéutico y app de entregas',
    storeTerm: 'farmacia',
  },
  tecnologia: {
    id: 'tecnologia',
    name: 'E-commerce de Tecnología',
    description: 'Computación, periféricos, audio profesional y accesorios.',
    channelTerm: 'ficha de producto y checkout web',
    storeTerm: 'tienda online de tecnología',
  },
  restaurante: {
    id: 'restaurante',
    name: 'Restaurante / Cafetería',
    description: 'Desayunos, bebidas de especialidad, platos fuertes y postres.',
    channelTerm: 'carta digital, mostrador y apps de delivery',
    storeTerm: 'local y barra de atención',
  },
  ferreteria: {
    id: 'ferreteria',
    name: 'Ferretería',
    description: 'Herramientas eléctricas, pintura, plomería y seguridad industrial.',
    channelTerm: 'pasillos técnicos y mostrador de obra',
    storeTerm: 'ferretería y centro de materiales',
  },
  personalizado: {
    id: 'personalizado',
    name: 'Dataset Personalizado',
    description: 'Base transaccional importada desde archivo externo.',
    channelTerm: 'catálogo físico y plataforma digital',
    storeTerm: 'negocio',
  },
};

interface PatternCluster {
  items: string[];
  probability: number;
  coreCount: number; // items always bought together when cluster fires
  optionalProb: number;
}

interface SectorBlueprint {
  anchors: string[];
  clusters: PatternCluster[];
  extras: string[];
  slowMovers: string[];
}

const SECTOR_BLUEPRINTS: Record<Exclude<SectorId, 'personalizado'>, SectorBlueprint> = {
  supermercado: {
    anchors: ['Pan Artesanal', 'Leche Entera', 'Huevos Orgánicos', 'Café Molido'],
    clusters: [
      {
        items: ['Pan Artesanal', 'Mantequilla', 'Mermelada de Fresa'],
        probability: 0.28,
        coreCount: 2,
        optionalProb: 0.72,
      },
      {
        items: ['Café Molido', 'Leche Entera', 'Azúcar Morena'],
        probability: 0.26,
        coreCount: 2,
        optionalProb: 0.68,
      },
      {
        items: ['Pasta Italiana', 'Salsa de Tomate', 'Queso Parmesano'],
        probability: 0.22,
        coreCount: 2,
        optionalProb: 0.78,
      },
      {
        items: ['Cerveza Artesanal', 'Papas Fritas', 'Guacamole Fresco'],
        probability: 0.19,
        coreCount: 2,
        optionalProb: 0.74,
      },
      {
        items: ['Detergente Líquido', 'Suavizante Textil', 'Quitamanchas'],
        probability: 0.17,
        coreCount: 2,
        optionalProb: 0.66,
      },
    ],
    extras: ['Huevos Orgánicos', 'Yogurt Griego', 'Agua Mineral', 'Manzanas Rojas', 'Papel Higiénico'],
    slowMovers: ['Especias Gourmet', 'Vinagre Balsámico', 'Té Verde Matcha'],
  },
  telecomunicaciones: {
    anchors: ['Plan Fibra 600Mbps', 'Plan Móvil Ilimitado'],
    clusters: [
      {
        items: ['Plan Fibra 600Mbps', 'Router Wi-Fi 6 Mesh', 'Repetidor de Señal'],
        probability: 0.30,
        coreCount: 2,
        optionalProb: 0.70,
      },
      {
        items: ['Plan Móvil Ilimitado', 'Seguro de Dispositivo', 'Almacenamiento Nube 1TB'],
        probability: 0.26,
        coreCount: 2,
        optionalProb: 0.65,
      },
      {
        items: ['Streaming TV Pack', 'Paquete Deportes HD', 'Smart TV Stick'],
        probability: 0.22,
        coreCount: 2,
        optionalProb: 0.75,
      },
      {
        items: ['Antivirus Hogar', 'Control Parental', 'Soporte Técnico VIP'],
        probability: 0.16,
        coreCount: 2,
        optionalProb: 0.64,
      },
    ],
    extras: ['Roaming Internacional', 'Línea Adicional Familiar', 'Cable Ethernet Cat6'],
    slowMovers: ['Teléfono VoIP Fijo', 'Adaptador PLC', 'IP Fija Dedicada'],
  },
  farmacia: {
    anchors: ['Analgésico Ibuprofeno', 'Vitamina C + Zinc', 'Protector Solar FPS 50'],
    clusters: [
      {
        items: ['Jarabe Antigripal', 'Pañuelos Desechables', 'Termómetro Digital'],
        probability: 0.25,
        coreCount: 2,
        optionalProb: 0.72,
      },
      {
        items: ['Analgésico Ibuprofeno', 'Protector Gástrico', 'Gel Antiinflamatorio'],
        probability: 0.24,
        coreCount: 2,
        optionalProb: 0.65,
      },
      {
        items: ['Protector Solar FPS 50', 'Crema Hidratante Facial', 'Bálsamo Labial'],
        probability: 0.22,
        coreCount: 2,
        optionalProb: 0.76,
      },
      {
        items: ['Pañales Etapa 3', 'Toallitas Húmedas', 'Crema Antipañalitis'],
        probability: 0.19,
        coreCount: 2,
        optionalProb: 0.80,
      },
      {
        items: ['Alcohol Antiséptico', 'Gasas Estériles', 'Venda Elástica'],
        probability: 0.15,
        coreCount: 2,
        optionalProb: 0.70,
      },
    ],
    extras: ['Vitamina C + Zinc', 'Electrolitos Orales', 'Cepillo Dental Suave', 'Enjuague Bucal'],
    slowMovers: ['Suplemento Magnesio', 'Aceite de Ricino', 'Medias de Compresión'],
  },
  tecnologia: {
    anchors: ['Laptop Ultrabook 14"', 'Mouse Inalámbrico', 'Monitor 27" 4K'],
    clusters: [
      {
        items: ['Laptop Ultrabook 14"', 'Hub USB-C Multipuerto', 'Mochila Antirrobo'],
        probability: 0.27,
        coreCount: 2,
        optionalProb: 0.74,
      },
      {
        items: ['Monitor 27" 4K', 'Teclado Mecánico', 'Mouse Inalámbrico'],
        probability: 0.24,
        coreCount: 2,
        optionalProb: 0.78,
      },
      {
        items: ['Auriculares Cancelación Ruido', 'Micrófono USB Podcast', 'Webcam Full HD'],
        probability: 0.20,
        coreCount: 2,
        optionalProb: 0.68,
      },
      {
        items: ['Disco SSD Externo 1TB', 'Funda Protectora Laptop', 'Base Refrigerante'],
        probability: 0.18,
        coreCount: 2,
        optionalProb: 0.64,
      },
    ],
    extras: ['Regleta Protectora Picos', 'Alfombrilla XL', 'Kit Limpieza Pantallas', 'Cable HDMI 2.1'],
    slowMovers: ['Adaptador Ethernet RJ45', 'Lector Tarjetas SD', 'Soporte Brazo Articulado'],
  },
  restaurante: {
    anchors: ['Café Espresso Doble', 'Hamburguesa Clásica', 'Capuccino Vainilla'],
    clusters: [
      {
        items: ['Café Espresso Doble', 'Croissant de Mantequilla', 'Jugo de Naranja Natural'],
        probability: 0.29,
        coreCount: 2,
        optionalProb: 0.70,
      },
      {
        items: ['Hamburguesa Clásica', 'Papas Trufadas', 'Cerveza Rubia'],
        probability: 0.26,
        coreCount: 2,
        optionalProb: 0.75,
      },
      {
        items: ['Capuccino Vainilla', 'Cheesecake Frutos Rojos', 'Agua Mineral con Gas'],
        probability: 0.20,
        coreCount: 2,
        optionalProb: 0.66,
      },
      {
        items: ['Bowl Proteico Pollo', 'Té Matcha Helado', 'Tostada de Aguacate'],
        probability: 0.18,
        coreCount: 2,
        optionalProb: 0.68,
      },
    ],
    extras: ['Ensalada César', 'Limonada Hierbabuena', 'Brownie de Chocolate', 'Pan de Ajo'],
    slowMovers: ['Té Chai Especiado', 'Infusión Jengibre', 'Galleta Sin Gluten'],
  },
  ferreteria: {
    anchors: ['Taladro Percutor 18V', 'Pintura Vinílica Blanca 4L', 'Flexómetro 5m'],
    clusters: [
      {
        items: ['Taladro Percutor 18V', 'Set Brocas Concreto', 'Taquetes y Tornillos'],
        probability: 0.27,
        coreCount: 2,
        optionalProb: 0.78,
      },
      {
        items: ['Pintura Vinílica Blanca 4L', 'Rodillo Microfibra', 'Cinta de Enmascarar'],
        probability: 0.26,
        coreCount: 2,
        optionalProb: 0.76,
      },
      {
        items: ['Silicón Sellador', 'Pistola Calafateadora', 'Cinta Teflón'],
        probability: 0.20,
        coreCount: 2,
        optionalProb: 0.70,
      },
      {
        items: ['Lentes de Seguridad', 'Guantes de Carnaza', 'Mascarilla Antipolvo'],
        probability: 0.18,
        coreCount: 2,
        optionalProb: 0.72,
      },
    ],
    extras: ['Llave Inglesa Ajustable', 'Desarmador Multipunta', 'Lija de Agua', 'Extensión Eléctrica 5m'],
    slowMovers: ['Nivel Láser Compacto', 'Cortatubos Cobre', 'Aceite Lubricante Penetrante'],
  },
};

export function generateSyntheticTransactions(
  sector: Exclude<SectorId, 'personalizado'>,
  count: number
): Transaction[] {
  const blueprint = SECTOR_BLUEPRINTS[sector];
  const clampedCount = Math.max(20, Math.min(1000, Math.round(count)));
  const transactions: Transaction[] = [];

  for (let i = 1; i <= clampedCount; i++) {
    const basket = new Set<string>();

    // Trigger 1 or 2 latent behavioral clusters per transaction
    for (const cluster of blueprint.clusters) {
      if (Math.random() < cluster.probability) {
        for (let k = 0; k < cluster.coreCount; k++) {
          basket.add(cluster.items[k]);
        }
        for (let k = cluster.coreCount; k < cluster.items.length; k++) {
          if (Math.random() < cluster.optionalProb) {
            basket.add(cluster.items[k]);
          }
        }
      }
    }

    // Ensure transaction isn't empty; fallback to an anchor or cluster
    if (basket.size === 0) {
      const fallbackCluster =
        blueprint.clusters[Math.floor(Math.random() * blueprint.clusters.length)];
      basket.add(fallbackCluster.items[0]);
      if (Math.random() < 0.75) {
        basket.add(fallbackCluster.items[1]);
      }
    }

    // Occasional anchor impulse buy
    if (Math.random() < 0.28) {
      const anchor =
        blueprint.anchors[Math.floor(Math.random() * blueprint.anchors.length)];
      basket.add(anchor);
    }

    // Occasional extra item
    if (Math.random() < 0.32) {
      const extra =
        blueprint.extras[Math.floor(Math.random() * blueprint.extras.length)];
      basket.add(extra);
    }

    // Low-frequency slow mover item (~4% chance)
    if (Math.random() < 0.045) {
      const slow =
        blueprint.slowMovers[Math.floor(Math.random() * blueprint.slowMovers.length)];
      basket.add(slow);
    }

    transactions.push({
      id: `TX-${String(i).padStart(4, '0')}`,
      items: Array.from(basket),
    });
  }

  return transactions;
}
