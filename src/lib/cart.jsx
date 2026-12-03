import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'woodline_cart_v1';

const readStored = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items]);

  const addItem = (product, quantity = 1, finish = '') => {
    const key = `${product.id}::${finish}`;
    setItems((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) {
        return current.map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + quantity } : line
        );
      }
      return [
        ...current,
        {
          key,
          product_id: product.id,
          slug: product.slug,
          name: product.name,
          price_ugx: product.price_ugx,
          image_url: product.images?.[0] || product.image_url || '',
          availability: product.availability || 'in_stock',
          finish,
          quantity,
        },
      ];
    });
  };

  const updateQuantity = (key, quantity) => {
    setItems((current) =>
      current
        .map((line) => (line.key === key ? { ...line, quantity: Math.max(0, quantity) } : line))
        .filter((line) => line.quantity > 0)
    );
  };

  const removeItem = (key) => setItems((current) => current.filter((line) => line.key !== key));

  const clearCart = () => setItems([]);

  const value = useMemo(() => {
    const subtotal = items.reduce((sum, line) => sum + line.price_ugx * line.quantity, 0);
    const count = items.reduce((sum, line) => sum + line.quantity, 0);
    return { items, addItem, updateQuantity, removeItem, clearCart, subtotal, count };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}