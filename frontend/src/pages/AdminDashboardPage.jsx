import { useEffect, useState } from "react";
import Card from "../components/Card";
import { adminApi } from "../services/api";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    adminApi.analytics().then((res) => setData(res.data)).catch(() => setData(null));
  }, []);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Admin analytics</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Real-time operational metrics</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">Monitor users, emergency signals, and event logs from the executive panel.</p>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">User growth</p>
          <p className="mt-4 text-4xl font-semibold text-slate-900 dark:text-white">{data?.users?.total_users ?? "--"}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Total registered users</p>
        </Card>
        <Card className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Verified users</p>
          <p className="mt-4 text-4xl font-semibold text-slate-900 dark:text-white">{data?.users?.verified_users ?? "--"}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Accounts with verified email</p>
        </Card>
        <Card className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Sent alerts</p>
          <p className="mt-4 text-4xl font-semibold text-slate-900 dark:text-white">{data?.alerts?.total_alerts ?? "--"}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Emergency alerts logged</p>
        </Card>
      </div>
    </div>
  );
}
