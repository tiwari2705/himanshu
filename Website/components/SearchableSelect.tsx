'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronsUpDown, Check, X } from 'lucide-react';

export interface SearchOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
  category?: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: SearchOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  disabled?: boolean;
}

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Type to search...',
  className = '',
  disabled = false,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opening
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  // Find selected option
  const selectedOption = options.find((opt) => opt.value === value);

  // Filter options based on search query
  const filteredOptions = options.filter((opt) => {
    if (!searchTerm.trim()) return true;
    const query = searchTerm.toLowerCase().trim();
    const matchLabel = opt.label.toLowerCase().includes(query);
    const matchSublabel = opt.sublabel?.toLowerCase().includes(query);
    const matchCategory = opt.category?.toLowerCase().includes(query);
    const matchBadge = opt.badge?.toLowerCase().includes(query);
    return matchLabel || matchSublabel || matchCategory || matchBadge;
  });

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        data-searchable-select-trigger="true"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#006EC4] dark:hover:border-[#006EC4] rounded-lg text-left text-xs transition flex items-center justify-between gap-1.5 focus:outline-none focus:ring-1 focus:ring-[#006EC4] disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
      >
        <span className="truncate flex items-center gap-1.5 min-w-0">
          {selectedOption ? (
            <>
              {selectedOption.badge && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EEF5FC] dark:bg-sky-950/60 text-[#006EC4] dark:text-sky-300 border border-[#006EC4]/20 uppercase shrink-0">
                  {selectedOption.badge}
                </span>
              )}
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {selectedOption.label}
              </span>
              {selectedOption.sublabel && (
                <span className="text-[10px] text-slate-400 font-normal truncate hidden sm:inline">
                  ({selectedOption.sublabel})
                </span>
              )}
            </>
          ) : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </span>
        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1 z-50 w-full min-w-full sm:min-w-[380px] max-w-[90vw] bg-white dark:bg-[#152036] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in duration-100 text-xs">
          {/* Search Box */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              data-searchable-select-input="true"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (filteredOptions.length > 0) {
                    handleSelect(filteredOptions[0].value);
                  }
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setIsOpen(false);
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/40 ims-scrollbar">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-slate-400 text-xs">
                No matching items found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                      isSelected
                        ? 'bg-[#EEF5FC] dark:bg-sky-950/50 text-[#006EC4] dark:text-sky-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2 flex-1">
                      {opt.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase shrink-0">
                          {opt.badge}
                        </span>
                      )}
                      <span className="break-words leading-snug">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-[10px] text-slate-400 font-normal shrink-0">
                          ({opt.sublabel})
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#006EC4] dark:text-sky-400 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
