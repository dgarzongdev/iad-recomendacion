import {
  AprioriParams,
  AprioriResult,
  AssociationRule,
  DatasetSummary,
  ItemFrequency,
  Transaction,
} from '../types/apriori';

export function buildDatasetSummary(transactions: Transaction[]): DatasetSummary {
  const totalTransactions = transactions.length;
  const counts = new Map<string, number>();
  let totalItemOccurrences = 0;

  for (const tx of transactions) {
    const uniqueInTx = Array.from(new Set(tx.items));
    totalItemOccurrences += uniqueInTx.length;
    for (const item of uniqueInTx) {
      counts.set(item, (counts.get(item) ?? 0) + 1);
    }
  }

  const itemFrequencies: ItemFrequency[] = Array.from(counts.entries())
    .map(([item, count]) => ({
      item,
      count,
      support: totalTransactions > 0 ? count / totalTransactions : 0,
    }))
    .sort((a, b) => b.count - a.count || a.item.localeCompare(b.item));

  const top5Items = itemFrequencies.slice(0, 5);
  const slowItems = [...itemFrequencies]
    .filter((f) => f.count >= 2)
    .sort((a, b) => a.count - b.count)
    .slice(0, 5);

  return {
    totalTransactions,
    uniqueItemsCount: itemFrequencies.length,
    averageBasketSize: totalTransactions > 0 ? totalItemOccurrences / totalTransactions : 0,
    allItems: itemFrequencies.map((f) => f.item),
    itemFrequencies,
    top5Items,
    slowItems,
  };
}

interface FrequentItemset {
  items: string[];
  key: string;
  count: number;
  support: number;
  txIndices: Set<number>;
}

const MAX_ITEMSET_SIZE = 4;
const MAX_FREQUENT_PER_LEVEL = 450;

function intersectSets(a: Set<number>, b: Set<number>): Set<number> {
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  const result = new Set<number>();
  for (const idx of smaller) {
    if (larger.has(idx)) {
      result.add(idx);
    }
  }
  return result;
}

function getAllNonEmptyProperSubsets(items: string[]): string[][] {
  const n = items.length;
  const subsets: string[][] = [];
  const total = 1 << n;
  for (let mask = 1; mask < total - 1; mask++) {
    const sub: string[] = [];
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) !== 0) {
        sub.push(items[i]);
      }
    }
    subsets.push(sub);
  }
  return subsets;
}

function isSubset(sub: string[], superset: string[]): boolean {
  if (sub.length >= superset.length) return false;
  let i = 0;
  let j = 0;
  while (i < sub.length && j < superset.length) {
    if (sub[i] === superset[j]) {
      i++;
      j++;
    } else if (sub[i] > superset[j]) {
      j++;
    } else {
      return false;
    }
  }
  return i === sub.length;
}

export function runApriori(transactions: Transaction[], params: AprioriParams): AprioriResult {
  const startTime = performance.now();
  const totalTx = transactions.length;

  if (totalTx === 0) {
    return {
      rules: [],
      rawRulesCount: 0,
      frequentItemsetsCount: 0,
      executionTimeMs: 0,
      truncated: false,
    };
  }

  const minCount = Math.max(1, Math.ceil(params.minSupport * totalTx - 1e-9));
  let truncated = false;

  // Build inverted index for 1-itemsets
  const itemTxMap = new Map<string, Set<number>>();
  transactions.forEach((tx, idx) => {
    const seen = new Set(tx.items);
    for (const item of seen) {
      let set = itemTxMap.get(item);
      if (!set) {
        set = new Set<number>();
        itemTxMap.set(item, set);
      }
      set.add(idx);
    }
  });

  const sortedItems = Array.from(itemTxMap.keys()).sort();
  const supportMap = new Map<string, number>(); // key -> count

  let currentLevel: FrequentItemset[] = [];
  for (const item of sortedItems) {
    const txSet = itemTxMap.get(item)!;
    if (txSet.size >= minCount) {
      const key = item;
      supportMap.set(key, txSet.size);
      currentLevel.push({
        items: [item],
        key,
        count: txSet.size,
        support: txSet.size / totalTx,
        txIndices: txSet,
      });
    }
  }

  if (currentLevel.length > MAX_FREQUENT_PER_LEVEL) {
    currentLevel = currentLevel
      .sort((a, b) => b.count - a.count)
      .slice(0, MAX_FREQUENT_PER_LEVEL);
    truncated = true;
  }

  const allFrequentMultiItemsets: FrequentItemset[] = [];
  let totalFrequentCount = currentLevel.length;

  let k = 2;
  while (currentLevel.length > 1 && k <= MAX_ITEMSET_SIZE) {
    const prevKeys = new Set(currentLevel.map((itemset) => itemset.key));
    const nextLevel: FrequentItemset[] = [];
    const seenCandidateKeys = new Set<string>();

    for (let i = 0; i < currentLevel.length; i++) {
      for (let j = i + 1; j < currentLevel.length; j++) {
        const a = currentLevel[i];
        const b = currentLevel[j];

        // Join step: first k-2 items must match
        let matchPrefix = true;
        for (let p = 0; p < k - 2; p++) {
          if (a.items[p] !== b.items[p]) {
            matchPrefix = false;
            break;
          }
        }
        if (!matchPrefix) break;

        const merged = [...a.items, b.items[k - 2]];
        const mergedKey = merged.join('\u0001');
        if (seenCandidateKeys.has(mergedKey)) continue;
        seenCandidateKeys.add(mergedKey);

        // Downward-closure prune: all (k-1)-subsets must be frequent
        let allSubsetsFrequent = true;
        for (let skip = 0; skip < k; skip++) {
          const subKey = merged.filter((_, idx) => idx !== skip).join('\u0001');
          if (!prevKeys.has(subKey)) {
            allSubsetsFrequent = false;
            break;
          }
        }
        if (!allSubsetsFrequent) continue;

        const txIndices = intersectSets(a.txIndices, b.txIndices);
        if (txIndices.size >= minCount) {
          supportMap.set(mergedKey, txIndices.size);
          nextLevel.push({
            items: merged,
            key: mergedKey,
            count: txIndices.size,
            support: txIndices.size / totalTx,
            txIndices,
          });
          if (nextLevel.length >= MAX_FREQUENT_PER_LEVEL) {
            truncated = true;
            break;
          }
        }
      }
      if (nextLevel.length >= MAX_FREQUENT_PER_LEVEL) break;
    }

    if (nextLevel.length === 0) break;
    allFrequentMultiItemsets.push(...nextLevel);
    totalFrequentCount += nextLevel.length;
    currentLevel = nextLevel;
    k++;
  }

  // Generate candidate association rules
  const rawRules: AssociationRule[] = [];

  for (const itemset of allFrequentMultiItemsets) {
    const subsets = getAllNonEmptyProperSubsets(itemset.items);
    for (const antecedent of subsets) {
      const antSet = new Set(antecedent);
      const consequent = itemset.items.filter((x) => !antSet.has(x));

      const antKey = antecedent.join('\u0001');
      const consKey = consequent.join('\u0001');
      const antCount = supportMap.get(antKey) ?? 0;
      const consCount = supportMap.get(consKey) ?? 0;

      if (antCount === 0 || consCount === 0) continue;

      const support = itemset.count / totalTx;
      const coverage = antCount / totalTx;
      const consequentSupport = consCount / totalTx;
      const confidence = itemset.count / antCount;
      const lift = confidence / consequentSupport;

      if (
        support + 1e-9 >= params.minSupport &&
        confidence + 1e-9 >= params.minConfidence &&
        lift + 1e-9 >= params.minLift
      ) {
        rawRules.push({
          id: '',
          antecedent,
          consequent,
          support,
          confidence,
          lift,
          coverage,
          consequentSupport,
          count: itemset.count,
          antecedentCount: antCount,
        });
      }
    }
  }

  let finalRules = rawRules;

  if (params.removeRedundant && rawRules.length > 0) {
    // 1. Deduplicate exact LHS -> RHS keys
    const dedupMap = new Map<string, AssociationRule>();
    for (const r of rawRules) {
      const key = `${r.antecedent.join('|')}==>${r.consequent.join('|')}`;
      if (!dedupMap.has(key)) {
        dedupMap.set(key, r);
      }
    }
    const deduped = Array.from(dedupMap.values());

    // 2. Remove redundant subsumed rules:
    // Rule (A -> B) is redundant if there is a rule (A' -> B) where A' is a strict subset of A
    // and confidence(A' -> B) >= confidence(A -> B) - 1e-9
    const byConsequent = new Map<string, AssociationRule[]>();
    for (const r of deduped) {
      const cKey = r.consequent.join('\u0001');
      const list = byConsequent.get(cKey) ?? [];
      list.push(r);
      byConsequent.set(cKey, list);
    }

    const nonRedundant: AssociationRule[] = [];
    for (const r of deduped) {
      const cKey = r.consequent.join('\u0001');
      const candidates = byConsequent.get(cKey) ?? [];
      const subsumed = candidates.some(
        (other) =>
          other !== r &&
          isSubset(other.antecedent, r.antecedent) &&
          other.confidence >= r.confidence - 1e-9
      );
      if (!subsumed) {
        nonRedundant.push(r);
      }
    }

    // 3. Remove symmetric mirror duplicates (A -> B vs B -> A):
    // Keep the higher-confidence direction (or higher coverage if tied)
    const pairBest = new Map<string, AssociationRule>();
    for (const r of nonRedundant) {
      const combinedSorted = [...r.antecedent, ...r.consequent].sort().join('\u0001');
      const existing = pairBest.get(combinedSorted);
      if (!existing) {
        pairBest.set(combinedSorted, r);
      } else {
        const rIsBetter =
          r.confidence > existing.confidence + 1e-9 ||
          (Math.abs(r.confidence - existing.confidence) <= 1e-9 &&
            (r.consequent.length < existing.consequent.length ||
              (r.consequent.length === existing.consequent.length &&
                r.coverage > existing.coverage)));
        if (rIsBetter) {
          pairBest.set(combinedSorted, r);
        }
      }
    }
    finalRules = Array.from(pairBest.values());
  }

  // Default ordering by Lift desc, then Confidence desc, then Support desc
  finalRules.sort(
    (a, b) =>
      b.lift - a.lift || b.confidence - a.confidence || b.support - a.support
  );

  // Assign deterministic Rule IDs
  const numberedRules = finalRules.map((rule, idx) => ({
    ...rule,
    id: `R-${String(idx + 1).padStart(2, '0')}`,
  }));

  const executionTimeMs = Math.round((performance.now() - startTime) * 10) / 10;

  return {
    rules: numberedRules,
    rawRulesCount: rawRules.length,
    frequentItemsetsCount: totalFrequentCount,
    executionTimeMs,
    truncated,
  };
}
