import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { bookingsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import BookingCard from "../components/BookingCard.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { Button, EmptyState, TicketSkeleton } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";

const TABS = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function MyBookingsPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: "loading", bookings: [], error: "" });
  const [tab, setTab] = useState("all");
  const [pending, setPending] = useState(null); // booking awaiting cancel confirmation
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const bookings = await bookingsApi.mine();
      setState({ status: "ready", bookings, error: "" });
    } catch (err) {
      setState({ status: "error", bookings: [], error: parseApiError(err).message });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function confirmCancel() {
    setBusy(true);
    try {
      await bookingsApi.cancel(pending.id);
      toast.success(`Cancelled your booking for ${pending.event.name}. The seats were released.`);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setBusy(false);
      setPending(null);
      load(); // always refresh: the booking may have changed since we loaded it
    }
  }

  const visible = state.bookings.filter((b) => tab === "all" || b.status === tab);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-ink-soft">Your tickets, newest first.</p>
      </div>

      <div className="flex gap-2" role="group" aria-label="Filter bookings by status">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => setTab(t.value)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
              tab === t.value ? "border-ink bg-ink text-white" : "border-line bg-white hover:bg-white/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {state.status === "loading" && <TicketSkeleton count={2} />}
      {state.status === "error" && (
        <EmptyState title="We couldn't load your bookings" action={<Button onClick={load}>Try again</Button>}>
          {state.error}
        </EmptyState>
      )}
      {state.status === "ready" && visible.length === 0 && (
        <EmptyState
          title={state.bookings.length === 0 ? "No bookings yet" : `No ${tab} bookings`}
          action={state.bookings.length === 0 && <Link to="/" className="inline-block rounded-xl bg-violet px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-deep">Find an event</Link>}
        >
          {state.bookings.length === 0 ? "When you book an event, your tickets show up here." : "Try another tab to see the rest."}
        </EmptyState>
      )}
      {state.status === "ready" && visible.length > 0 && (
        <ul className="space-y-4">
          {visible.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} onCancel={setPending} />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        busy={busy}
        onConfirm={confirmCancel}
        onClose={() => !busy && setPending(null)}
      >
        {pending && <>Your {pending.tickets} ticket{pending.tickets === 1 ? "" : "s"} for {pending.event.name} will be released and can't be restored. You can't cancel the same booking twice.</>}
      </ConfirmDialog>
    </div>
  );
}
