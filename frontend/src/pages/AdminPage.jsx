import { useCallback, useEffect, useState } from "react";

import { eventsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import AddSeatsModal from "../components/AddSeatsModal.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EventFormModal from "../components/EventFormModal.jsx";
import { PlusIcon } from "../components/icons.jsx";
import { Button, EmptyState, TicketSkeleton } from "../components/ui.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { categoryLabel, formatDateTime, formatMoney, hasStarted } from "../utils/format.js";

function StatusChip({ event }) {
  if (hasStarted(event)) return <span className="rounded-md bg-ink/10 px-2 py-0.5 text-xs font-semibold">Started</span>;
  if (event.is_sold_out) return <span className="rounded-md bg-coral/10 px-2 py-0.5 text-xs font-semibold text-coral">Sold out</span>;
  return <span className="rounded-md bg-mint/10 px-2 py-0.5 text-xs font-semibold text-mint">On sale</span>;
}

/** Admin console: create, edit and delete events, and add seats. */
export default function AdminPage() {
  const toast = useToast();
  const [state, setState] = useState({ status: "loading", events: [], error: "" });
  const [form, setForm] = useState({ open: false, event: null });
  const [seatsFor, setSeatsFor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setState({ status: "ready", events: await eventsApi.listAll(), error: "" });
    } catch (err) {
      setState({ status: "error", events: [], error: parseApiError(err).message });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function handleSaved(saved, wasEditing) {
    setForm({ open: false, event: null });
    toast.success(wasEditing ? `Updated ${saved.name}.` : `Created ${saved.name}.`);
    load();
  }

  function handleSeatsAdded(updated) {
    setSeatsFor(null);
    toast.success(`${updated.name} now has ${updated.seats_available} seats.`);
    load();
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await eventsApi.remove(deleting.id);
      toast.success(`Deleted ${deleting.name}.`);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setBusy(false);
      setDeleting(null);
      load();
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Manage events</h1>
          <p className="mt-2 text-ink-soft">Add events, update details and open up more seats.</p>
        </div>
        <Button onClick={() => setForm({ open: true, event: null })}>
          <PlusIcon /> New event
        </Button>
      </div>

      {state.status === "loading" && <TicketSkeleton count={2} />}
      {state.status === "error" && (
        <EmptyState title="We couldn't load events" action={<Button onClick={load}>Try again</Button>}>{state.error}</EmptyState>
      )}
      {state.status === "ready" && state.events.length === 0 && (
        <EmptyState title="No events yet" action={<Button onClick={() => setForm({ open: true, event: null })}>Create the first event</Button>}>
          Events you add appear here and on the public events page.
        </EmptyState>
      )}

      {state.status === "ready" && state.events.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-line text-ink-soft">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Event</th>
                <th scope="col" className="px-4 py-3 font-medium">Starts</th>
                <th scope="col" className="px-4 py-3 font-medium">Price</th>
                <th scope="col" className="px-4 py-3 font-medium">Seats</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {state.events.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-ink-soft">
                      <span className="font-mono text-xs">{event.code}</span> - {categoryLabel(event.category)} - {event.venue}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(event.starts_at)}</td>
                  <td className="px-4 py-3">{formatMoney(event.ticket_price)}</td>
                  <td className="px-4 py-3">{event.seats_available}</td>
                  <td className="px-4 py-3"><StatusChip event={event} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" className="px-3 py-1.5" onClick={() => setSeatsFor(event)}>Add seats</Button>
                      <Button variant="ghost" className="px-3 py-1.5" onClick={() => setForm({ open: true, event })}>Edit</Button>
                      <Button variant="ghost" className="px-3 py-1.5 text-coral hover:bg-coral/10" onClick={() => setDeleting(event)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* key forces a fresh form (and fresh initial values) each time it opens */}
      <EventFormModal
        key={form.event?.id ?? "new"}
        open={form.open}
        event={form.event}
        onClose={() => setForm({ open: false, event: null })}
        onSaved={handleSaved}
      />
      <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onSaved={handleSeatsAdded} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this event?"
        confirmLabel="Delete event"
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => !busy && setDeleting(null)}
      >
        {deleting && <>{deleting.name} and all bookings made for it will be permanently removed.</>}
      </ConfirmDialog>
    </div>
  );
}
