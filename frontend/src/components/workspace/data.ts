import { useEffect, useState } from 'react';
import { api } from '../../api';

export interface WorkspaceUser { id: number; name: string; role: string; }
export interface WorkspaceOrder {
  id: number; status: string; totalAmount: number | string; createdAt: string;
  deliveryFee?: number | string; deliveryZoneName?: string | null; deliveryTrips?: number;
  deliveryDate?: string | null; deliveryPreference?: string; _count?:{deliveries:number}; buyer?: { name: string }; shippingAddress?: string; paymentMethod?: string; trackingNote?: string;
  items: { id: number; quantity: number; price: number | string; product: { id: number; name: string; unit?: string; imageUrl?: string; traceabilityId?: string } }[];
}
export interface WorkspaceSummary {
  orderCount: number; openOrders: number; deliveredOrders: number; recentOrders: WorkspaceOrder[]; updatedAt: string;
  productCount?: number; lowStock?: number; missingSource?: number; draftBatches?: number; heldBatches?: number; publishedBatches?: number;
  userCount?: number; farmerCount?: number; applications?: number; pendingSettlements?: number; recordedOrderValue?: number;
}
export const money = (value: number | string) => `₦${Number(value).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
export const date = (value: string) => new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
export const statusName = (status: string) => status.toLowerCase().replace(/_/g, ' ');
export const nextStatuses: Record<string, string[]> = { PENDING: ['CONFIRMED', 'CANCELLED'], CONFIRMED: ['READY_FOR_PICKUP', 'CANCELLED'], READY_FOR_PICKUP: ['SHIPPED', 'DELIVERED', 'CANCELLED'], SHIPPED: ['DELIVERED'], DELIVERED: [], CANCELLED: [] };

export function useWorkspaceData<T>(path: string, initial?: T) {
  const [data, setData] = useState<T | undefined>(initial);
  const [loading, setLoading] = useState(initial === undefined);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (initial !== undefined) { setData(initial); setLoading(false); return; }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let current = true;
    setLoading(true); setError(''); setData(undefined);
    api.get(path, { signal: controller.signal }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'We could not load this page.');
      if (current) setData(body);
    }).catch(err => { if (current) setError(err.name === 'AbortError' ? 'The request timed out. Please retry.' : err.message || 'Connection unavailable. Please retry.'); })
      .finally(() => { clearTimeout(timeout); if (current) setLoading(false); });
    return () => { current = false; clearTimeout(timeout); controller.abort(); };
  }, [path, revision, initial]);
  return { data, loading, error, retry: () => setRevision(value => value + 1) };
}
