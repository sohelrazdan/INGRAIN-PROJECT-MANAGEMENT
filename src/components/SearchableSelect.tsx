import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check, Plus } from 'lucide-react';

interface SearchableSelectProps {
  options: readonly string[] | string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  allowCustom?: boolean;
  customPlaceholder?: string;
  className?: string;
  id?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  required = false,
  allowCustom = false,
  customPlaceholder = 'Type custom value...',
  className = '',
  id,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter options based on search query
  const filteredOptions = options.filter((opt) =>
    opt.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const isExactMatch = options.some(
    (opt) => opt.toLowerCase() === searchQuery.toLowerCase().trim()
  );

  const handleSelect = (selectedVal: string) => {
    onChange(selectedVal);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleCustomAdd = () => {
    if (searchQuery.trim()) {
      onChange(searchQuery.trim());
      setIsOpen(false);
      setSearchQuery('');
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchQuery('');
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Hidden native input for form validation if required */}
      <input
        type="text"
        id={id}
        required={required}
        value={value}
        onChange={() => {}}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      {/* Dropdown Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
            setTimeout(() => inputRef.current?.focus(), 50);
          }
        }}
        className={`w-full flex items-center justify-between text-left px-3.5 py-2.5 rounded-lg border bg-white text-sm transition-colors duration-150 ${
          disabled
            ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
            : isOpen
            ? 'border-[#FF7900] ring-2 ring-[#FF7900]/20 shadow-sm'
            : 'border-gray-300 hover:border-gray-400 text-[#34383B]'
        }`}
      >
        <span className={`block truncate ${!value ? 'text-gray-400' : 'text-[#34383B] font-medium'}`}>
          {value || placeholder}
        </span>
        <div className="flex items-center gap-1.5 ml-2 shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleClear(e as unknown as React.MouseEvent);
                }
              }}
              className="p-0.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600 cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#FF7900]' : ''
            }`}
          />
        </div>
      </button>

      {/* Dropdown Menu Popover */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white rounded-lg border border-gray-200 shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100">
          {/* Search Field */}
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={allowCustom ? customPlaceholder : 'Search options...'}
                className="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm bg-white rounded-md border border-gray-200 focus:outline-none focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] text-[#34383B]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && allowCustom && searchQuery.trim() && !isExactMatch) {
                    e.preventDefault();
                    handleCustomAdd();
                  }
                }}
              />
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto py-1 divide-y divide-gray-50">
            {/* Custom Option Action if typed and not already in list */}
            {allowCustom && searchQuery.trim() && !isExactMatch && (
              <button
                type="button"
                onClick={handleCustomAdd}
                className="w-full px-3.5 py-2 text-left text-xs sm:text-sm flex items-center gap-2 text-[#FF7900] hover:bg-orange-50 font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Use custom: <strong className="underline">{searchQuery.trim()}</strong></span>
              </button>
            )}

            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected = value === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={`w-full px-3.5 py-2 text-left text-xs sm:text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-orange-50 text-[#FF7900] font-semibold'
                        : 'text-[#34383B] hover:bg-gray-100'
                    }`}
                  >
                    <span className="truncate">{option}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#FF7900] shrink-0 ml-2" />}
                  </button>
                );
              })
            ) : (
              !allowCustom && (
                <div className="px-3.5 py-3 text-center text-xs text-gray-500">
                  No matching options found
                </div>
              )
            )}

            {allowCustom && filteredOptions.length === 0 && !searchQuery.trim() && (
              <div className="px-3.5 py-3 text-center text-xs text-gray-500">
                Type above to enter custom category or select from options
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
