import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.85),transparent_30%),linear-gradient(180deg,#f8d7f1,#f1c4e4)] px-6 py-12 text-slate-950">
      <div className="mx-auto w-full max-w-md rounded-[36px] border border-white/70 bg-white/75 p-8 shadow-[0_30px_80px_rgba(183,28,255,0.15)] backdrop-blur-2xl">
        <div className="space-y-4 text-center">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Forgot password</p>
          <h1 className="text-3xl font-semibold">Recover access</h1>
          <p className="text-sm text-slate-600">
            Enter your registered email and we will send a secure OTP so you can reset your password.
          </p>
        </div>

        <form className="mt-8 space-y-5">
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" className="w-full py-4" variant="primary">
            Send recovery link
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-600">
          Remembered your password? <Link to="/login" className="font-semibold text-pink-600 hover:text-fuchsia-700">Log in</Link>
        </div>
      </div>
    </div>
  );
}
