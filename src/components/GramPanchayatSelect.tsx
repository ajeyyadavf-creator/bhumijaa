import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

interface GramPanchayatSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
}

/**
 * Searchable dropdown allowing operators to pick any Gram Panchayat from the
 * selected block's official list OR enter a custom Gram Panchayat name if not listed.
 */
export function GramPanchayatSelect({
  value,
  onChange,
  options,
  required = false,
  disabled = false,
  placeholder = 'ग्राम पंचायत चुनें या लिखें...',
  maxLength = 120,
}: GramPanchayatSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => searchRef.current?.focus());
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  const trimmedQuery = query.trim().slice(0, maxLength);
  const hasExactMatch = useMemo(
    () => options.some((opt) => opt.toLowerCase() === trimmedQuery.toLowerCase()),
    [options, trimmedQuery]
  );

  // If no preset options exist for this block, render a clean text input directly
  if (options.length === 0) {
    return (
      <input
        type="text"
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ग्राम पंचायत का नाम लिखें"
        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 outline-none"
      />
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white hover:border-slate-400 focus:border-teal-700 focus:ring-1 focus:ring-teal-700 text-sm text-left flex items-center justify-between gap-2 outline-none disabled:bg-slate-50 cursor-pointer"
      >
        <span className={value ? 'text-slate-900 truncate' : 'text-slate-400 truncate'}>
          {value || placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Hidden input keeps native form required validation honest */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      {open && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                maxLength={maxLength}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filtered.length > 0) {
                      onChange(filtered[0]);
                      setOpen(false);
                    } else if (trimmedQuery) {
                      onChange(trimmedQuery);
                      setOpen(false);
                    }
                  } else if (e.key === 'Escape') {
                    setOpen(false);
                  }
                }}
                placeholder={`खोजें (${options.length} ग्राम पंचायत)...`}
                className="w-full h-8 pl-8 pr-2.5 rounded-md border border-slate-300 bg-white text-xs text-slate-900 focus:border-teal-700 outline-none"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto py-1 text-sm" role="listbox">
            {filtered.map((opt) => {
              const selected = opt === value;
              return (
                <li key={opt}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs sm:text-sm hover:bg-teal-50 transition-colors cursor-pointer ${
                      selected ? 'bg-teal-50 text-teal-900 font-medium' : 'text-slate-700'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" />}
                  </button>
                </li>
              );
            })}

            {trimmedQuery && !hasExactMatch && (
              <li className="border-t border-slate-100 mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onChange(trimmedQuery);
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-teal-800 hover:bg-teal-50 font-medium cursor-pointer"
                >
                  "{trimmedQuery}" को नई ग्राम पंचायत के रूप में चुनें
                </button>
              </li>
            )}

            {filtered.length === 0 && !trimmedQuery && (
              <li className="px-3 py-3 text-xs text-slate-500 text-center">कोई मिलान नहीं मिला</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
