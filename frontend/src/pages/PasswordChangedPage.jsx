import { Link } from "react-router-dom";
import Button from "../components/Button";

export default function PasswordChangedPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(248,215,241,0.85),transparent_30%),linear-gradient(180deg,#f8d7f1,#f1c4e4)] px-6 py-12 text-slate-950">
      <div className="mx-auto w-full max-w-md rounded-[36px] border border-white/70 bg-white/75 p-8 shadow-[0_30px_80px_rgba(183,28,255,0.15)] backdrop-blur-2xl">
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-purple-300 text-4xl shadow-lg shadow-pink-300/30">
            ✅
          </div>
          <h1 className="text-3xl font-semibold">Password updated</h1>
          <p className="text-sm text-slate-600">
            Your password has been successfully changed. You can now sign in and continue using the app safely.
          </p>
        </div>
        <div className="mt-8">
          <Link to="/login">
            <Button className="w-full py-4" variant="primary">
              Go to login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
