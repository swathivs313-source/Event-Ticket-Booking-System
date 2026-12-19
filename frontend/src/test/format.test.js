import { describe, expect, it } from "vitest";

import { ApiError, parseApiError } from "../api/client.js";
import { formatMoney, fromLocalInputValue, hasStarted, toLocalInputValue } from "../utils/format.js";

describe("formatMoney", () => {
  it("formats rupees without trailing zeros", () => {
    expect(formatMoney("1499.00")).toContain("1,499");
    expect(formatMoney("1499.00")).not.toContain(".00");
  });
});

describe("hasStarted", () => {
  it("is true for past events and false for future ones", () => {
    expect(hasStarted({ has_started: false, starts_at: new Date(Date.now() - 60000).toISOString() })).toBe(true);
    expect(hasStarted({ has_started: false, starts_at: new Date(Date.now() + 3600000).toISOString() })).toBe(false);
  });
  it("trusts the server flag too", () => {
    expect(hasStarted({ has_started: true, starts_at: new Date(Date.now() + 3600000).toISOString() })).toBe(true);
  });
});

describe("datetime-local conversion", () => {
  it("round-trips an ISO timestamp", () => {
    const iso = "2027-03-05T14:30:00.000Z";
    expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso);
  });
  it("handles empty values", () => {
    expect(toLocalInputValue("")).toBe("");
    expect(fromLocalInputValue("")).toBe("");
  });
});

describe("parseApiError", () => {
  it("uses the detail message when present", () => {
    expect(parseApiError(new ApiError(400, { detail: "Only 3 seat(s) available." })).message).toBe("Only 3 seat(s) available.");
  });
  it("maps field errors", () => {
    const { fields } = parseApiError(new ApiError(400, { code: ["An event with this code already exists."] }));
    expect(fields.code).toBe("An event with this code already exists.");
  });
  it("explains network failures", () => {
    expect(parseApiError(new TypeError("Failed to fetch")).message).toMatch(/reach the server/);
  });
});

describe("parseApiError for server problems", () => {
  it("explains an unreachable backend for a non-JSON 5xx", () => {
    expect(parseApiError(new ApiError(500, null)).message).toMatch(/backend is running/);
  });
  it("shows throttling messages from the API", () => {
    const { message } = parseApiError(new ApiError(429, { detail: "Request was throttled. Expected available in 30 seconds." }));
    expect(message).toMatch(/throttled/);
  });
});
