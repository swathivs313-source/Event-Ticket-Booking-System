import { useEffect, useState } from "react";

import { eventsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import BookModal from "../components/BookModal.jsx";
import EventCard from "../components/EventCard.jsx";
import FilterBar, { EMPTY_FILTERS } from "../components/FilterBar.jsx";
import { Button, EmptyState, TicketSkeleton } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useDebounced } from "../hooks/useDebounced.js";

/** Dashboard: every upcoming event, searchable and filterable, bookable in a click. */
export default function EventsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const debounced = useDebounced(filters, 350);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ status: "loading", events: [], error: "" });
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true; // ignore responses that arrive after a newer request started
    eventsApi
      .search(debounced)
      .then((events) => active && setState({ status: "ready", events, error: "" }))
      .catch((err) => active && setState({ status: "error", events: [], error: parseApiError(err).message }));
    return () => { active = false; };
  }, [debounced, reloadKey]);

  const reload = () => setReloadKey((n) => n + 1);
  // Derive from the list so the modal sees fresh seat counts after a refresh.
  const selected = state.events.find((e) => e.id === selectedId) ?? null;
  const filtering = Object.values(filters).some((v) => v !== "");

  function handleBooked(booking) {
    setSelectedId(null);
    toast.success(`Booked ${booking.tickets} ticket${booking.tickets === 1 ? "" : "s"} for ${booking.event.name}.`);
    reload();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">What's on</h1>
        <p className="mt-2 text-ink-soft" aria-live="polite">
          {state.status === "ready"
            ? `${state.events.length} upcoming event${state.events.length === 1 ? "" : "s"}${filtering ? " match your search" : ""}`
            : "Finding events..."}
        </p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {state.status === "loading" && <TicketSkeleton />}

      {state.status === "error" && (
        <EmptyState title="We couldn't load events" action={<Button onClick={reload}>Try again</Button>}>
          {state.error}
        </EmptyState>
      )}

      {state.status === "ready" && state.events.length === 0 && (
        <EmptyState
          title={filtering ? "Nothing matches those filters" : "No upcoming events yet"}
          action={filtering && <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</Button>}
        >
          {filtering ? "Try a broader search, a wider date range or a different category." : "Check back soon, new events are added regularly."}
        </EmptyState>
      )}

      {state.status === "ready" && state.events.length > 0 && (
        <ul className="space-y-4">
          {state.events.map((event) => (
            <li key={event.id}>
              <EventCard event={event} onBook={(e) => setSelectedId(e.id)} />
            </li>
          ))}
        </ul>
      )}

      <BookModal event={selected} onClose={() => setSelectedId(null)} onBooked={handleBooked} onStale={reload} />
    </div>
  );
}
