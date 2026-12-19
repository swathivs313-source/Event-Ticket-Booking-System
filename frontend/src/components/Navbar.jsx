import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { LogoutIcon, TicketIcon } from "./icons.jsx";

export function Brand({ light = false }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-display text-xl font-bold ${light ? "text-white" : "text-ink"}`}>
      <span className="grid size-8 place-items-center rounded-lg bg-violet text-white">
        <TicketIcon width={18} height={18} />
      </span>
      Admit One
    </Link>
  );
}

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? "bg-ink text-white" : "text-ink-soft hover:bg-white hover:text-ink"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Brand />
        <nav aria-label="Main" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
          {user?.is_admin && <NavLink to="/admin" className={linkClass}>Manage events</NavLink>}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-ink-soft">
            {user?.name || user?.username}
            {user?.is_admin && <span className="ml-2 rounded-md bg-marigold/30 px-1.5 py-0.5 text-xs font-semibold">Admin</span>}
          </span>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-ink-soft hover:bg-white hover:text-ink"
          >
            <LogoutIcon width={16} height={16} /> Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
