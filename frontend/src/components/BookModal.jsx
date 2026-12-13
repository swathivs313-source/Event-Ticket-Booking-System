import { useEffect, useState } from "react";

import { bookingsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import { formatDateTime, formatMoney } from "../utils/format.js";
import { MinusIcon, PlusIcon } from "./icons.jsx";
import Modal from "./Modal.jsx";
import { Button, ErrorBanner } from "./ui.jsx";

/** Choose how many tickets to book, see the running total, then confirm. */
export default function BookModal({ event, onClose, onBooked, onStale }) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const max = event?.seats_available ?? 1;

  // If seats were taken while the dialog is open, keep the choice within range.
  useEffect(() => {
    setTickets((current) => Math.max(1, Math.min(current, max)));
  }, [max]);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      onBooked(booking);
    } catch (err) {
      const { message, fields } = parseApiError(err);
      setError(fields.tickets || message);
      onStale?.(); // refresh seat counts: the failure is often "someone else got there first"
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(event)} onClose={onClose} title={event ? `Book ${event.name}` : ""}>
      {event && (
        <div className="space-y-5">
          <p className="text-sm text-ink-soft">
            {formatDateTime(event.starts_at)} at {event.venue}
          </p>

          <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
            <span id="ticket-count-label" className="font-medium">Tickets</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Fewer tickets"
                onClick={() => setTickets((n) => Math.max(1, n - 1))}
                disabled={tickets <= 1 || busy}
                className="grid size-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-40"
              >
                <MinusIcon />
              </button>
              <output aria-labelledby="ticket-count-label" className="w-8 text-center font-display text-2xl font-bold">
                {tickets}
              </output>
              <button
                type="button"
                aria-label="More tickets"
                onClick={() => setTickets((n) => Math.min(max, n + 1))}
                disabled={tickets >= max || busy}
                className="grid size-9 place-items-center rounded-lg border border-line hover:bg-paper disabled:opacity-40"
              >
                <PlusIcon />
              </button>
            </div>
          </div>
          <p className="-mt-3 text-sm text-ink-soft">{max} seat{max === 1 ? "" : "s"} available</p>

          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">
                {tickets} x {formatMoney(event.ticket_price)}
              </dt>
              <dd className="sr-only">Subtotal</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-line pt-3">
              <dt className="font-medium">Total</dt>
              <dd className="font-display text-3xl font-bold" aria-live="polite">
                {formatMoney(Number(event.ticket_price) * tickets)}
              </dd>
            </div>
          </dl>

          <ErrorBanner>{error}</ErrorBanner>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Not now
            </Button>
            <Button onClick={confirm} disabled={busy || max < 1}>
              {busy ? "Booking..." : `Book ${tickets} ticket${tickets === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
