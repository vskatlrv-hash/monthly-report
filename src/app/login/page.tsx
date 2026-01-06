'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, DEMO_USERS } from '@/lib/auth-context';
import { Users, User, Shield, ChevronRight, BarChart3 } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth();
    const [selectedUser, setSelectedUser] = useState<string | null>(null);

    const handleLogin = (userId: string) => {
        setSelectedUser(userId);
        login(userId);
        // Brief delay for visual feedback
        setTimeout(() => {
            router.push('/dashboard');
        }, 300);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
            <div className="w-full max-w-4xl">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 mb-6">
                        <BarChart3 className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-4xl font-bold text-white mb-3">
                        Sales Performance Dashboard
                    </h1>
                    <p className="text-slate-400 text-lg">
                        Select a user to view their personalized dashboard
                    </p>
                </div>

                {/* Manager Login */}
                <div className="mb-8">
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Manager View (Full Access)
                    </h2>
                    <button
                        onClick={() => handleLogin('manager')}
                        className={`w-full p-6 rounded-xl border-2 transition-all ${selectedUser === 'manager'
                                ? 'border-blue-500 bg-blue-500/10'
                                : 'border-slate-700 bg-slate-800/50 hover:border-blue-500/50 hover:bg-slate-800'
                            }`}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                                    <Users className="h-6 w-6 text-white" />
                                </div>
                                <div className="text-left">
                                    <p className="text-lg font-semibold text-white">Sales Manager</p>
                                    <p className="text-sm text-slate-400">View all reps • Edit quotas • Full analytics</p>
                                </div>
                            </div>
                            <ChevronRight className={`h-6 w-6 transition-transform ${selectedUser === 'manager' ? 'text-blue-500 translate-x-1' : 'text-slate-500'
                                }`} />
                        </div>
                    </button>
                </div>

                {/* Individual Rep Login */}
                <div>
                    <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Individual Rep View (Personal Dashboard)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {DEMO_USERS.reps.map((rep) => (
                            <button
                                key={rep.id}
                                onClick={() => handleLogin(rep.id)}
                                className={`p-4 rounded-xl border-2 transition-all text-left ${selectedUser === rep.id
                                        ? 'border-blue-500 bg-blue-500/10'
                                        : 'border-slate-700 bg-slate-800/50 hover:border-slate-600 hover:bg-slate-800'
                                    }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold text-sm ${rep.role === 'SDR'
                                                ? 'bg-gradient-to-br from-amber-400 to-amber-600'
                                                : 'bg-gradient-to-br from-blue-400 to-blue-600'
                                            }`}>
                                            {rep.name.split(' ').map(n => n[0]).join('')}
                                        </div>
                                        <div>
                                            <p className="font-medium text-white">{rep.name}</p>
                                            <p className="text-xs text-slate-400">{rep.role} • {rep.region}</p>
                                        </div>
                                    </div>
                                    <ChevronRight className={`h-5 w-5 transition-transform ${selectedUser === rep.id ? 'text-blue-500 translate-x-1' : 'text-slate-600'
                                        }`} />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-12 text-center">
                    <p className="text-sm text-slate-500">
                        Sales Engineering Portfolio Demo • Role-Based Access Control
                    </p>
                </div>
            </div>
        </div>
    );
}
