import { categoryLabel, formatDateTime, formatMoney, formatShortDate } from "../utils/format.js";
import { ClockIcon, PinIcon } from "./icons.jsx";
import TicketShell from "./TicketShell.jsx";
import { Button } from "./ui.jsx";

const STATUS = {
  confirmed: { label: "Confirmed", style: "bg-mint/10 text-mint" },
  cancelled: { label: "Cancelled", style: "bg-coral/10 text-coral" },
};

/** One booking as a ticket; the Cancel button only appears while cancelling is still allowed. */
export default function BookingCard({ booking, onCancel }) {
  const { event } = booking;
  const status = STATUS[booking.status];
  const cancelled = booking.status === "cancelled";
  const eventOver = !cancelled && !booking.can_cancel;

  const main = (
    <>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-md px-2 py-0.5 font-semibold ${status.style}`}>{status.label}</span>
        {eventOver && <span className="text-ink-soft">Event has started</span>}
        <span className="text-ink-soft">{categoryLabel(event.category)}</span>
      </div>
      <h3 className="mt-2 font-display text-xl font-bold leading-snug sm:text-2xl">{event.name}</h3>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
        <ClockIcon width={16} height={16} /> {formatDateTime(event.starts_at)}
      </p>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-ink-soft">
        <PinIcon className="mt-0.5 shrink-0" width={16} height={16} /> {event.venue}
      </p>
      <p className="mt-3 text-sm">
        {booking.tickets} ticket{booking.tickets === 1 ? "" : "s"}
        <span className="text-ink-soft"> - booked {formatShortDate(booking.booked_at)} - ref #{booking.id}</span>
      </p>
    </>
  );

  const stub = (
    <>
      <div>
        <p className={`font-display text-3xl font-bold leading-none ${cancelled ? "line-through" : ""}`}>{formatMoney(booking.total_price)}</p>
        <p className="mt-1 text-sm text-ink-soft">total paid</p>
      </div>
      {booking.can_cancel && (
        <Button variant="secondary" onClick={() => onCancel(booking)} className="w-full">
          Cancel booking
        </Button>
      )}
    </>
  );

  return <TicketShell main={main} stub={stub} muted={cancelled} />;
}
