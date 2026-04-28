// context/AuthContext.jsx — v3: standardized role flags, auto-login, login redirect
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { authAPI } from "../services/api";

const AuthContext = createContext(null);

function loadFromStorage() {
  try {
    const token = localStorage.getItem("ff_token");
    const user  = JSON.parse(localStorage.getItem("ff_user") || "null");
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const saved = loadFromStorage();
  const [token, setToken] = useState(saved.token);
  const [user,  setUser]  = useState(saved.user);
  const [authChecked, setAuthChecked] = useState(false);

  // ── Auto-login on mount: revalidate token with /auth/me ──────────────────────
  useEffect(() => {
    if (!saved.token) {
      setAuthChecked(true);
      return;
    }

    authAPI.getMe()
      .then((res) => {
        // Server returns { user, token } — update state if server user is newer
        if (res?.user) {
          setUser(res.user);
          setToken(res.token || saved.token);
          localStorage.setItem("ff_user", JSON.stringify(res.user));
          if (res.token) localStorage.setItem("ff_token", res.token);
        }
      })
      .catch(() => {
        // Token invalid — clear everything
        setToken(null);
        setUser(null);
        localStorage.removeItem("ff_token");
        localStorage.removeItem("ff_user");
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("ff_token", newToken);
    localStorage.setItem("ff_user", JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("ff_token");
    localStorage.removeItem("ff_user");
    localStorage.removeItem("lastOrderId");
  }, []);

  // ── Standardized role flags ─────────────────────────────────────────────────
  // ONLY check isAdmin / isVendor booleans — no role/type/other fields
  const isAdmin = user?.isAdmin === true;
  const isVendor = user?.isVendor === true;
  const isApprovedVendor = isVendor && user?.vendorStatus === "approved";
  const isLoggedIn = !!token && !!user;

  // ── Login redirect target based on role ─────────────────────────────────────
  const getLoginRedirect = useCallback(() => {
    if (isAdmin) return "admin";
    if (isApprovedVendor) return "vendor";
    return "home";
  }, [isAdmin, isApprovedVendor]);

  const value = {
    user, token, login, logout,
    isLoggedIn, isAdmin, isVendor, isApprovedVendor,
    authChecked, getLoginRedirect,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
