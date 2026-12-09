import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Lawyers, setToken, clearToken, getToken } from "../api/client";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [lawyer, setLawyer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    Lawyers.me()
      .then((r) => setLawyer(r.lawyer))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const r = await Lawyers.login(email, password);
    setToken(r.token);
    setLawyer(r.lawyer);
    return r.lawyer;
  }, []);

  const register = useCallback(async (formData) => {
    const r = await Lawyers.register(formData);
    setToken(r.token);
    setLawyer(r.lawyer);
    return r.lawyer;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setLawyer(null);
  }, []);

  const patch = useCallback(async (updates) => {
    const r = await Lawyers.updateMe(updates);
    setLawyer(r.lawyer);
    return r.lawyer;
  }, []);

  return (
    <AuthCtx.Provider value={{ lawyer, loading, login, register, logout, patch, setLawyer }}>
      {children}
    </AuthCtx.Provider>
  );
}

// ── Toasts ──────────────────────────────────────────────────
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((text, kind = "") => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x, { id, text, kind }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200);
  }, []);

  const toast = {
    show: (t) => push(t),
    good: (t) => push(t, "is-good"),
    bad: (t) => push(t, "is-bad"),
  };

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`toast ${i.kind}`}>
            {i.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
