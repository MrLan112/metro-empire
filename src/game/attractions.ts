import type { AttractionData, AttractionState } from '../core/types';

export const ATTRACTION_MAX_LEVEL = 10;

export function attractionBuyCost(attr: AttractionData, costIndex: number): number {
  return Math.round(attr.price * (0.8 + costIndex * 0.2));
}

export function attractionUpgradeCost(attr: AttractionData, level: number): number {
  return Math.round(attr.price * (0.55 + level * 0.35));
}

export function hasAffordableAttractionUpgrade(
  owned: Record<string, AttractionState>,
  attractions: AttractionData[],
  money: number,
): boolean {
  return attractions.some(a => {
    const st = owned[a.id];
    return !!st && st.level < ATTRACTION_MAX_LEVEL && money >= attractionUpgradeCost(a, st.level);
  });
}
