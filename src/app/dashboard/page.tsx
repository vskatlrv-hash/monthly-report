'use client';

import { useState, useMemo, useEffect, useCallback, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SalesGrid } from '@/components/sales-grid';
import { KPICards } from '@/components/kpi-cards';
import { ViewToggle } from '@/components/view-toggle';
import { RevenueTrendChart, RepComparisonChart } from '@/components/performance-charts';
import { AddDealModal } from '@/components/add-deal-modal';
import { AuditLogPanel } from '@/components/audit-log-panel';
import { FileUploadModal } from '@/components/file-upload-modal';
import { computeMonthlyReportData } from '@/lib/mock-data';
import { fetchMonthlyPerformance, addTransaction, updateQuota } from '@/lib/supabase/actions';
import { useAuth } from '@/lib/auth-context';
import { ViewMode, MonthlyReportRow, getPerformanceStatus } from '@/types';
import { LogOut, Shield, User, Plus, RefreshCw, Database, AlertCircle, History, Upload } from 'lucide-react';

export default function DashboardPage() {
    const router = useRouter();
    const { currentUser, logout, isManager } = useAuth();
    const [viewMode, setViewMode] = useState<ViewMode>('monthly');
    const [selectedMonth, setSelectedMonth] = useState(1);
    const [masterData, setMasterData] = useState<MonthlyReportRow[]>([]);
    const [isAddDealModalOpen, setIsAddDealModalOpen] = useState(false);
    const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);
    const [isFileUploadOpen, setIsFileUploadOpen] = useState(false);
    const [isUsingUploadedData, setIsUsingUploadedData] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isUsingSupabase, setIsUsingSupabase] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    // Redirect to login if not authenticated
    useEffect(() => {
        if (!currentUser) {
            router.push('/login');
        }
    }, [currentUser, router]);

    // Fetch data from Supabase or fallback to mock data
    const loadData = useCallback(async () => {
        if (!currentUser) return;

        setIsLoading(true);
        setError(null);

        try {
            // Try to fetch from Supabase
            const repIdFilter = isManager ? undefined : currentUser.id;
            const data = await fetchMonthlyPerformance(2025, repIdFilter);

            if (data && data.length > 0) {
                setMasterData(data);
                setIsUsingSupabase(true);
            } else {
                // Fallback to mock data if no data in Supabase
                console.log('No Supabase data, using mock data');
                const mockData = computeMonthlyReportData();
                const filteredMock = isManager ? mockData : mockData.filter(r => r.repId === currentUser.id);
                setMasterData(filteredMock);
                setIsUsingSupabase(false);
            }
        } catch (err) {
            console.error('Error fetching from Supabase:', err);
            // Fallback to mock data on error
            const mockData = computeMonthlyReportData();
            const filteredMock = isManager ? mockData : mockData.filter(r => r.repId === currentUser.id);
            setMasterData(filteredMock);
            setIsUsingSupabase(false);
            setError('Using demo data (Supabase connection failed)');
        } finally {
            setIsLoading(false);
        }
    }, [currentUser, isManager]);

    // Load data on mount and when user changes
    useEffect(() => {
        loadData();
    }, [loadData]);

    // Filter data based on user role
    const displayData = useMemo(() => {
        if (!currentUser) return [];
        return masterData;
    }, [masterData, currentUser]);

    // Calculate KPI metrics
    const kpiMetrics = useMemo(() => {
        const yearData = displayData;

        const repAggregates = new Map<string, { quota: number; actual: number }>();
        yearData.forEach(row => {
            const existing = repAggregates.get(row.repId);
            if (existing) {
                existing.quota += row.quota;
                existing.actual += row.actual;
            } else {
                repAggregates.set(row.repId, { quota: row.quota, actual: row.actual });
            }
        });

        const totalQuota = Array.from(repAggregates.values()).reduce((sum, r) => sum + r.quota, 0);
        const totalRevenue = Array.from(repAggregates.values()).reduce((sum, r) => sum + r.actual, 0);
        const teamAttainment = totalQuota > 0 ? (totalRevenue / totalQuota) * 100 : 0;

        const atRiskCount = Array.from(repAggregates.values()).filter(r => {
            const rate = r.quota > 0 ? (r.actual / r.quota) * 100 : 0;
            return rate < 50;
        }).length;

        return {
            totalQuota,
            totalRevenue,
            teamAttainment,
            atRiskCount,
        };
    }, [displayData]);

    // Handle grid data changes (quota edits by manager)
    const handleDataChange = useCallback(async (updatedData: MonthlyReportRow[]) => {
        if (!isManager) return;

        // Find what changed and persist to Supabase
        const changedRows = updatedData.filter((newRow, idx) => {
            const oldRow = masterData[idx];
            return oldRow && newRow.quota !== oldRow.quota;
        });

        // Optimistic update
        setMasterData(updatedData);

        // Persist to Supabase if connected
        if (isUsingSupabase && changedRows.length > 0) {
            for (const row of changedRows) {
                const result = await updateQuota(row.repId, row.periodMonth, row.periodYear, row.quota);
                if (!result.success) {
                    console.error('Failed to update quota:', result.error);
                }
            }
        }
    }, [isManager, masterData, isUsingSupabase]);

    // Handle adding a new deal
    const handleAddDeal = useCallback(async (dealName: string, amount: number, closeDate: string) => {
        if (!currentUser) return;

        const dealMonth = new Date(closeDate).getMonth() + 1;
        const dealYear = new Date(closeDate).getFullYear();

        // Optimistic update
        setMasterData(prevData => {
            return prevData.map(row => {
                if (row.repId === currentUser.id &&
                    row.periodMonth === dealMonth &&
                    row.periodYear === dealYear) {
                    const newActual = row.actual + amount;
                    const newAchievementRate = row.quota > 0 ? (newActual / row.quota) * 100 : 0;
                    return {
                        ...row,
                        actual: newActual,
                        achievementRate: newAchievementRate,
                        remaining: Math.max(0, row.quota - newActual),
                        status: getPerformanceStatus(newAchievementRate, dealMonth, dealYear),
                    };
                }
                return row;
            });
        });

        // Persist to Supabase
        if (isUsingSupabase) {
            startTransition(async () => {
                const result = await addTransaction(currentUser.id, dealName, amount, closeDate, 'Closed Won');
                if (!result.success) {
                    console.error('Failed to add transaction:', result.error);
                    // Reload data to get accurate state
                    loadData();
                }
            });
        }

        setIsAddDealModalOpen(false);
    }, [currentUser, isUsingSupabase, loadData]);

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    const handleRefresh = () => {
        setIsUsingUploadedData(false);
        loadData();
    };

    // Handle data imported from file upload
    const handleFileUpload = useCallback((uploadedData: MonthlyReportRow[]) => {
        setMasterData(uploadedData);
        setIsUsingUploadedData(true);
        setIsUsingSupabase(false);
        setError(null);
    }, []);

    if (!currentUser) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                <div className="animate-pulse text-slate-500">Redirecting to login...</div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                <div className="flex items-center gap-3 text-slate-500">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span>Loading dashboard...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900">
                                {isManager ? 'Sales Performance Dashboard' : `My Dashboard`}
                            </h1>
                            <div className="flex items-center gap-3 mt-1">
                                <p className="text-sm text-slate-500">
                                    {isManager
                                        ? 'Team-wide quota management and performance tracking'
                                        : `Personal performance tracking for ${currentUser.name}`
                                    }
                                </p>
                                {/* Database Status Badge */}
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${isUsingUploadedData
                                    ? 'bg-blue-100 text-blue-700'
                                    : isUsingSupabase
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-amber-100 text-amber-700'
                                    }`}>
                                    {isUsingUploadedData ? <Upload className="h-3 w-3" /> : <Database className="h-3 w-3" />}
                                    {isUsingUploadedData ? 'Uploaded Data' : isUsingSupabase ? 'Supabase Connected' : 'Demo Mode'}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            {/* Error Banner */}
                            {error && (
                                <div className="flex items-center gap-2 text-amber-600 text-sm">
                                    <AlertCircle className="h-4 w-4" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Add Deal Button for Reps */}
                            {!isManager && (
                                <button
                                    onClick={() => setIsAddDealModalOpen(true)}
                                    disabled={isPending}
                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors shadow-sm disabled:opacity-50"
                                >
                                    <Plus className="h-4 w-4" />
                                    Log Deal
                                </button>
                            )}

                            {/* Audit Log Button - Managers only */}
                            {isManager && (
                                <button
                                    onClick={() => setIsAuditLogOpen(true)}
                                    className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                                    title="View Audit Log"
                                >
                                    <History className="h-4 w-4" />
                                    <span className="text-sm font-medium">Audit Log</span>
                                </button>
                            )}

                            {/* Upload Data Button - Managers only */}
                            {isManager && (
                                <button
                                    onClick={() => setIsFileUploadOpen(true)}
                                    className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg transition-colors"
                                    title="Upload Excel/CSV File"
                                >
                                    <Upload className="h-4 w-4" />
                                    <span className="text-sm font-medium">Upload</span>
                                </button>
                            )}

                            {/* Refresh Button */}
                            <button
                                onClick={handleRefresh}
                                disabled={isLoading}
                                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Refresh Data"
                            >
                                <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
                            </button>

                            <div className="text-right">
                                <p className="text-xs text-slate-500">Fiscal Year</p>
                                <p className="text-lg font-semibold text-slate-800">2025</p>
                            </div>

                            {/* User Badge */}
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200">
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center text-white font-semibold text-sm ${isManager
                                    ? 'bg-gradient-to-br from-emerald-400 to-emerald-600'
                                    : 'bg-gradient-to-br from-blue-400 to-blue-600'
                                    }`}>
                                    {isManager ? <Shield className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-medium text-slate-800">{currentUser.name}</p>
                                    <p className="text-xs text-slate-500">
                                        {isManager ? 'Manager' : `${currentUser.role} • ${currentUser.region}`}
                                    </p>
                                </div>
                            </div>

                            {/* Logout Button */}
                            <button
                                onClick={handleLogout}
                                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                title="Switch User"
                            >
                                <LogOut className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* KPI Cards */}
                <KPICards
                    totalQuota={kpiMetrics.totalQuota}
                    totalRevenue={kpiMetrics.totalRevenue}
                    teamAttainment={kpiMetrics.teamAttainment}
                    atRiskCount={kpiMetrics.atRiskCount}
                    isPersonalView={!isManager}
                />

                {/* View Controls */}
                {isManager ? (
                    <ViewToggle
                        viewMode={viewMode}
                        onViewModeChange={setViewMode}
                        selectedMonth={selectedMonth}
                        onMonthChange={setSelectedMonth}
                    />
                ) : (
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 p-1">
                            <button
                                onClick={() => setViewMode('monthly')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'monthly'
                                    ? 'bg-blue-500 text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                Monthly
                            </button>
                            <button
                                onClick={() => setViewMode('annual')}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'annual'
                                    ? 'bg-blue-500 text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                Annual Summary
                            </button>
                        </div>
                        {viewMode === 'monthly' && (
                            <select
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm"
                            >
                                {Array.from({ length: 12 }, (_, i) => (
                                    <option key={i + 1} value={i + 1}>
                                        {new Date(2025, i).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                )}

                {/* Sales Grid */}
                <SalesGrid
                    key={`${currentUser.id}-${masterData.reduce((s, r) => s + r.actual, 0)}`}
                    initialData={displayData}
                    viewMode={viewMode}
                    selectedMonth={selectedMonth}
                    onDataChange={handleDataChange}
                    canEdit={isManager}
                />

                {/* Performance Charts */}
                {isManager ? (
                    <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <RevenueTrendChart data={displayData} />
                        <RepComparisonChart data={displayData} />
                    </div>
                ) : (
                    <div className="mt-8">
                        <RevenueTrendChart data={displayData} />
                    </div>
                )}

                {/* Footer */}
                <footer className="mt-8 text-center text-sm text-slate-500">
                    <p>
                        Sales Engineering Portfolio • {isUsingSupabase ? 'Connected to Supabase' : 'Demo Mode'}
                    </p>
                    <p className="mt-1 text-xs">
                        {isManager
                            ? 'Click on any Quota cell to edit • Changes persist to database'
                            : 'Click "Log Deal" to add closed won deals • Data syncs across all users'
                        }
                    </p>
                </footer>
            </main>

            {/* Add Deal Modal */}
            <AddDealModal
                isOpen={isAddDealModalOpen}
                onClose={() => setIsAddDealModalOpen(false)}
                onSubmit={handleAddDeal}
                repName={currentUser.name}
            />

            {/* Audit Log Panel */}
            <AuditLogPanel
                isOpen={isAuditLogOpen}
                onClose={() => setIsAuditLogOpen(false)}
            />

            {/* File Upload Modal */}
            <FileUploadModal
                isOpen={isFileUploadOpen}
                onClose={() => setIsFileUploadOpen(false)}
                onDataLoaded={handleFileUpload}
            />
        </div>
    );
}
