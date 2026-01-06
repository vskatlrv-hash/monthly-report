'use client';

import { useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { MonthlyReportRow, getPerformanceStatus } from '@/types';
import { Upload, FileSpreadsheet, X, AlertCircle, CheckCircle, Calendar, User, DollarSign } from 'lucide-react';

interface FileUploadProps {
    onDataLoaded: (data: MonthlyReportRow[]) => void;
    onClose: () => void;
    isOpen: boolean;
}

interface ParsedRow {
    repName: string;
    date: Date | null;
    actual: number;
}

// Parse date from various formats
function parseDate(value: unknown): Date | null {
    if (!value) return null;

    // If it's already a Date
    if (value instanceof Date) return value;

    // If it's a number (Excel serial date)
    if (typeof value === 'number') {
        // Excel dates are days since 1900-01-01
        const date = new Date((value - 25569) * 86400 * 1000);
        if (!isNaN(date.getTime())) return date;
    }

    // If it's a string, try to parse
    if (typeof value === 'string') {
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) return parsed;
    }

    return null;
}

export function FileUploadModal({ onDataLoaded, onClose, isOpen }: FileUploadProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [preview, setPreview] = useState<ParsedRow[]>([]);
    const [fileName, setFileName] = useState<string | null>(null);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const [defaultQuota, setDefaultQuota] = useState<number>(50000);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const parseFile = useCallback(async (file: File) => {
        setError(null);
        setFileName(file.name);
        setUploadedFile(file); // Store file for later use

        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

            // Get first sheet
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];

            // Convert to JSON
            const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

            if (rawData.length === 0) {
                setError('The file appears to be empty');
                return;
            }

            // Log column names for debugging
            console.log('Detected columns:', Object.keys(rawData[0]));

            // Try to map columns - only need Rep, Date, Actual
            const mappedData: ParsedRow[] = rawData.map((row, index) => {
                // Flexible column name matching
                const findColumn = (keys: string[]): unknown => {
                    for (const key of keys) {
                        const found = Object.keys(row).find(k =>
                            k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(key.toLowerCase().replace(/[^a-z0-9]/g, ''))
                        );
                        if (found && row[found] !== undefined) return row[found];
                    }
                    return undefined;
                };

                const repName = String(findColumn(['rep', 'name', 'salesperson', 'employee', 'ae']) || `Rep ${index + 1}`);
                const dateValue = findColumn(['date', 'closedate', 'close', 'period', 'month']);
                const date = parseDate(dateValue);
                const actual = Number(findColumn(['actual', 'revenue', 'sales', 'closed', 'booked', 'amount', 'deal']) || 0);

                return { repName, date, actual };
            });

            setPreview(mappedData.slice(0, 5)); // Show first 5 rows

        } catch (err) {
            console.error('File parse error:', err);
            setError('Failed to parse file. Please ensure it\'s a valid Excel or CSV file.');
        }
    }, []);

    const handleFile = useCallback((file: File) => {
        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'text/csv',
        ];

        if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
            setError('Please upload an Excel (.xlsx, .xls) or CSV file');
            return;
        }

        parseFile(file);
    }, [parseFile]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback(() => {
        setIsDragging(false);
    }, []);

    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleConfirmImport = useCallback(async () => {
        if (!uploadedFile) {
            setError('No file selected. Please upload a file first.');
            return;
        }

        try {
            const buffer = await uploadedFile.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

            // Group by rep and month to aggregate data
            const repMonthMap = new Map<string, { repName: string; month: number; year: number; actual: number }>();

            rawData.forEach((row, index) => {
                const findColumn = (keys: string[]): unknown => {
                    for (const key of keys) {
                        const found = Object.keys(row).find(k =>
                            k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(key.toLowerCase().replace(/[^a-z0-9]/g, ''))
                        );
                        if (found && row[found] !== undefined) return row[found];
                    }
                    return undefined;
                };

                const repName = String(findColumn(['rep', 'name', 'salesperson', 'employee', 'ae']) || `Rep ${index + 1}`);
                const dateValue = findColumn(['date', 'closedate', 'close', 'period', 'month']);
                const date = parseDate(dateValue) || new Date();
                const actual = Number(findColumn(['actual', 'revenue', 'sales', 'closed', 'booked', 'amount', 'deal']) || 0);

                const month = date.getMonth() + 1;
                const year = date.getFullYear();
                const key = `${repName}-${month}-${year}`;

                const existing = repMonthMap.get(key);
                if (existing) {
                    existing.actual += actual;
                } else {
                    repMonthMap.set(key, { repName, month, year, actual });
                }
            });

            // Convert to MonthlyReportRow format with admin-set quota
            const monthlyData: MonthlyReportRow[] = Array.from(repMonthMap.values()).map((data, index) => {
                const achievementRate = defaultQuota > 0 ? (data.actual / defaultQuota) * 100 : 0;

                return {
                    repId: `uploaded-${index + 1}`,
                    repName: data.repName,
                    region: 'Uploaded',
                    periodMonth: data.month,
                    periodYear: data.year,
                    quota: defaultQuota,
                    actual: data.actual,
                    achievementRate,
                    remaining: Math.max(0, defaultQuota - data.actual),
                    status: getPerformanceStatus(achievementRate, data.month, data.year),
                };
            });

            onDataLoaded(monthlyData);
            onClose();
        } catch (err) {
            console.error('Import error:', err);
            setError('Failed to import data');
        }
    }, [fileName, onDataLoaded, onClose, defaultQuota]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">Import Sales Data</h2>
                            <p className="text-sm text-slate-500">Upload Excel or CSV with Rep, Date, Revenue</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {/* Required Columns Info */}
                    <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                        <p className="text-sm font-medium text-blue-800 mb-2">Required columns in your file:</p>
                        <div className="flex flex-wrap gap-3 text-sm">
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded border border-blue-200 text-blue-700">
                                <User className="h-3.5 w-3.5" /> Sales Rep
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded border border-blue-200 text-blue-700">
                                <Calendar className="h-3.5 w-3.5" /> Date
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded border border-blue-200 text-blue-700">
                                <DollarSign className="h-3.5 w-3.5" /> Actual Revenue
                            </span>
                        </div>
                    </div>

                    {/* Drop Zone */}
                    <div
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        className={`
                            border-2 border-dashed rounded-xl p-8 text-center transition-all
                            ${isDragging
                                ? 'border-blue-400 bg-blue-50'
                                : 'border-slate-300 hover:border-slate-400 bg-slate-50'
                            }
                        `}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleInputChange}
                            className="hidden"
                        />

                        <Upload className={`h-12 w-12 mx-auto mb-4 ${isDragging ? 'text-blue-500' : 'text-slate-400'}`} />

                        {fileName ? (
                            <div className="flex items-center justify-center gap-2 text-emerald-600">
                                <CheckCircle className="h-5 w-5" />
                                <span className="font-medium">{fileName}</span>
                            </div>
                        ) : (
                            <>
                                <p className="text-slate-600 mb-2">
                                    Drag and drop your file here, or{' '}
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="text-blue-600 font-medium hover:underline"
                                    >
                                        browse
                                    </button>
                                </p>
                                <p className="text-sm text-slate-400">
                                    Supports .xlsx, .xls, and .csv files
                                </p>
                            </>
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-3 rounded-lg">
                            <AlertCircle className="h-5 w-5 flex-shrink-0" />
                            <p className="text-sm">{error}</p>
                        </div>
                    )}

                    {/* Preview */}
                    {preview.length > 0 && (
                        <div className="mt-6">
                            <h3 className="text-sm font-medium text-slate-700 mb-3">Preview (first 5 rows)</h3>
                            <div className="overflow-x-auto border border-slate-200 rounded-lg">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className="px-3 py-2 text-left text-slate-600">Sales Rep</th>
                                            <th className="px-3 py-2 text-left text-slate-600">Date</th>
                                            <th className="px-3 py-2 text-right text-slate-600">Actual Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {preview.map((row, i) => (
                                            <tr key={i}>
                                                <td className="px-3 py-2 text-slate-800">{row.repName}</td>
                                                <td className="px-3 py-2 text-slate-600">
                                                    {row.date ? row.date.toLocaleDateString() : 'N/A'}
                                                </td>
                                                <td className="px-3 py-2 text-right text-emerald-600 font-medium">
                                                    ${row.actual.toLocaleString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Default Quota Setting */}
                            <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
                                <label className="block text-sm font-medium text-amber-800 mb-2">
                                    Set Default Quota for All Reps
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-500">$</span>
                                    <input
                                        type="number"
                                        value={defaultQuota}
                                        onChange={(e) => setDefaultQuota(Number(e.target.value))}
                                        className="w-40 px-3 py-2 border border-amber-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-right"
                                    />
                                    <span className="text-sm text-amber-700">per month</span>
                                </div>
                                <p className="text-xs text-amber-600 mt-2">
                                    You can edit individual quotas in the grid after import
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-slate-600 hover:text-slate-800 font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirmImport}
                        disabled={preview.length === 0}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Import Data
                    </button>
                </div>
            </div>
        </div>
    );
}
