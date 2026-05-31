import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Input from "../components/Input";
import Button from "../components/Button";
import { authApi, checkBackend, getBaseUrl } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const formatErrorMessage = (error) => {
    const resp = error?.response?.data;
    if (!resp) {
      if (error?.message?.includes("Network Error") || error?.code === "ECONNABORTED") {
        return "Unable to connect to the backend. Please make sure the Django server is running at http://localhost:8000 or http://127.0.0.1:8000 and refresh the page.";
      }
      return error?.message || "Login failed, please check your credentials.";
    }

    if (typeof resp.detail === "string") {
      return resp.detail;
    }

    if (Array.isArray(resp.non_field_errors)) {
      return resp.non_field_errors.join(" ");
    }

    if (typeof resp === "object") {
      const messages = [];
      Object.entries(resp).forEach(([key, val]) => {
        if (Array.isArray(val)) {
          messages.push(`${key}: ${val.join(" ")}`);
        } else if (typeof val === "string") {
          messages.push(`${key}: ${val}`);
        } else if (val && typeof val === "object") {
          try {
            messages.push(`${key}: ${JSON.stringify(val)}`);
          } catch {
            messages.push(`${key}: Unexpected error`);
          }
        }
      });
      const message = messages.length ? messages.join(" | ") : JSON.stringify(resp);
      if (message.includes("Invalid credentials")) {
        return "Email/phone or password is incorrect. If you don't have an account yet, please sign up.";
      }
      return message;
    }

    const fallback = String(resp);
    if (fallback.includes("Invalid credentials")) {
      return "Email/phone or password is incorrect. If you don't have an account yet, please sign up.";
    }
    return fallback;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await authApi.login(form);
      login(response.data);
      navigate("/app/dashboard");
    } catch (err) {
      // If this is a network-level failure, verify backend reachability and show detected host
      const resp = err?.response?.data;
      if (!resp && (err?.message?.includes("Network Error") || err?.code === "ECONNABORTED")) {
        const reachable = await checkBackend(3000);
        if (!reachable) {
          setError(`Unable to connect to the backend at ${getBaseUrl()}. Please start the Django server and refresh the page.`);
        } else {
          // backend reachable but login failed due to CORS or other reasons
          setError(formatErrorMessage(err));
        }
      } else {
        setError(formatErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-10 text-[var(--text-primary)] sm:px-6 lg:px-8" style={{ background: '#FFF7FB' }}>
      <div className="mx-auto w-full max-w-2xl rounded-[36px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.92)] p-8 shadow-[0_20px_60px_rgba(236,72,153,0.08)] backdrop-blur-xl">
        <div className="space-y-3 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-[#C026D3]">Welcome back</p>
          <h1 className="text-4xl font-bold sm:text-5xl text-[#3B0764]">Sign in to Guardian</h1>
          <p className="text-sm text-[#6D4C6D]">
            Secure your journey with smart alerts, quick SOS, and trusted contacts in one refined safety app.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <Input
            label="Email or Phone"
            type="text"
            value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          {error && <div className="rounded-3xl bg-[#FFE7EC] px-4 py-3 text-sm font-semibold text-[#B91C1C]">{error}</div>}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/forgot-password" className="text-sm font-semibold text-[#C026D3] hover:text-[#EC4899]">
              Forgot password?
            </Link>
            <Button type="submit" disabled={loading} className="w-full sm:w-auto py-4" variant="primary">
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </div>
        </form>

        <div className="mt-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200/70" />
          <span className="text-sm text-slate-500">or</span>
          <div className="h-px flex-1 bg-slate-200/70" />
        </div>

        <button
          type="button"
          className="mt-5 inline-flex w-full items-center justify-center gap-3 rounded-3xl border border-white/20 bg-white px-4 py-4 text-sm font-semibold text-[#4A044E] shadow-sm transition hover:scale-102"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5" />
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-[#9D174D]">
          New here? <Link to="/signup" className="font-semibold text-[#C026D3] hover:text-[#EC4899]">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
