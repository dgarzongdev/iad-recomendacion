export type SectorId =
  | 'supermercado'
  | 'telecomunicaciones'
  | 'farmacia'
  | 'tecnologia'
  | 'restaurante'
  | 'ferreteria'
  | 'personalizado';

export type FileDelimiter = ',' | ';' | '\t';

export type DataInputFormat = 'basket_row' | 'tx_item_pair';

export interface Transaction {
  id: string;
  items: string[];
}

export interface ItemFrequency {
  item: string;
  count: number;
  support: number;
}

export interface DatasetSummary {
  totalTransactions: number;
  uniqueItemsCount: number;
  averageBasketSize: number;
  allItems: string[];
  itemFrequencies: ItemFrequency[];
  top5Items: ItemFrequency[];
  slowItems: ItemFrequency[];
}

export interface AprioriParams {
  minSupport: number;
  minConfidence: number;
  minLift: number;
  removeRedundant: boolean;
}

export interface AssociationRule {
  id: string;
  antecedent: string[];
  consequent: string[];
  support: number;
  confidence: number;
  lift: number;
  coverage: number;
  consequentSupport: number;
  count: number;
  antecedentCount: number;
}

export interface AprioriResult {
  rules: AssociationRule[];
  rawRulesCount: number;
  frequentItemsetsCount: number;
  executionTimeMs: number;
  truncated: boolean;
}

export type RuleSortField = 'lift' | 'confidence' | 'support' | 'count' | 'coverage';
export type SortDirection = 'asc' | 'desc';

export type RecommendationArea =
  | 'oferta'
  | 'ubicacion'
  | 'innovacion'
  | 'cross_selling'
  | 'inventario';

export interface BusinessRecommendation {
  area: RecommendationArea;
  areaLabel: string;
  title: string;
  rationale: string;
  actions: string[];
  referencedRules: string[];
}

export interface SectorConfig {
  id: SectorId;
  name: string;
  description: string;
  channelTerm: string;
  storeTerm: string;
}
