"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  apiFetch,
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
  setCartToken,
} from "@/lib/api";
import type { Cart, StoreBootstrap, User } from "@/types/api";

interface ToastMessage {
  id: string;
  text: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  bootstrap: StoreBootstrap | null;
  user: User | null;
  authLoading: boolean;
  cart: Cart | null;
  cartLoading: boolean;
  remainingSeconds: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (variantId: number, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartItem: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  loginWithTokens: (access: string, refresh: string, userData: User) => Promise<void>;
  logout: () => Promise<void>;
  toast: (text: string, type?: "success" | "error" | "info") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProviders({
  initialBootstrap,
  children,
}: {
  initialBootstrap: StoreBootstrap | null;
  children: React.ReactNode;
}) {
  const [bootstrap] = useState<StoreBootstrap | null>(initialBootstrap);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const expiredNotifiedRef = useRef(false);

  const toast = useCallback((text: string, type: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const syncCartState = useCallback((data: Cart) => {
    setCart(data);
    if (data.token) {
      setCartToken(data.token);
    }
    setRemainingSeconds(data.remaining_seconds || 0);
    if ((data.remaining_seconds || 0) > 0) {
      expiredNotifiedRef.current = false;
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<Cart>("/cart/", { cache: "no-store" });
      syncCartState(data);
    } catch {
      // Silently ignore if backend temporarily unavailable
    }
  }, [syncCartState]);

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const me = await apiFetch<User>("/auth/me/", { auth: true, cache: "no-store" });
      setUser(me);
    } catch {
      setUser(null);
      clearAuthTokens();
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshCart();
  }, [refreshUser, refreshCart]);

  // Server-authoritative countdown ticker (display only; server enforces real expiration)
  useEffect(() => {
    if (!cart || !cart.items.length || remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!expiredNotifiedRef.current) {
            expiredNotifiedRef.current = true;
            toast("مهلت رزرو سبد خرید به پایان رسید و موجودی آزاد شد.", "info");
            refreshCart();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cart, remainingSeconds, refreshCart, toast]);

  const addToCart = useCallback(
    async (variantId: number, quantity = 1, openDrawer = true) => {
      setCartLoading(true);
      try {
        const data = await apiFetch<Cart>("/cart/items/", {
          method: "POST",
          body: JSON.stringify({ variant_id: variantId, quantity }),
        });
        syncCartState(data);
        toast("محصول به سبد خرید اضافه و موجودی رزرو شد.", "success");
        if (openDrawer) setCartDrawerOpen(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطا در افزودن به سبد خرید";
        toast(msg, "error");
        throw err;
      } finally {
        setCartLoading(false);
      }
    },
    [syncCartState, toast]
  );

  const updateCartItem = useCallback(
    async (itemId: number, quantity: number) => {
      setCartLoading(true);
      try {
        const data = await apiFetch<Cart>(`/cart/items/${itemId}/`, {
          method: "PATCH",
          body: JSON.stringify({ quantity }),
        });
        syncCartState(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطا در بروزرسانی تعداد";
        toast(msg, "error");
      } finally {
        setCartLoading(false);
      }
    },
    [syncCartState, toast]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      setCartLoading(true);
      try {
        const data = await apiFetch<Cart>(`/cart/items/${itemId}/`, {
          method: "DELETE",
        });
        syncCartState(data);
        toast("محصول از سبد خرید حذف شد و رزرو آن آزاد گردید.", "info");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "خطا در حذف محصول";
        toast(msg, "error");
      } finally {
        setCartLoading(false);
      }
    },
    [syncCartState, toast]
  );

  const loginWithTokens = useCallback(
    async (access: string, refresh: string, userData: User) => {
      setAuthTokens(access, refresh);
      setUser(userData);
      await refreshCart();
    },
    [refreshCart]
  );

  const logout = useCallback(async () => {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await apiFetch("/auth/logout/", {
          method: "POST",
          auth: true,
          body: JSON.stringify({ refresh }),
        });
      }
    } catch {
      // ignore
    } finally {
      clearAuthTokens();
      setUser(null);
      await refreshCart();
      toast("از حساب کاربری خارج شدید.", "info");
    }
  }, [refreshCart, toast]);

  return (
    <StoreContext.Provider
      value={{
        bootstrap,
        user,
        authLoading,
        cart,
        cartLoading,
        remainingSeconds,
        cartDrawerOpen,
        setCartDrawerOpen,
        refreshUser,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        loginWithTokens,
        logout,
        toast,
      }}
    >
      {children}

      {/* Minimalist Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-6 md:right-auto z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`bozhan-toast pointer-events-auto max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
              t.type === "success"
                ? "bg-[#1F3A2E] text-white border-[#172C23]"
                : t.type === "error"
                ? "bg-[#B91C1C] text-white border-[#991B1B]"
                : "bg-white text-[#1C1917] border-[#E5DDD0]"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProviders");
  return ctx;
}
