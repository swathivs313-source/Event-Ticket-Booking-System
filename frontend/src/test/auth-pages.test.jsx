import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authApi } from "../api/index.js";
import { AuthProvider } from "../context/AuthContext.jsx";
import { ToastProvider } from "../context/ToastContext.jsx";
import { LoginPage, RegisterPage } from "../pages/AuthPages.jsx";

function renderPage(page) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>{page}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("RegisterPage", () => {
  async function fillForm({ password = "Str0ngPass!234", confirm = "Str0ngPass!234" } = {}) {
    await userEvent.type(screen.getByLabelText(/full name/i), "Swathi Kumar");
    await userEvent.type(screen.getByLabelText(/^email/i), "swathi@example.com");
    await userEvent.type(screen.getByLabelText(/^password/i), password);
    await userEvent.type(screen.getByLabelText(/confirm password/i), confirm);
  }

  it("asks for name, email and password (no username)", () => {
    renderPage(<RegisterPage />);

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^username/i)).not.toBeInTheDocument();
  });

  it("blocks mismatched passwords without calling the API", async () => {
    const register = vi.spyOn(authApi, "register");
    renderPage(<RegisterPage />);

    await fillForm({ confirm: "different" });
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/passwords don't match/i)).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it("registers then signs in with the email", async () => {
    vi.spyOn(authApi, "register").mockResolvedValue({ id: 1 });
    const login = vi.spyOn(authApi, "login").mockResolvedValue({ access: "t", user: { name: "Swathi Kumar" } });
    renderPage(<RegisterPage />);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(authApi.register).toHaveBeenCalledWith({ name: "Swathi Kumar", email: "swathi@example.com", password: "Str0ngPass!234" });
    expect(login).toHaveBeenCalledWith({ username: "swathi@example.com", password: "Str0ngPass!234" });
  });

  it("shows the server's message when the email is already used", async () => {
    const { ApiError } = await import("../api/client.js");
    vi.spyOn(authApi, "register").mockRejectedValue(new ApiError(400, { email: ["An account with this email already exists. Try signing in instead."] }));
    renderPage(<RegisterPage />);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
  });

  it("can reveal the typed password", async () => {
    renderPage(<RegisterPage />);
    const input = screen.getByLabelText(/^password/i);
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(screen.getAllByRole("button", { name: /show/i })[0]);

    expect(input).toHaveAttribute("type", "text");
  });
});

describe("LoginPage", () => {
  it("accepts an email or a username", () => {
    renderPage(<LoginPage />);

    expect(screen.getByLabelText(/email or username/i)).toBeInTheDocument();
  });
});
