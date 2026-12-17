import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  id?: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  allowOther?: boolean;
  otherLabel?: string;
}

export function SearchableSelect({
  id,
  label,
  required,
  value,
  onChange,
  options,
  placeholder = "Search and select...",
  disabled = false,
  error,
  allowOther = false,
  otherLabel = "Other / Not Listed"
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 60);
    return options
      .filter(
        (opt) =>
          opt.label.toLowerCase().includes(q) ||
          (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 60);
  }, [options, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
        {label} {required && <span className="text-rose-600">*</span>}
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
          error
            ? "border-rose-500 bg-rose-50/40 dark:border-rose-500 dark:bg-rose-950/20"
            : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950"
        } ${disabled ? "cursor-not-allowed opacity-50" : "hover:border-[#1E40AF]"}`}
      >
        <span className={selectedOption || value ? "text-slate-900 dark:text-white" : "text-slate-400"}>
          {selectedOption?.label ?? (value || placeholder)}
        </span>
        <span className="flex items-center gap-1">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label={`Clear ${label}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                setQuery("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.stopPropagation();
                  onChange("");
                }
              }}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </span>
      </button>

      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}

      {open && !disabled && (
        <div className="absolute z-50 mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <ul className="max-h-52 overflow-y-auto text-sm">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-slate-500">No matching results found.</li>
            ) : (
              filtered.map((opt) => (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                      opt.value === value
                        ? "bg-blue-50 font-semibold text-[#1E40AF] dark:bg-blue-950/60 dark:text-blue-300"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.sublabel && (
                      <span className="ml-2 text-[10px] text-slate-400">{opt.sublabel}</span>
                    )}
                  </button>
                </li>
              ))
            )}

            {allowOther && (
              <li className="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onChange(otherLabel);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-[#0D9488] hover:bg-teal-50 dark:hover:bg-teal-950/40"
                >
                  {otherLabel}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
