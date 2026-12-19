import { Link, Route, Routes } from "react-router-dom";

import { AdminOnly, GuestOnly, ProtectedLayout } from "./components/RouteGuards.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import { LoginPage, RegisterPage } from "./pages/AuthPages.jsx";
import EventsPage from "./pages/EventsPage.jsx";
import MyBookingsPage from "./pages/MyBookingsPage.jsx";

function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-4xl font-bold">This page isn't on the programme</h1>
        <Link to="/" className="mt-4 inline-block font-medium text-violet hover:underline">
          Back to events
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedLayout />}>
        <Route index element={<EventsPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route element={<AdminOnly />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
