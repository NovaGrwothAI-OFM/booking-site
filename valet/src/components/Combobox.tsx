"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";

type Props = {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

/** Searchable dropdown that works well with a phone keyboard. */
export default function Combobox({ label, options, value, onChange, placeholder, disabled }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts = options.filter((o) => o.toLowerCase().startsWith(q));
    const contains = options.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q.replace(/[^a-z0-9]/g, "")));
    return [...starts, ...contains];
  }, [options, query]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (v: string) => { onChange(v); setQuery(""); setOpen(false); };

  return (
    <div ref={wrap} className="relative">
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        className="input pr-10"
        role="combobox"
        aria-expanded={open}
        aria-controls={id + "-list"}
        autoComplete="off"
        disabled={disabled}
        placeholder={value || placeholder}
        value={open ? query : value}
        onFocus={() => { setOpen(true); setQuery(""); }}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter" && open && filtered[active]) { e.preventDefault(); pick(filtered[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      <span className="pointer-events-none absolute right-4 top-[2.85rem] text-slate-400">▾</span>
      {open && !disabled && (
        <ul id={id + "-list"} ref={list} role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {filtered.length === 0 && <li className="px-4 py-3 text-sm text-slate-500">No matches</li>}
          {filtered.map((o, i) => (
            <li
              key={o}
              role="option"
              aria-selected={o === value}
              onMouseDown={(e) => { e.preventDefault(); pick(o); }}
              onMouseEnter={() => setActive(i)}
              className={`cursor-pointer px-4 py-3 text-base ${i === active ? "bg-blue-50" : ""} ${o === value ? "font-semibold text-brand" : ""}`}
            >
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
