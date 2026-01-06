'use client';

import { useMemo } from 'react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell,
    Legend,
} from 'recharts';
import { MonthlyReportRow } from '@/types';
import { formatCurrency, getMonthShortName } from '@/lib/utils';

interface PerformanceChartProps {
    data: MonthlyReportRow[];
}

// Color palette for reps
const REP_COLORS = [
    '#3b82f6', // blue
    '#10b981', // emerald
    '#f59e0b', // amber
    '#ef4444', // red
    '#8b5cf6', // violet
    '#ec4899', // pink
    '#06b6d4', // cyan
    '#84cc16', // lime
    '#f97316', // orange
    '#6366f1', // indigo
];

// Custom tooltip for charts
const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-white p-3 rounded-lg shadow-lg border border-slate-200">
                <p className="font-semibold text-slate-700 mb-2">{label}</p>
                {payload.map((entry, index) => (
                    <p key={index} className="text-sm" style={{ color: entry.color }}>
                        {entry.name}: {formatCurrency(entry.value)}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

// Team Revenue Trend Chart
export function RevenueTrendChart({ data }: PerformanceChartProps) {
    const chartData = useMemo(() => {
        const monthlyTotals: Record<number, { quota: number; actual: number }> = {};

        data.forEach(row => {
            if (!monthlyTotals[row.periodMonth]) {
                monthlyTotals[row.periodMonth] = { quota: 0, actual: 0 };
            }
            monthlyTotals[row.periodMonth].quota += row.quota;
            monthlyTotals[row.periodMonth].actual += row.actual;
        });

        return Object.entries(monthlyTotals)
            .map(([month, values]) => ({
                month: getMonthShortName(parseInt(month)),
                monthNum: parseInt(month),
                Quota: values.quota,
                Actual: values.actual,
            }))
            .sort((a, b) => a.monthNum - b.monthNum);
    }, [data]);

    return (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Team Performance Trend
            </h3>
            <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorQuota" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
                        <YAxis
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                        <Area
                            type="monotone"
                            dataKey="Quota"
                            stroke="#94a3b8"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorQuota)"
                        />
                        <Area
                            type="monotone"
                            dataKey="Actual"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorActual)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

// Rep Comparison Bar Chart
export function RepComparisonChart({ data }: PerformanceChartProps) {
    const chartData = useMemo(() => {
        // Aggregate by rep
        const repTotals: Record<string, { name: string; quota: number; actual: number }> = {};

        data.forEach(row => {
            if (!repTotals[row.repId]) {
                repTotals[row.repId] = {
                    name: row.repName.split(' ')[0], // First name only
                    quota: 0,
                    actual: 0
                };
            }
            repTotals[row.repId].quota += row.quota;
            repTotals[row.repId].actual += row.actual;
        });

        return Object.values(repTotals)
            .map(rep => ({
                ...rep,
                attainment: rep.quota > 0 ? (rep.actual / rep.quota) * 100 : 0,
            }))
            .sort((a, b) => b.attainment - a.attainment);
    }, [data]);

    const getBarColor = (attainment: number) => {
        if (attainment >= 100) return '#10b981'; // emerald
        if (attainment >= 80) return '#3b82f6'; // blue
        if (attainment >= 50) return '#f59e0b'; // amber
        return '#ef4444'; // red
    };

    return (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Rep Attainment Ranking
            </h3>
            <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={true} vertical={false} />
                        <XAxis
                            type="number"
                            domain={[0, 120]}
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            tickFormatter={(value) => `${value}%`}
                        />
                        <YAxis
                            type="category"
                            dataKey="name"
                            tick={{ fill: '#64748b', fontSize: 12 }}
                            width={60}
                        />
                        <Tooltip
                            formatter={(value) => {
                                const numValue = typeof value === 'number' ? value : 0;
                                return [`${numValue.toFixed(1)}%`, 'Attainment'];
                            }}
                            contentStyle={{
                                backgroundColor: 'white',
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px'
                            }}
                        />
                        <Bar dataKey="attainment" radius={[0, 4, 4, 0]}>
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getBarColor(entry.attainment)} />
                            ))}
                        </Bar>
                        {/* Reference line at 100% */}
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#e2e8f0"
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-4 flex justify-center gap-4 text-xs">
                <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-emerald-500"></span> ≥100%
                </span>
                <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-blue-500"></span> 80-99%
                </span>
                <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-amber-500"></span> 50-79%
                </span>
                <span className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-red-500"></span> &lt;50%
                </span>
            </div>
        </div>
    );
}
