/** Small shared UI pieces: buttons, form fields, banners, skeletons. */
import { useId } from "react";

const BUTTON_STYLES = {
  primary: "bg-violet text-white hover:bg-violet-deep disabled:bg-ink/10 disabled:text-ink-soft",
  secondary: "border border-line bg-white text-ink hover:bg-paper disabled:text-ink-soft",
  danger: "bg-coral text-white hover:bg-coral/90 disabled:bg-ink/10 disabled:text-ink-soft",
  ghost: "text-violet hover:bg-violet/10 disabled:text-ink-soft",
};

export function Button({ variant = "primary", className = "", type = "button", ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

const INPUT =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/60 focus:border-violet focus:outline-none";

/** Labelled input / select / textarea with an inline error message. */
export function Field({ label, error, as: Component = "input", children, className = "", ...props }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <Component
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${INPUT} ${error ? "border-coral" : "border-line"}`}
        {...props}
      >
        {children}
      </Component>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-coral">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorBanner({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl border border-coral/30 bg-coral/10 px-3.5 py-2.5 text-sm text-coral">
      {children}
    </p>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-ink-soft">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function TicketSkeleton({ count = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl border border-line bg-white/70" />
      ))}
    </div>
  );
}
