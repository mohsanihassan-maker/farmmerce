import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../api';

interface Notification {
    id: number;
    title: string;
    body: string;
    read: boolean;
    type: string;
    createdAt: string;
}

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    error: string;
    markRead: (id: number) => Promise<void>;
    markAllRead: () => Promise<void>;
    refresh: () => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [error, setError] = useState('');
    const requestVersion = useRef(0);

    const fetchNotifications = useCallback(() => {
        const version = ++requestVersion.current;
        if (!user) { setNotifications([]); setError(''); return; }
        api.get(`/notifications/${user.id}`)
            .then(async res => { if (!res.ok) throw new Error('Notifications unavailable.'); return res.json(); })
            .then(data => {
                if (version === requestVersion.current && Array.isArray(data)) { setNotifications(data); setError(''); }
            })
            .catch(() => { if (version === requestVersion.current) setError('Notifications could not be loaded.'); });
    }, [user]);

    // Initial fetch + poll every 30 seconds
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const markRead = async (id: number) => {
        try {
            const response = await api.patch(`/notifications/${id}/read`, {});
            if (!response.ok) throw new Error();
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            setError('');
        } catch { setError('The notification was not marked as read. Please retry.'); }
    };

    const markAllRead = async () => {
        if (!user) return;
        try {
            const response = await api.patch(`/notifications/read-all/${user.id}`, {});
            if (!response.ok) throw new Error();
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setError('');
        } catch { setError('Notifications were not marked as read. Please retry.'); }
    };

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, error, markRead, markAllRead, refresh: fetchNotifications }}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    const ctx = useContext(NotificationContext);
    if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
    return ctx;
}
