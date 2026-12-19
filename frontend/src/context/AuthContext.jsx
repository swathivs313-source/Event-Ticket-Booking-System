import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { authApi } from "../api/index.js";
import { setUnauthorizedHandler, tokenStore } from "../api/client.js";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(() => (tokenStore.getToken() ? tokenStore.getUser() : null));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // If the API says our token is invalid/expired, drop the session.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      toast.info("Your session expired. Please sign in again.");
    });
  }, [logout, toast]);

  const login = useCallback(async (username, password) => {
    const data = await authApi.login({ username, password });
    tokenStore.set(data.access, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  /** Register with name + email + password, then sign the new user straight in. */
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password });
      return login(email, password);
    },
    [login],
  );

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
