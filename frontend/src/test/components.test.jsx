import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import BookModal from "../components/BookModal.jsx";
import EventCard from "../components/EventCard.jsx";

const future = () => new Date(Date.now() + 7 * 864e5).toISOString();
const event = (overrides = {}) => ({
  id: 1, code: "CON-1", name: "Midnight Echoes", venue: "Palace Grounds", category: "concert",
  description: "", starts_at: future(), ticket_price: "1000.00", seats_available: 5,
  has_started: false, is_sold_out: false, ...overrides,
});

describe("EventCard", () => {
  it("enables Book for an available event and reports the click", async () => {
    const onBook = vi.fn();
    render(<EventCard event={event()} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: /book tickets/i }));

    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it("disables the button when sold out", () => {
    render(<EventCard event={event({ seats_available: 0, is_sold_out: true })} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("disables the button when the event has started", () => {
    render(<EventCard event={event({ has_started: true })} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: /already started/i })).toBeDisabled();
  });

  it("warns when only a few seats remain", () => {
    render(<EventCard event={event({ seats_available: 3 })} onBook={() => {}} />);

    expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
  });
});

describe("BookModal", () => {
  it("updates the total as the ticket count changes and respects the seat limit", async () => {
    render(<BookModal event={event({ seats_available: 2 })} onClose={() => {}} onBooked={() => {}} />);
    const more = screen.getByRole("button", { name: /more tickets/i });

    await userEvent.click(more);

    expect(screen.getByRole("button", { name: /book 2 tickets/i })).toBeInTheDocument();
    expect(screen.getByText(/2,000/)).toBeInTheDocument();
    expect(more).toBeDisabled(); // cannot exceed the 2 available seats
  });
});
