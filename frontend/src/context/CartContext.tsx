import React, { createContext, useState, useContext, useEffect } from 'react';

interface CartItem {
    productId: number;
    quantity: number;
    product?: any;
}

interface CartContextType {
    items: CartItem[];
    addToCart: (product: any) => void;
    addItemsToCart: (lines: { product: any; quantity: number }[]) => void;
    updateQuantity: (productId: number, quantity: number) => void;
    removeFromCart: (productId: number) => void;
    clearCart: () => void;
    cartTotal: number;
    itemCount: number;
}

const CART_STORAGE_KEY = 'farmmerce_cart';

const CartContext = createContext<CartContextType>({
    items: [],
    addToCart: () => {},
    addItemsToCart: () => {},
    updateQuantity: () => {},
    removeFromCart: () => {},
    clearCart: () => {},
    cartTotal: 0,
    itemCount: 0
});

export const useCart = () => useContext(CartContext);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [items, setItems] = useState<CartItem[]>(() => {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.filter(
                (item: any) =>
                    Number.isSafeInteger(Number(item?.productId)) &&
                    Number(item?.productId) > 0 &&
                    Number.isSafeInteger(Number(item?.quantity)) &&
                    Number(item?.quantity) > 0
            ).map((item: any) => ({
                productId: Number(item.productId),
                quantity: Number(item.quantity),
                product: item.product
            }));
        } catch {
            return [];
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
        } catch {
            // Ignore storage quota errors
        }
    }, [items]);

    const addItemsToCart = (lines: { product: any; quantity: number }[]) => {
        setItems(prev => {
            const updated = prev.map(item => ({ ...item }));
            for (const { product, quantity } of lines) {
                const numericId = Number(product?.productId ?? product?.id);
                if (!Number.isSafeInteger(numericId) || numericId <= 0 || !Number.isSafeInteger(quantity) || quantity <= 0) continue;
                const maxStock = product?.stock !== undefined && product?.stock !== null ? Number(product.stock) : Infinity;
                const existing = updated.find(item => item.productId === numericId);
                if (existing) {
                    const nextQty = existing.quantity + quantity;
                    existing.quantity = Number.isFinite(maxStock) && maxStock > 0 ? Math.min(nextQty, maxStock) : nextQty;
                } else {
                    const initialQty = Number.isFinite(maxStock) && maxStock > 0 ? Math.min(quantity, maxStock) : quantity;
                    updated.push({ productId: numericId, quantity: initialQty, product: { ...product, id: numericId } });
                }
            }
            return updated;
        });
    };

    const addToCart = (product: any) => addItemsToCart([{ product, quantity: 1 }]);

    const updateQuantity = (productId: number, quantity: number) => {
        setItems(prev => {
            if (quantity <= 0) {
                return prev.filter(item => item.productId !== productId);
            }
            return prev.map(item => {
                if (item.productId !== productId) return item;
                const maxStock = item.product?.stock !== undefined && item.product?.stock !== null ? Number(item.product.stock) : Infinity;
                const clamped = Number.isFinite(maxStock) && maxStock > 0 ? Math.min(quantity, maxStock) : quantity;
                return { ...item, quantity: clamped };
            });
        });
    };

    const removeFromCart = (productId: number) => {
        setItems(prev => prev.filter(item => item.productId !== productId));
    };

    const clearCart = () => setItems([]);

    const cartTotal = items.reduce((total, item) => {
        return total + Number(item.product?.price || 0) * item.quantity;
    }, 0);

    const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

    return (
        <CartContext.Provider value={{ items, addToCart, addItemsToCart, updateQuantity, removeFromCart, clearCart, cartTotal, itemCount }}>
            {children}
        </CartContext.Provider>
    );
};
