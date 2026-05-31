import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";

export default function ResetPasswordPage() {
  const [form, setForm] = useState({ password: "", confirmPassword: "" });

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.85),transparent_30%),linear-gradient(180deg,#f8d7f1,#f1c4e4)] px-6 py-12 text-slate-950">
      <div className="mx-auto w-full max-w-md rounded-[36px] border border-white/70 bg-white/75 p-8 shadow-[0_30px_80px_rgba(183,28,255,0.15)] backdrop-blur-2xl">
        <div className="space-y-4 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Reset password</p>
          <h1 className="text-3xl font-semibold">Create a new secure password</h1>
          <p className="text-sm text-slate-600">
            Use a strong password to keep your account safe and your emergency network protected.
          </p>
        </div>

        <form className="mt-8 space-y-5">
          <Input
            label="New password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
          <Input
            label="Confirm password"
            type="password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />
          <Button type="submit" className="w-full py-4" variant="primary">
            Reset password
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600">
          Back to <Link to="/login" className="font-semibold text-pink-600 hover:text-fuchsia-700">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
