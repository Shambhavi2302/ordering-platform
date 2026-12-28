'use client';

import {
  createContext,
  useContext,
  useReducer,
  type ReactNode,
  type Dispatch,
  useEffect,
} from 'react';

import { cartReducer, initialCartState, CartState, CartAction } from './CartReducer';

type CartContextType = {
  state: CartState;
  dispatch: Dispatch<CartAction>;
};

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

const CART_STORAGE_KEY = "ordering-platform-cart"

function isCartState(value: unknown): value is CartState {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  return Object.entries(value).every(([id, item]) =>
    typeof item === "object" &&
    item !== null &&
    !Array.isArray(item) &&
    "menuItemId" in item &&
    item.menuItemId === id &&
    "name" in item &&
    typeof item.name === "string" &&
    "unitPrice" in item &&
    typeof item.unitPrice === "number" &&
    Number.isFinite(item.unitPrice) &&
    "quantity" in item &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

function readCart(): CartState {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return initialCartState

    const parsed: unknown = JSON.parse(saved);
    if (isCartState(parsed)) return parsed;

    throw new Error("Saved cart")
  }
  catch (err) {
    console.log("Error:", err)
    return initialCartState;
  }
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(
    cartReducer,
    initialCartState,
    readCart
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save cart to localStorage.", error);
    }
  }, [state]);

  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (context === undefined) {
    throw new Error(
      'useCart must be used within a CartProvider'
    );
  }

  return context;
}