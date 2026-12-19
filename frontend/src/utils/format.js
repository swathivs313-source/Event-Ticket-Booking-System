/** Formatting helpers shared across the UI. */
const CURRENCY = import.meta.env.VITE_CURRENCY || "INR";

export function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export function formatDateTime(iso) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(new Date(iso));
}

export function formatShortDate(iso) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

/** Pieces for the calendar-style date block on a ticket. */
export function dateParts(iso) {
  const date = new Date(iso);
  return {
    month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
    day: date.getDate(),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(date),
    time: new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(date),
  };
}

/** ISO (UTC) -> value for <input type="datetime-local"> in the viewer's timezone. */
export function toLocalInputValue(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** <input type="datetime-local"> value -> ISO string the API expects. */
export function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : "";
}

/** The client-side clock can be ahead of the last fetch, so check both. */
export function hasStarted(event) {
  return event.has_started || new Date(event.starts_at) <= new Date();
}

export const CATEGORIES = [
  { value: "concert", label: "Concert" },
  { value: "conference", label: "Conference" },
  { value: "sports", label: "Sports" },
  { value: "theatre", label: "Theatre" },
];

/** Tailwind classes per category (full class names so Tailwind can detect them). */
export const CATEGORY_STYLES = {
  concert: "bg-violet/10 text-violet",
  conference: "bg-teal-600/10 text-teal-700",
  sports: "bg-orange-500/10 text-orange-700",
  theatre: "bg-rose-500/10 text-rose-700",
};

export function categoryLabel(value) {
  return CATEGORIES.find((c) => c.value === value)?.label ?? value;
}
