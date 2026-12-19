import { CATEGORY_STYLES, categoryLabel, dateParts, formatMoney, hasStarted } from "../utils/format.js";
import { ClockIcon, PinIcon } from "./icons.jsx";
import TicketShell from "./TicketShell.jsx";
import { Button } from "./ui.jsx";

/** One upcoming event rendered as a ticket. The Book button reflects availability. */
export default function EventCard({ event, onBook }) {
  const started = hasStarted(event);
  const soldOut = event.is_sold_out || event.seats_available === 0;
  const { month, day, weekday, time } = dateParts(event.starts_at);

  let buttonLabel = "Book tickets";
  if (started) buttonLabel = "Already started";
  else if (soldOut) buttonLabel = "Sold out";

  let seatsNote = `${event.seats_available} seats left`;
  let seatsStyle = "text-ink-soft";
  if (soldOut) {
    seatsNote = "No seats left";
    seatsStyle = "font-semibold text-coral";
  } else if (event.seats_available <= 10) {
    seatsNote = `Only ${event.seats_available} left`;
    seatsStyle = "font-semibold text-coral";
  }

  const main = (
    <div className="flex gap-4 sm:gap-5">
      <div
        className={`flex h-fit w-16 shrink-0 flex-col items-center rounded-xl py-2.5 ${CATEGORY_STYLES[event.category]}`}
        aria-hidden="true"
      >
        <span className="text-sm font-medium">{month}</span>
        <span className="font-display text-3xl font-bold leading-none">{day}</span>
        <span className="mt-0.5 text-xs">{weekday}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-soft">
          {categoryLabel(event.category)} <span aria-hidden="true">/</span> <span className="font-mono text-xs">{event.code}</span>
        </p>
        <h3 className="mt-1 font-display text-xl font-bold leading-snug sm:text-2xl">{event.name}</h3>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-soft">
          <PinIcon className="mt-0.5 shrink-0" width={16} height={16} />
          <span>{event.venue}</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
          <ClockIcon className="shrink-0" width={16} height={16} />
          <span>{time}</span>
        </p>
        {event.description && <p className="mt-3 line-clamp-2 max-w-prose text-sm">{event.description}</p>}
      </div>
    </div>
  );

  const stub = (
    <>
      <div>
        <p className="font-display text-3xl font-bold leading-none">{formatMoney(event.ticket_price)}</p>
        <p className="mt-1 text-sm text-ink-soft">per ticket</p>
      </div>
      <p className={`text-sm ${seatsStyle}`}>{seatsNote}</p>
      <Button onClick={() => onBook(event)} disabled={started || soldOut} className="w-full">
        {buttonLabel}
      </Button>
    </>
  );

  return <TicketShell main={main} stub={stub} muted={started} />;
}
