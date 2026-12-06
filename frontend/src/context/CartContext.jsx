import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const addItem = useCallback((item, quantity = 1, customizations = []) => {
    const key = `${item.id}:${customizations.slice().sort().join('|')}`;
    setItems((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) return current.map((line) => line.key === key ? { ...line, quantity: line.quantity + quantity } : line);
      return [...current, { key, id: item.id, name: item.name, price: Number(item.price), image: item.image, quantity, customizations }];
    });
  }, []);
  const setQuantity = useCallback((key, quantity) => {
    setItems((current) => quantity < 1 ? current.filter((line) => line.key !== key) : current.map((line) => line.key === key ? { ...line, quantity } : line));
  }, []);
  const removeItem = useCallback((key) => setItems((current) => current.filter((line) => line.key !== key)), []);
  const clearCart = useCallback(() => setItems([]), []);
  const value = useMemo(() => ({
    items,
    count: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + item.price * item.quantity, 0),
    addItem,
    setQuantity,
    removeItem,
    clearCart,
  }), [addItem, clearCart, items, removeItem, setQuantity]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
