"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { CartItem } from "@/lib/types";

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (snakeId: string) => void;
  clearCart: () => void;
  hasItem: (snakeId: string) => boolean;
}

const STORAGE_KEY = "everstoreanimal_cart_v1";
const CART_EVENT = "everstoreanimal_cart_change";
const EMPTY_ITEMS: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_ITEMS;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_ITEMS;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_ITEMS;
    return cachedItems;
  } catch {
    return EMPTY_ITEMS;
  }
}

function writeCartSnapshot(next: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedItems = next;
    window.localStorage.setItem(STORAGE_KEY, raw);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Abaikan error kuota storage
  }
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => { };
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

const CartContext = createContext<CartContextValue>({
  items: EMPTY_ITEMS,
  addItem: () => { },
  removeItem: () => { },
  clearCart: () => { },
  hasItem: () => false,
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribe,
    readCartSnapshot,
    () => EMPTY_ITEMS,
  );

  function addItem(item: CartItem) {
    const current = readCartSnapshot();
    if (current.some((x) => x.snakeId === item.snakeId)) return;
    writeCartSnapshot([...current, item]);
  }

  function removeItem(snakeId: string) {
    const current = readCartSnapshot();
    writeCartSnapshot(current.filter((x) => x.snakeId !== snakeId));
  }

  function clearCart() {
    writeCartSnapshot(EMPTY_ITEMS);
  }

  function hasItem(snakeId: string) {
    return items.some((x) => x.snakeId === snakeId);
  }

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clearCart, hasItem }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
