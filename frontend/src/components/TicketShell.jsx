/**
 * The visual signature of the app: a ticket with notched edges and a
 * perforated stub. `main` holds the details, `stub` holds price and actions.
 * On small screens the stub sits below; from md up it sits to the right.
 */
export default function TicketShell({ main, stub, muted = false }) {
  return (
    <article
      className={`relative grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[1fr_14.5rem] ${
        muted ? "opacity-70" : ""
      }`}
    >
      <div className="p-5 md:p-6">{main}</div>
      <div className="relative flex flex-col justify-center gap-3 border-t-2 border-dashed border-line p-5 md:border-l-2 md:border-t-0">
        {/* Punched notches that sit on the perforation line. */}
        <span className="absolute -left-2.5 -top-2.5 size-5 rounded-full border border-line bg-paper" aria-hidden="true" />
        <span
          className="absolute -right-2.5 -top-2.5 size-5 rounded-full border border-line bg-paper md:-bottom-2.5 md:left-[-0.625rem] md:right-auto md:top-auto"
          aria-hidden="true"
        />
        {stub}
      </div>
    </article>
  );
}
