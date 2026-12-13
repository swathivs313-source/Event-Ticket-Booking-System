import { useState } from "react";

import { eventsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import Modal from "./Modal.jsx";
import { Button, ErrorBanner, Field } from "./ui.jsx";

/** Admin: add extra seats to an event and preview the new total. */
export default function AddSeatsModal({ event, onClose, onSaved }) {
  const [seats, setSeats] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({ message: "", fields: {} });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError({ message: "", fields: {} });
    try {
      onSaved(await eventsApi.addSeats(event.id, Number(seats)));
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  }

  const added = Number(seats) > 0 ? Number(seats) : 0;
  return (
    <Modal open={Boolean(event)} onClose={onClose} title="Add seats">
      {event && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <p className="text-sm text-ink-soft">{event.name} currently has {event.seats_available} seats available.</p>
          <Field label="Seats to add" type="number" min="1" step="1" value={seats} onChange={(e) => setSeats(e.target.value)} error={error.fields.seats} autoFocus required />
          {added > 0 && <p className="text-sm">New total: <strong>{event.seats_available + added}</strong> seats</p>}
          <ErrorBanner>{error.message && !error.fields.seats ? error.message : ""}</ErrorBanner>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy || !added}>{busy ? "Adding..." : "Add seats"}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
