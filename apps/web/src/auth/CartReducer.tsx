type CartItem = {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

export type CartState = Record<string, CartItem>;
export const initialCartState: CartState = {};

export type CartAction =
  | { type: "add"; item: Omit<CartItem, "quantity"> }
  | { type: "changeQuantity"; menuItemId: string; change: number }
  | { type: "clear" };

export function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type === "clear") return {};

  if (action.type === "add") {
    const existing = state[action.item.menuItemId];
    return {
      ...state,
      [action.item.menuItemId]: {
        ...action.item,
        quantity: (existing?.quantity ?? 0) + 1,
      },
    };
  }

  const existing = state[action.menuItemId];
  if (!existing) return state;

  const quantity = existing.quantity + action.change;
  const next = { ...state };
  if (quantity <= 0) delete next[action.menuItemId];
  else next[action.menuItemId] = { ...existing, quantity };

  return next;
}
