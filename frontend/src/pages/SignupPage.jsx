import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Input from "../components/Input";
import Button from "../components/Button";
import { authApi } from "../services/api";

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.register(form);
      navigate("/login");
    } catch (err) {
      // Log full error for debugging
      console.error("Signup error:", err, err?.response?.data || err?.response);
      const resp = err?.response?.data;
      if (resp) {
        if (typeof resp.detail === "string") {
          setError(resp.detail);
        } else if (typeof resp === "object") {
          // Flatten field errors into a single message; fallback to raw JSON
          const messages = [];
          Object.entries(resp).forEach(([key, val]) => {
            if (Array.isArray(val)) {
              messages.push(`${key}: ${val.join(" ")}`);
            } else if (typeof val === "string") {
              messages.push(`${key}: ${val}`);
            } else if (val && typeof val === "object") {
              // nested errors
              try {
                messages.push(`${key}: ${JSON.stringify(val)}`);
              } catch (e) {
                messages.push(`${key}: Unexpected error`);
              }
            }
          });
          setError(messages.length ? messages.join(" | ") : JSON.stringify(resp));
        } else {
          setError(String(resp));
        }
      } else {
        setError(err.message || "Unable to create account.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.8),transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(209,70,239,0.15),transparent_28%),#f8d7f1] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl rounded-[36px] border border-white/50 bg-white/80 p-8 shadow-[0_35px_80px_rgba(209,70,239,0.16)] backdrop-blur-2xl">
        <div className="space-y-3 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Join Guardian</p>
          <h1 className="text-4xl font-semibold sm:text-5xl">Create your safety account</h1>
          <p className="text-sm text-slate-600">Build your emergency network, customize alerts, and stay protected on every route.</p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <Input
            label="Full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          {error && <div className="rounded-3xl bg-red-600/10 px-4 py-3 text-sm text-red-700">{error}</div>}
          <Button type="submit" disabled={loading} className="w-full py-4" variant="primary">
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-semibold text-pink-600 hover:text-fuchsia-700">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
