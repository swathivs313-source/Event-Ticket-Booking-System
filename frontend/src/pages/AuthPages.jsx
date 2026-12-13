import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { parseApiError } from "../api/client.js";
import { Brand } from "../components/Navbar.jsx";
import { Button, ErrorBanner, Field } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

/** Split layout: a dark panel with a tilted ticket on the left, the form on the right. */
function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Brand light />
        <div>
          <h2 className="max-w-md font-display text-6xl font-bold leading-[1.02]">Your seat is waiting.</h2>
          <p className="mt-5 max-w-sm text-lg text-white/70">
            Concerts, conferences, matches and plays. Find something worth leaving the house for.
          </p>
        </div>
        <div className="ticket-enter relative mb-6 w-full max-w-sm rotate-[-3deg] overflow-hidden rounded-2xl bg-white text-ink shadow-2xl" aria-hidden="true">
          <div className="p-6 pb-5">
            <p className="font-display text-2xl font-bold">Admit one</p>
            <p className="mt-1 text-sm text-ink-soft">General entry, any seat you can reach first</p>
          </div>
          <div className="relative border-t-2 border-dashed border-line px-6 py-4">
            <span className="absolute -left-2.5 -top-2.5 size-5 rounded-full bg-ink" />
            <span className="absolute -right-2.5 -top-2.5 size-5 rounded-full bg-ink" />
            <p className="font-mono text-sm tracking-widest text-ink-soft">No. 0001 - 2027</p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="font-display text-4xl font-bold">{title}</h1>
          <p className="mt-2 text-ink-soft">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-sm text-ink-soft">{footer}</p>
        </div>
      </main>
    </div>
  );
}

/** Runs `submit`, mapping API errors onto form fields / a banner. */
function useFormSubmit(submit) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({ message: "", fields: {} });

  async function handle(event) {
    event.preventDefault();
    setBusy(true);
    setError({ message: "", fields: {} });
    try {
      await submit();
    } catch (err) {
      setError(parseApiError(err));
      setBusy(false);
    }
  }
  return { busy, error, handle };
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const { busy, error, handle } = useFormSubmit(async () => {
    await login(form.username.trim(), form.password);
    navigate(location.state?.from?.pathname || "/", { replace: true });
  });

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to browse events and manage your bookings."
      footer={<>New here? <Link to="/register" className="font-semibold text-violet hover:underline">Create an account</Link></>}
    >
      <form onSubmit={handle} className="space-y-4" noValidate>
        <Field label="Username" value={form.username} onChange={set("username")} autoComplete="username" required autoFocus />
        <Field label="Password" type="password" value={form.password} onChange={set("password")} autoComplete="current-password" required />
        <ErrorBanner>{error.message && !Object.keys(error.fields).length ? error.message : ""}</ErrorBanner>
        <Button type="submit" className="w-full" disabled={busy || !form.username || !form.password}>
          {busy ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const { busy, error, handle } = useFormSubmit(async () => {
    await register({ ...form, username: form.username.trim(), email: form.email.trim() });
    navigate("/", { replace: true });
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes a minute, then you can book straight away."
      footer={<>Already registered? <Link to="/login" className="font-semibold text-violet hover:underline">Sign in</Link></>}
    >
      <form onSubmit={handle} className="space-y-4" noValidate>
        <Field label="Username" value={form.username} onChange={set("username")} error={error.fields.username} autoComplete="username" required autoFocus />
        <Field label="Email" type="email" value={form.email} onChange={set("email")} error={error.fields.email} autoComplete="email" required />
        <Field label="Password" type="password" value={form.password} onChange={set("password")} error={error.fields.password} autoComplete="new-password" required />
        <p className="text-sm text-ink-soft">Use at least 8 characters and avoid common passwords.</p>
        <ErrorBanner>{error.message && !Object.keys(error.fields).length ? error.message : ""}</ErrorBanner>
        <Button type="submit" className="w-full" disabled={busy || !form.username || !form.email || !form.password}>
          {busy ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
