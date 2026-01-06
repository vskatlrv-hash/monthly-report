'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    flexRender,
    ColumnDef,
    SortingState,
    RowData,
} from '@tanstack/react-table';
import { MonthlyReportRow, AnnualReportRow, ViewMode, getPerformanceStatus } from '@/types';
import { EditableCell } from './editable-cell';
import { formatCurrency, formatPercentage, getMonthShortName, cn } from '@/lib/utils';
import { exportData } from '@/lib/export';
import { ArrowUpDown, TrendingUp, TrendingDown, Minus, Download, FileSpreadsheet, FileText } from 'lucide-react';

// Extend TanStack Table with custom metadata
declare module '@tanstack/react-table' {
    interface TableMeta<TData extends RowData> {
        updateQuota: (repId: string, month: number, newQuota: number) => void;
    }
}

interface SalesGridProps {
    initialData: MonthlyReportRow[];
    viewMode: ViewMode;
    selectedMonth?: number;
    onDataChange?: (data: MonthlyReportRow[]) => void;
    canEdit?: boolean;
}

// Progress bar for achievement visualization
function AchievementBar({ rate }: { rate: number }) {
    const getColor = () => {
        if (rate >= 100) return 'bg-emerald-500';
        if (rate >= 80) return 'bg-blue-500';
        if (rate >= 50) return 'bg-amber-500';
        return 'bg-red-500';
    };

    const cappedRate = Math.min(rate, 100);

    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                    className={`h-full ${getColor()} transition-all duration-300`}
                    style={{ width: `${cappedRate}%` }}
                />
            </div>
            <span className={cn(
                'text-xs font-semibold min-w-[45px] text-right',
                rate >= 100 ? 'text-emerald-600' : rate >= 80 ? 'text-blue-600' : rate >= 50 ? 'text-amber-600' : 'text-red-600'
            )}>
                {formatPercentage(rate)}
            </span>
        </div>
    );
}

// Status badge component
function StatusBadge({ status }: { status: MonthlyReportRow['status'] }) {
    const styles = {
        'Overachiever': 'bg-emerald-100 text-emerald-700 border-emerald-200',
        'On Track': 'bg-blue-100 text-blue-700 border-blue-200',
        'At Risk': 'bg-amber-100 text-amber-700 border-amber-200',
        'Behind': 'bg-red-100 text-red-700 border-red-200',
    };

    const icons = {
        'Overachiever': <TrendingUp className="h-3 w-3" />,
        'On Track': <Minus className="h-3 w-3" />,
        'At Risk': <TrendingDown className="h-3 w-3" />,
        'Behind': <TrendingDown className="h-3 w-3" />,
    };

    return (
        <span className={cn(
            'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border',
            styles[status]
        )}>
            {icons[status]}
            {status}
        </span>
    );
}

export function SalesGrid({ initialData, viewMode, selectedMonth, onDataChange, canEdit = true }: SalesGridProps) {
    const [data, setData] = useState<MonthlyReportRow[]>(initialData);
    const [sorting, setSorting] = useState<SortingState>([]);

    // Sync internal data with parent when initialData changes
    useEffect(() => {
        setData(initialData);
    }, [initialData]);

    // Filter data based on view mode and selected month
    const filteredData = useMemo(() => {
        if (viewMode === 'monthly' && selectedMonth) {
            return data.filter(row => row.periodMonth === selectedMonth);
        }
        return data;
    }, [data, viewMode, selectedMonth]);

    // Aggregate data for annual view - group by repName to handle uploaded data
    const aggregatedData = useMemo(() => {
        if (viewMode !== 'annual') return filteredData;

        const grouped = new Map<string, MonthlyReportRow>();

        data.forEach(row => {
            // Group by repName instead of repId to handle uploaded data with unique IDs
            const key = row.repName;
            const existing = grouped.get(key);
            if (existing) {
                existing.quota += row.quota;
                existing.actual += row.actual;
            } else {
                grouped.set(key, {
                    ...row,
                    periodMonth: 0, // 0 indicates annual
                });
            }
        });

        // Recalculate derived fields
        return Array.from(grouped.values()).map(row => ({
            ...row,
            achievementRate: row.quota > 0 ? (row.actual / row.quota) * 100 : 0,
            remaining: Math.max(0, row.quota - row.actual),
            status: getPerformanceStatus(row.quota > 0 ? (row.actual / row.quota) * 100 : 0),
        }));
    }, [data, viewMode, filteredData]);

    // Handler for quota updates
    const updateQuota = useCallback((repId: string, month: number, newQuota: number) => {
        const updated = data.map(row => {
            if (row.repId === repId && row.periodMonth === month) {
                const achievementRate = newQuota > 0 ? (row.actual / newQuota) * 100 : 0;
                return {
                    ...row,
                    quota: newQuota,
                    achievementRate,
                    remaining: Math.max(0, newQuota - row.actual),
                    status: getPerformanceStatus(achievementRate, row.periodMonth, row.periodYear),
                };
            }
            return row;
        });
        setData(updated);
        // Call parent callback after state update is scheduled
        setTimeout(() => onDataChange?.(updated), 0);
    }, [data, onDataChange]);

    // Column definitions
    const columns = useMemo<ColumnDef<MonthlyReportRow>[]>(() => [
        {
            accessorKey: 'repName',
            header: ({ column }) => (
                <button
                    className="flex items-center gap-1 hover:text-blue-600"
                    onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                >
                    Sales Rep
                    <ArrowUpDown className="h-4 w-4" />
                </button>
            ),
            cell: ({ row }) => (
                <div>
                    <div className="font-medium text-slate-900">{row.original.repName}</div>
                    <div className="text-xs text-slate-500">{row.original.region}</div>
                </div>
            ),
        },
        ...(viewMode === 'monthly' ? [{
            accessorKey: 'periodMonth',
            header: 'Month',
            cell: ({ row }: { row: { original: MonthlyReportRow } }) => (
                <span className="font-medium text-slate-600">
                    {getMonthShortName(row.original.periodMonth)} {row.original.periodYear}
                </span>
            ),
        }] : []),
        {
            accessorKey: 'quota',
            header: ({ column }) => (
                <button
                    className="flex items-center gap-1 hover:text-blue-600"
                    onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                >
                    Quota
                    <ArrowUpDown className="h-4 w-4" />
                </button>
            ),
            cell: ({ row, table }) => (
                canEdit ? (
                    <EditableCell
                        value={row.original.quota}
                        onSave={(newValue) => {
                            table.options.meta?.updateQuota(
                                row.original.repId,
                                row.original.periodMonth,
                                newValue
                            );
                        }}
                        format="currency"
                    />
                ) : (
                    <div className="text-right font-mono">
                        {formatCurrency(row.original.quota)}
                    </div>
                )
            ),
        },
        {
            accessorKey: 'actual',
            header: ({ column }) => (
                <button
                    className="flex items-center gap-1 hover:text-blue-600"
                    onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                >
                    Actual
                    <ArrowUpDown className="h-4 w-4" />
                </button>
            ),
            cell: ({ row }) => (
                <div className="text-right font-mono">
                    {formatCurrency(row.original.actual)}
                </div>
            ),
        },
        {
            accessorKey: 'achievementRate',
            header: ({ column }) => (
                <button
                    className="flex items-center gap-1 hover:text-blue-600"
                    onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                >
                    Achievement
                    <ArrowUpDown className="h-4 w-4" />
                </button>
            ),
            cell: ({ row }) => (
                <div className="min-w-[150px]">
                    <AchievementBar rate={row.original.achievementRate} />
                </div>
            ),
        },
        {
            accessorKey: 'remaining',
            header: 'Remaining',
            cell: ({ row }) => (
                <div className={cn(
                    'text-right font-mono',
                    row.original.remaining > 0 ? 'text-slate-600' : 'text-emerald-600 font-semibold'
                )}>
                    {row.original.remaining > 0 ? formatCurrency(row.original.remaining) : 'Target Met!'}
                </div>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
    ], [viewMode]);

    const table = useReactTable({
        data: aggregatedData,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        meta: {
            updateQuota,
        },
    });

    return (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead>
                        {table.getHeaderGroups().map(headerGroup => (
                            <tr key={headerGroup.id} className="bg-slate-50 border-b border-slate-200">
                                {headerGroup.headers.map(header => (
                                    <th
                                        key={header.id}
                                        className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider"
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {table.getRowModel().rows.map(row => (
                            <tr
                                key={row.id}
                                className="hover:bg-slate-50 transition-colors"
                            >
                                {row.getVisibleCells().map(cell => (
                                    <td
                                        key={cell.id}
                                        className="px-4 py-3 text-sm text-slate-700"
                                    >
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Footer with totals and export */}
            <div className="bg-slate-50 border-t border-slate-200 px-4 py-3">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">
                        Showing {aggregatedData.length} {viewMode === 'annual' ? 'reps' : 'records'}
                    </span>
                    <div className="flex items-center gap-6">
                        <div className="flex gap-6 text-slate-600">
                            <span>
                                <strong>Total Quota:</strong> {formatCurrency(aggregatedData.reduce((sum, row) => sum + row.quota, 0))}
                            </span>
                            <span>
                                <strong>Total Actual:</strong> {formatCurrency(aggregatedData.reduce((sum, row) => sum + row.actual, 0))}
                            </span>
                        </div>
                        <div className="flex gap-2 border-l border-slate-300 pl-4">
                            <button
                                onClick={() => exportData(aggregatedData, 'xlsx', viewMode)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                                title="Export to Excel"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                Excel
                            </button>
                            <button
                                onClick={() => exportData(aggregatedData, 'csv', viewMode)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                                title="Export to CSV"
                            >
                                <FileText className="h-4 w-4" />
                                CSV
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
