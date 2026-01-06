'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, X } from 'lucide-react';

interface EditableCellProps {
    value: number;
    onSave: (newValue: number) => void;
    format?: 'currency' | 'number';
}

export function EditableCell({ value, onSave, format = 'currency' }: EditableCellProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(value.toString());

    useEffect(() => {
        setEditValue(value.toString());
    }, [value]);

    const handleSave = useCallback(() => {
        setIsEditing(false);
        const numValue = parseFloat(editValue.replace(/[^0-9.-]/g, ''));
        if (!isNaN(numValue) && numValue !== value) {
            onSave(numValue);
        } else {
            setEditValue(value.toString());
        }
    }, [editValue, value, onSave]);

    const handleCancel = useCallback(() => {
        setIsEditing(false);
        setEditValue(value.toString());
    }, [value]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleSave();
        } else if (e.key === 'Escape') {
            handleCancel();
        }
    }, [handleSave, handleCancel]);

    const formatDisplay = (val: number) => {
        if (format === 'currency') {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
            }).format(val);
        }
        return val.toLocaleString();
    };

    if (isEditing) {
        return (
            <div className="flex items-center gap-1">
                <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                    className="w-24 px-2 py-1 border-2 border-blue-500 rounded focus:outline-none focus:ring-2 focus:ring-blue-300 text-right font-mono bg-blue-50"
                />
                <button
                    onClick={handleSave}
                    className="p-1 bg-emerald-500 text-white rounded hover:bg-emerald-600 transition-colors"
                    title="Apply"
                >
                    <Check className="h-4 w-4" />
                </button>
                <button
                    onClick={handleCancel}
                    className="p-1 bg-slate-400 text-white rounded hover:bg-slate-500 transition-colors"
                    title="Cancel"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        );
    }

    return (
        <div
            onClick={() => setIsEditing(true)}
            className="px-2 py-1 cursor-pointer hover:bg-blue-50 rounded transition-colors text-right font-mono border border-transparent hover:border-blue-300"
            title="Click to edit"
        >
            {formatDisplay(value)}
        </div>
    );
}
