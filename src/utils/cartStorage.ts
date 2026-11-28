import { BRANCHES, MENU_ITEMS } from '../data.js';

export interface CartEntry {
  quantity: number;
  note: string;
}

export interface CartState {
  branchId: string;
  items: Record<string, CartEntry>;
}

const STORAGE_KEY = 'frenza_mandi_cart_v1';

const VALID_ITEM_IDS = new Set(MENU_ITEMS.map((item) => item.id));
const VALID_BRANCH_IDS = new Set(BRANCHES.map((branch) => branch.id));

export function getDefaultCartState(): CartState {
  return {
    branchId: BRANCHES[0]?.id || 'kk-nagar',
    items: {},
  };
}

export function loadCartFromStorage(): CartState {
  const fallback = getDefaultCartState();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const branchId =
      typeof parsed.branchId === 'string' && VALID_BRANCH_IDS.has(parsed.branchId)
        ? parsed.branchId
        : fallback.branchId;

    const sanitizedItems: Record<string, CartEntry> = {};
    if (parsed.items && typeof parsed.items === 'object') {
      for (const [itemId, entry] of Object.entries(parsed.items)) {
        if (!VALID_ITEM_IDS.has(itemId) || !entry || typeof entry !== 'object') {
          continue;
        }
        const record = entry as Record<string, unknown>;
        const quantity =
          typeof record.quantity === 'number' &&
          Number.isInteger(record.quantity) &&
          record.quantity > 0
            ? Math.min(record.quantity, 99)
            : 0;
        if (quantity <= 0) continue;

        const note =
          typeof record.note === 'string' ? record.note.slice(0, 200) : '';
        sanitizedItems[itemId] = { quantity, note };
      }
    }

    return { branchId, items: sanitizedItems };
  } catch {
    return fallback;
  }
}

export function saveCartToStorage(state: CartState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully
  }
}
