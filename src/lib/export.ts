'use client';

import * as XLSX from 'xlsx';
import { MonthlyReportRow } from '@/types';

// Format currency for export
const formatCurrency = (value: number): string => {
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

// Format percentage for export
const formatPercentage = (value: number): string => {
    return `${value.toFixed(1)}%`;
};

// Transform data for export (human-readable format)
function prepareExportData(data: MonthlyReportRow[], viewMode: 'monthly' | 'annual' = 'monthly') {
    return data.map(row => ({
        'Rep Name': row.repName,
        'Region': row.region,
        'Period': viewMode === 'annual' ? '2025 Annual' : `${new Date(2025, row.periodMonth - 1).toLocaleDateString('en-US', { month: 'long' })} 2025`,
        'Quota': formatCurrency(row.quota),
        'Actual': formatCurrency(row.actual),
        'Achievement': formatPercentage(row.achievementRate),
        'Remaining': formatCurrency(row.remaining),
        'Status': row.status,
    }));
}

// Helper to trigger download using native browser API
function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Export to CSV
export function exportToCSV(data: MonthlyReportRow[], filename: string = 'sales-report', viewMode: 'monthly' | 'annual' = 'monthly') {
    try {
        if (!data || data.length === 0) {
            alert('No data to export');
            return;
        }

        const exportData = prepareExportData(data, viewMode);

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(exportData);

        // Generate CSV
        const csv = XLSX.utils.sheet_to_csv(ws);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });

        // Download using native method
        downloadBlob(blob, `${filename}.csv`);

        console.log('CSV export successful:', filename);
    } catch (error) {
        console.error('CSV export failed:', error);
        alert('Failed to export CSV. Please try again.');
    }
}

// Export to Excel (.xlsx)
export function exportToExcel(data: MonthlyReportRow[], filename: string = 'sales-report', viewMode: 'monthly' | 'annual' = 'monthly') {
    try {
        if (!data || data.length === 0) {
            alert('No data to export');
            return;
        }

        const exportData = prepareExportData(data, viewMode);

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(exportData);

        // Set column widths
        ws['!cols'] = [
            { wch: 18 },  // Rep Name
            { wch: 10 },  // Region
            { wch: 15 },  // Period
            { wch: 12 },  // Quota
            { wch: 12 },  // Actual
            { wch: 12 },  // Achievement
            { wch: 12 },  // Remaining
            { wch: 12 },  // Status
        ];

        // Create workbook
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sales Report');

        // Generate Excel file
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

        // Download using native method
        downloadBlob(blob, `${filename}.xlsx`);

        console.log('Excel export successful:', filename);
    } catch (error) {
        console.error('Excel export failed:', error);
        alert('Failed to export Excel. Please try again.');
    }
}

// Export function that handles both formats
export function exportData(
    data: MonthlyReportRow[],
    format: 'csv' | 'xlsx' = 'xlsx',
    viewMode: 'monthly' | 'annual' = 'monthly'
) {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `sales-report-${viewMode}-${timestamp}`;

    console.log('Exporting data:', { format, viewMode, recordCount: data?.length });

    if (format === 'csv') {
        exportToCSV(data, filename, viewMode);
    } else {
        exportToExcel(data, filename, viewMode);
    }
}
