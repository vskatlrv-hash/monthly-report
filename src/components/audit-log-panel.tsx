'use client';

import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { fetchAuditLogs, AuditLogEntry } from '@/lib/supabase/actions';
import { History, ArrowRight, Edit3, Plus, RefreshCw, X } from 'lucide-react';

interface AuditLogPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AuditLogPanel({ isOpen, onClose }: AuditLogPanelProps) {
    const [logs, setLogs] = useState<AuditLogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (isOpen) {
            loadLogs();
        }
    }, [isOpen]);

    const loadLogs = async () => {
        setIsLoading(true);
        try {
            const data = await fetchAuditLogs(30);
            setLogs(data);
        } catch (err) {
            console.error('Failed to load audit logs:', err);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    const formatValue = (val: unknown): string => {
        if (val === null || val === undefined) return '-';
        if (typeof val === 'number') {
            return `$${val.toLocaleString()}`;
        }
        return String(val);
    };

    const getRepName = (values: Record<string, unknown> | null): string => {
        if (!values) return 'Unknown';
        const repId = values.rep_id as string;
        // Simple mapping - in real app would look up from state
        const repNames: Record<string, string> = {
            'rep-001': 'Sarah Chen',
            'rep-002': 'Marcus Johnson',
            'rep-003': 'Emily Rodriguez',
            'rep-004': 'David Kim',
            'rep-005': 'Jessica Taylor',
            'rep-006': 'Michael Brown',
            'rep-007': 'Amanda Lee',
            'rep-008': 'Chris Martinez',
            'rep-009': 'Nicole Wang',
            'rep-010': 'James Wilson',
        };
        return repNames[repId] || repId;
    };

    const getMonthName = (month: number): string => {
        return new Date(2025, month - 1).toLocaleDateString('en-US', { month: 'short' });
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/30 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Panel */}
            <div className="relative w-full max-w-md bg-white shadow-2xl overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                        <History className="h-5 w-5 text-slate-600" />
                        <h2 className="text-lg font-semibold text-slate-800">Audit Log</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={loadLogs}
                            disabled={isLoading}
                            className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                        >
                            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12 text-slate-500">
                            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
                            Loading audit logs...
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="text-center py-12 text-slate-500">
                            <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                            <p className="font-medium">No audit logs yet</p>
                            <p className="text-sm mt-1">Changes to quotas and deals will appear here</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {logs.map((log) => (
                                <div
                                    key={log.id}
                                    className="bg-slate-50 rounded-lg p-3 border border-slate-200"
                                >
                                    {/* Action Header */}
                                    <div className="flex items-center gap-2 mb-2">
                                        {log.action === 'UPDATE' ? (
                                            <div className="p-1 bg-amber-100 rounded">
                                                <Edit3 className="h-3.5 w-3.5 text-amber-600" />
                                            </div>
                                        ) : (
                                            <div className="p-1 bg-emerald-100 rounded">
                                                <Plus className="h-3.5 w-3.5 text-emerald-600" />
                                            </div>
                                        )}
                                        <span className="text-sm font-medium text-slate-700">
                                            {log.table_name === 'quotas' ? 'Quota' : 'Deal'} {log.action === 'INSERT' ? 'Added' : 'Updated'}
                                        </span>
                                        <span className="text-xs text-slate-400 ml-auto">
                                            {formatDistanceToNow(new Date(log.changed_at), { addSuffix: true })}
                                        </span>
                                    </div>

                                    {/* Details */}
                                    <div className="text-sm text-slate-600">
                                        <p className="font-medium text-slate-800">
                                            {getRepName(log.new_values || log.old_values)}
                                        </p>

                                        {log.table_name === 'quotas' && (
                                            <div className="mt-1">
                                                <span className="text-slate-500">
                                                    {log.new_values?.period_month ? getMonthName(Number(log.new_values.period_month)) : ''} 2025
                                                </span>
                                                {log.action === 'UPDATE' && log.old_values && log.new_values && (
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-slate-500 line-through">
                                                            {formatValue(log.old_values.target_amount)}
                                                        </span>
                                                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                                                        <span className="text-emerald-600 font-medium">
                                                            {formatValue(log.new_values.target_amount)}
                                                        </span>
                                                    </div>
                                                )}
                                                {log.action === 'INSERT' && log.new_values && (
                                                    <div className="mt-1 text-emerald-600 font-medium">
                                                        {formatValue(log.new_values.target_amount)}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {log.table_name === 'transactions' && log.new_values && (
                                            <div className="mt-1">
                                                <p className="text-slate-800">{String(log.new_values.deal_name || '')}</p>
                                                <p className="text-emerald-600 font-medium">
                                                    {formatValue(log.new_values.amount)}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-center text-xs text-slate-500">
                    Showing last 30 changes • Auto-tracked via database triggers
                </div>
            </div>
        </div>
    );
}
