'use client';

import { ViewMode } from '@/types';
import { getMonthName } from '@/lib/utils';
import { Calendar, BarChart3 } from 'lucide-react';

interface ViewToggleProps {
    viewMode: ViewMode;
    onViewModeChange: (mode: ViewMode) => void;
    selectedMonth: number;
    onMonthChange: (month: number) => void;
}

export function ViewToggle({
    viewMode,
    onViewModeChange,
    selectedMonth,
    onMonthChange,
}: ViewToggleProps) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
                <button
                    onClick={() => onViewModeChange('monthly')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'monthly'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                >
                    <Calendar className="h-4 w-4" />
                    Monthly
                </button>
                <button
                    onClick={() => onViewModeChange('annual')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'annual'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                >
                    <BarChart3 className="h-4 w-4" />
                    Annual
                </button>
            </div>

            {/* Month Selector (only visible in monthly mode) */}
            {viewMode === 'monthly' && (
                <div className="flex items-center gap-3">
                    <label className="text-sm font-medium text-slate-600">Select Month:</label>
                    <select
                        value={selectedMonth}
                        onChange={(e) => onMonthChange(parseInt(e.target.value))}
                        className="px-4 py-2 border border-slate-200 rounded-lg bg-white text-slate-700 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={month}>
                                {getMonthName(month)} 2025
                            </option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );
}
