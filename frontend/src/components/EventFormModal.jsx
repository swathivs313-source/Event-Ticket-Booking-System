import { useState } from "react";

import { eventsApi } from "../api/index.js";
import { parseApiError } from "../api/client.js";
import { CATEGORIES, fromLocalInputValue, toLocalInputValue } from "../utils/format.js";
import Modal from "./Modal.jsx";
import { Button, ErrorBanner, Field } from "./ui.jsx";

const BLANK = {
  code: "", name: "", venue: "", category: "concert", description: "",
  starts_at: "", ticket_price: "", seats_available: "",
};

/** Admin form used for both creating (event = null) and editing an event. */
export default function EventFormModal({ open, event, onClose, onSaved }) {
  const editing = Boolean(event);
  const [form, setForm] = useState(() =>
    editing ? { ...BLANK, ...event, starts_at: toLocalInputValue(event.starts_at) } : BLANK,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({ message: "", fields: {} });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError({ message: "", fields: {} });
    const payload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      description: form.description,
      starts_at: fromLocalInputValue(form.starts_at),
      ticket_price: form.ticket_price,
      seats_available: form.seats_available,
    };
    try {
      const saved = editing ? await eventsApi.update(event.id, payload) : await eventsApi.create(payload);
      onSaved(saved, editing);
    } catch (err) {
      setError(parseApiError(err));
    } finally {
      setBusy(false);
    }
  }

  const f = error.fields;
  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit event" : "New event"} size="lg">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Event code" value={form.code} onChange={set("code")} error={f.code} placeholder="e.g. CON-010" required />
        <Field label="Category" as="select" value={form.category} onChange={set("category")} error={f.category}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Field>
        <Field label="Name" value={form.name} onChange={set("name")} error={f.name} className="sm:col-span-2" required />
        <Field label="Venue" value={form.venue} onChange={set("venue")} error={f.venue} className="sm:col-span-2" required />
        <Field label="Date and time" type="datetime-local" value={form.starts_at} onChange={set("starts_at")} error={f.starts_at} className="sm:col-span-2" required />
        <Field label="Ticket price" type="number" min="0" step="0.01" value={form.ticket_price} onChange={set("ticket_price")} error={f.ticket_price} required />
        <Field label="Seats available" type="number" min="0" step="1" value={form.seats_available} onChange={set("seats_available")} error={f.seats_available} required />
        <Field label="Description (optional)" as="textarea" rows={3} value={form.description} onChange={set("description")} error={f.description} className="sm:col-span-2" />
        <div className="space-y-4 sm:col-span-2">
          <ErrorBanner>{error.message}</ErrorBanner>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Create event"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
