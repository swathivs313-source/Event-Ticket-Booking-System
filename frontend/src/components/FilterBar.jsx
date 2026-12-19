import { useState } from "react";

import { CATEGORIES } from "../utils/format.js";
import { SearchIcon, SlidersIcon } from "./icons.jsx";
import { Button, Field } from "./ui.jsx";

export const EMPTY_FILTERS = {
  q: "", category: "", venue: "", date_from: "", date_to: "", min_price: "", max_price: "",
};

/** Controlled search + filter controls. `filters` is owned by the page. */
export default function FilterBar({ filters, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value });
  const active = Object.entries(filters).some(([, value]) => value !== "");
  const pill = (isActive) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
      isActive ? "border-ink bg-ink text-white" : "border-line bg-white hover:bg-white/60"
    }`;

  return (
    <section aria-label="Search and filter events" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={filters.q}
            onChange={set("q")}
            placeholder="Search by event name, venue or code"
            aria-label="Search events"
            className="w-full rounded-xl border border-line bg-white py-3 pl-11 pr-4 text-sm focus:border-violet focus:outline-none"
          />
        </div>
        <Button variant="secondary" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
          <SlidersIcon /> {expanded ? "Fewer filters" : "More filters"}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        <button type="button" aria-pressed={filters.category === ""} className={pill(filters.category === "")} onClick={() => onChange({ ...filters, category: "" })}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            aria-pressed={filters.category === c.value}
            className={pill(filters.category === c.value)}
            onClick={() => onChange({ ...filters, category: c.value })}
          >
            {c.label}
          </button>
        ))}
      </div>

      {expanded && (
        <div className="grid gap-4 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Venue" value={filters.venue} onChange={set("venue")} placeholder="e.g. Palace Grounds" className="lg:col-span-1" />
          <Field label="From date" type="date" value={filters.date_from} onChange={set("date_from")} />
          <Field label="To date" type="date" value={filters.date_to} onChange={set("date_to")} min={filters.date_from || undefined} />
          <Field label="Min price" type="number" min="0" inputMode="decimal" value={filters.min_price} onChange={set("min_price")} placeholder="0" />
          <Field label="Max price" type="number" min="0" inputMode="decimal" value={filters.max_price} onChange={set("max_price")} placeholder="Any" />
        </div>
      )}

      {active && (
        <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className="text-sm font-medium text-violet underline-offset-4 hover:underline">
          Clear all filters
        </button>
      )}
    </section>
  );
}
