// components/auth/AuthModal.jsx — HARDENED
// Fix: double-submit on login/register/forgot — loading guard added
// Fix: user?.name in onSuccess could crash if API returned incomplete user object
// Fix: no error boundary — wrap in try/catch and always reset loading on failure
// Fix: vendor registration checkbox — storeName trim crash if undefined
import { useState, useEffect } from "react";
import { authAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import styles from "./AuthModal.module.css";

export default function AuthModal({ isOpen, onClose, onSuccess, initialView = "login" }) {
  const { login } = useAuth();
  const [view,    setView]    = useState(initialView);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");

  const [name,             setName]             = useState("");
  const [email,            setEmail]            = useState("");
  const [password,         setPassword]         = useState("");
  const [confirm,          setConfirm]          = useState("");
  const [asVendor,         setAsVendor]         = useState(false);
  const [storeName,        setStoreName]        = useState("");
  const [storeDescription, setStoreDescription] = useState("");

  useEffect(() => {
    setView(initialView);
    setError(""); setSuccess("");
    setName(""); setEmail(""); setPassword(""); setConfirm("");
    setAsVendor(false); setStoreName(""); setStoreDescription("");
    setLoading(false); // always reset loading when modal reopens
  }, [isOpen, initialView]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && !loading) onClose?.(); };
    if (isOpen) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, loading]);

  if (!isOpen) return null;

  async function handleLogin(e) {
    e.preventDefault();
    if (loading) return; // double-submit guard
    setError(""); setLoading(true);
    try {
      const res = await authAPI.login({ email: email.trim(), password });
      if (!res?.token || !res?.user) throw new Error("Invalid response from server");
      login(res.token, res.user);
      onSuccess?.(res.user);
    } catch (err) {
      console.error("[AuthModal] login error:", err.message);
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (loading) return; // double-submit guard
    setError("");
    if (password !== confirm)  { setError("Passwords do not match"); return; }
    if (password.length < 6)   { setError("Password must be at least 6 characters"); return; }
    if (asVendor && !storeName.trim()) { setError("Store name is required"); return; }
    setLoading(true);
    try {
      const payload = { name: name.trim(), email: email.trim(), password };
      if (asVendor) {
        payload.isVendor          = true;
        payload.storeName         = storeName.trim();
        payload.storeDescription  = storeDescription.trim();
      }
      const res = await authAPI.register(payload);
      if (!res?.token || !res?.user) throw new Error("Invalid response from server");
      login(res.token, res.user);
      onSuccess?.(res.user);
    } catch (err) {
      console.error("[AuthModal] register error:", err.message);
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    if (loading) return; // double-submit guard
    setError(""); setLoading(true);
    try {
      await authAPI.forgotPassword(email.trim());
      setSuccess("Check your email (or server console in dev) for the reset link.");
    } catch (err) {
      console.error("[AuthModal] forgot error:", err.message);
      setError(err.message || "Failed to send reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function sw(v) { if (!loading) { setView(v); setError(""); setSuccess(""); } }

  return (
    <div className={styles.backdrop} onClick={() => !loading && onClose?.()}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.logo}>🛍️ ShopFlow</div>
          {/* Don't allow closing while a request is in flight */}
          <button className={styles.closeBtn} onClick={() => !loading && onClose?.()} disabled={loading}>✕</button>
        </div>

        {view !== "forgot" && (
          <div className={styles.tabs}>
            <button className={`${styles.tab} ${view==="login"    ? styles.tabActive : ""}`} onClick={() => sw("login")}>Sign In</button>
            <button className={`${styles.tab} ${view==="register" ? styles.tabActive : ""}`} onClick={() => sw("register")}>Create Account</button>
          </div>
        )}

        {error   && <div className={styles.errorBanner} role="alert">{error}</div>}
        {success && <div className={styles.successBanner}>{success}</div>}

        {/* ── LOGIN ── */}
        {view === "login" && (
          <form onSubmit={handleLogin} className={styles.form}>
            <div className={styles.field}><label>Email</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} required disabled={loading} autoComplete="email" />
            </div>
            <div className={styles.field}><label>Password</label>
              <input type="password" placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)} required disabled={loading} autoComplete="current-password" />
            </div>
            <button className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
              {loading ? "Signing in…" : "Sign In"}
            </button>
            <button type="button" className={styles.textLink} onClick={() => sw("forgot")} disabled={loading}>
              Forgot password?
            </button>
            <div className={styles.divider}><span>or</span></div>
            <button type="button" className={styles.googleBtn} disabled>
              🔑 Continue with Google <span className={styles.soon}>(coming soon)</span>
            </button>
          </form>
        )}

        {/* ── REGISTER ── */}
        {view === "register" && (
          <form onSubmit={handleRegister} className={styles.form}>
            <div className={styles.field}><label>Full Name</label>
              <input type="text" placeholder="Jane Doe" value={name}
                onChange={e => setName(e.target.value)} required disabled={loading} autoComplete="name" />
            </div>
            <div className={styles.field}><label>Email</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} required disabled={loading} autoComplete="email" />
            </div>
            <div className={styles.field}><label>Password</label>
              <input type="password" placeholder="Min. 6 characters" value={password}
                onChange={e => setPassword(e.target.value)} required disabled={loading} autoComplete="new-password" />
            </div>
            <div className={styles.field}><label>Confirm Password</label>
              <input type="password" placeholder="Re-enter password" value={confirm}
                onChange={e => setConfirm(e.target.value)} required disabled={loading} autoComplete="new-password" />
            </div>

            <label className={styles.vendorToggle}>
              <input type="checkbox" checked={asVendor} onChange={e => setAsVendor(e.target.checked)} disabled={loading} />
              <span>Register as a Vendor (sell on ShopFlow)</span>
            </label>

            {asVendor && (
              <div className={styles.vendorFields}>
                <div className={styles.field}><label>Store Name *</label>
                  <input type="text" placeholder="e.g. Jane's Electronics" value={storeName}
                    onChange={e => setStoreName(e.target.value)} required disabled={loading} />
                </div>
                <div className={styles.field}><label>Store Description</label>
                  <textarea rows={2} placeholder="What do you sell?" value={storeDescription}
                    onChange={e => setStoreDescription(e.target.value)} disabled={loading} />
                </div>
                <p className={styles.vendorNote}>⏳ Your vendor account will be reviewed by an admin before you can list products.</p>
              </div>
            )}

            <button className={`btn btn-primary ${styles.submitBtn}`} disabled={loading}>
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>
        )}

        {/* ── FORGOT ── */}
        {view === "forgot" && (
          <form onSubmit={handleForgot} className={styles.form}>
            <p className={styles.forgotHint}>Enter your email and we'll send you a reset link.</p>
            <div className={styles.field}><label>Email</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => setEmail(e.target.value)} required disabled={loading} autoComplete="email" />
            </div>
            <button className={`btn btn-primary ${styles.submitBtn}`} disabled={loading || !!success}>
              {loading ? "Sending…" : "Send Reset Link"}
            </button>
            <button type="button" className={styles.textLink} onClick={() => sw("login")} disabled={loading}>
              ← Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
