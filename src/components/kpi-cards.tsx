'use client';

import { formatCurrency, formatPercentage } from '@/lib/utils';
import { TrendingUp, TrendingDown, Target, DollarSign, Percent, AlertTriangle } from 'lucide-react';

interface KPICardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ReactNode;
    trend?: 'up' | 'down' | 'neutral';
    trendValue?: string;
    variant?: 'default' | 'success' | 'warning' | 'danger';
}

function KPICard({ title, value, subtitle, icon, trend, trendValue, variant = 'default' }: KPICardProps) {
    const variantStyles = {
        default: 'bg-white border-slate-200',
        success: 'bg-emerald-50 border-emerald-200',
        warning: 'bg-amber-50 border-amber-200',
        danger: 'bg-red-50 border-red-200',
    };

    const iconStyles = {
        default: 'bg-slate-100 text-slate-600',
        success: 'bg-emerald-100 text-emerald-600',
        warning: 'bg-amber-100 text-amber-600',
        danger: 'bg-red-100 text-red-600',
    };

    return (
        <div className={`rounded-xl border-2 p-6 shadow-sm transition-all hover:shadow-md ${variantStyles[variant]}`}>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-slate-500 uppercase tracking-wide">{title}</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
                    {subtitle && (
                        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                    )}
                    {trend && trendValue && (
                        <div className={`mt-2 flex items-center gap-1 text-sm font-medium ${trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-600' : 'text-slate-500'
                            }`}>
                            {trend === 'up' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            <span>{trendValue}</span>
                        </div>
                    )}
                </div>
                <div className={`rounded-lg p-3 ${iconStyles[variant]}`}>
                    {icon}
                </div>
            </div>
        </div>
    );
}

interface KPICardsProps {
    totalQuota: number;
    totalRevenue: number;
    teamAttainment: number;
    atRiskCount: number;
    isPersonalView?: boolean;
}

export function KPICards({ totalQuota, totalRevenue, teamAttainment, atRiskCount, isPersonalView = false }: KPICardsProps) {
    const getAttainmentVariant = (rate: number): 'success' | 'warning' | 'danger' => {
        if (rate >= 80) return 'success';
        if (rate >= 50) return 'warning';
        return 'danger';
    };

    return (
        <div className={`grid grid-cols-1 md:grid-cols-2 ${isPersonalView ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-6 mb-8`}>
            <KPICard
                title={isPersonalView ? 'My Annual Quota' : 'Total Team Quota'}
                value={formatCurrency(totalQuota)}
                subtitle="Annual Target"
                icon={<Target className="h-6 w-6" />}
                variant="default"
            />

            <KPICard
                title={isPersonalView ? 'My Revenue' : 'Revenue Booked'}
                value={formatCurrency(totalRevenue)}
                subtitle="Closed Won Deals"
                icon={<DollarSign className="h-6 w-6" />}
                trend={totalRevenue >= totalQuota ? 'up' : 'down'}
                trendValue={`${formatPercentage(teamAttainment)} of target`}
                variant={getAttainmentVariant(teamAttainment)}
            />

            <KPICard
                title={isPersonalView ? 'My Attainment' : 'Team Attainment'}
                value={formatPercentage(teamAttainment)}
                subtitle="Overall Performance"
                icon={<Percent className="h-6 w-6" />}
                variant={getAttainmentVariant(teamAttainment)}
            />

            {!isPersonalView && (
                <KPICard
                    title="At Risk Reps"
                    value={atRiskCount}
                    subtitle="Below 50% attainment"
                    icon={<AlertTriangle className="h-6 w-6" />}
                    variant={atRiskCount > 0 ? 'danger' : 'success'}
                />
            )}
        </div>
    );
}
