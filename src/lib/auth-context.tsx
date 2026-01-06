'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { SalesRep } from '@/types';

// Predefined users for demo
export const DEMO_USERS = {
    manager: {
        id: 'manager',
        name: 'Sales Manager',
        role: 'Manager' as const,
        region: 'All',
        canSeeAll: true,
    },
    reps: [
        { id: 'rep-001', name: 'Sarah Chen', region: 'West', role: 'AE' as const },
        { id: 'rep-002', name: 'Marcus Johnson', region: 'East', role: 'AE' as const },
        { id: 'rep-003', name: 'Emily Rodriguez', region: 'Central', role: 'AE' as const },
        { id: 'rep-004', name: 'David Kim', region: 'West', role: 'AE' as const },
        { id: 'rep-005', name: 'Jessica Taylor', region: 'East', role: 'SDR' as const },
        { id: 'rep-006', name: 'Michael Brown', region: 'Central', role: 'AE' as const },
        { id: 'rep-007', name: 'Amanda Lee', region: 'West', role: 'SDR' as const },
        { id: 'rep-008', name: 'Chris Martinez', region: 'East', role: 'AE' as const },
        { id: 'rep-009', name: 'Nicole Wang', region: 'Central', role: 'AE' as const },
        { id: 'rep-010', name: 'James Wilson', region: 'West', role: 'AE' as const },
    ],
};

export type CurrentUser = {
    id: string;
    name: string;
    role: 'Manager' | 'AE' | 'SDR';
    region: string;
    canSeeAll: boolean;
};

interface AuthContextType {
    currentUser: CurrentUser | null;
    login: (userId: string) => void;
    logout: () => void;
    isManager: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

    const login = useCallback((userId: string) => {
        if (userId === 'manager') {
            setCurrentUser(DEMO_USERS.manager);
        } else {
            const rep = DEMO_USERS.reps.find(r => r.id === userId);
            if (rep) {
                setCurrentUser({
                    ...rep,
                    canSeeAll: false,
                });
            }
        }
    }, []);

    const logout = useCallback(() => {
        setCurrentUser(null);
    }, []);

    const isManager = currentUser?.canSeeAll ?? false;

    return (
        <AuthContext.Provider value={{ currentUser, login, logout, isManager }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
