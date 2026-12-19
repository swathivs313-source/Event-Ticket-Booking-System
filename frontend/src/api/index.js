/** One function per backend endpoint. */
import { request } from "./client.js";

export const authApi = {
  register: (body) => request("/auth/register", { method: "POST", body, auth: false }),
  login: (body) => request("/auth/login", { method: "POST", body, auth: false }),
};

export const eventsApi = {
  search: (params) => request("/events/search", { params }),
  /** Admin: includes events that already started. */
  listAll: () => request("/events", { params: { include_past: "true" } }),
  create: (body) => request("/events", { method: "POST", body }),
  update: (id, body) => request(`/events/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/events/${id}`, { method: "DELETE" }),
  addSeats: (id, seats) => request(`/events/${id}/add-seats`, { method: "POST", body: { seats } }),
};

export const bookingsApi = {
  book: (eventId, tickets) => request(`/events/${eventId}/book`, { method: "POST", body: { tickets } }),
  mine: () => request("/bookings/me"),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: "POST" }),
};
