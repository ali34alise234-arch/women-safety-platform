import { useEffect, useState } from "react";
import Card from "../components/Card";
import { adminApi } from "../services/api";

const mockNotifications = [
  { id: 1, title: "SOS alert delivered", subtitle: "Your emergency alert was sent to contacts.", time: "2 minutes ago" },
  { id: 2, title: "New incident report", subtitle: "Incident recorded with priority status.", time: "4 hours ago" },
  { id: 3, title: "Security reminder", subtitle: "Update your emergency contacts for faster response.", time: "1 day ago" },
];

export default function NotificationsPage() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    adminApi.logs().then((res) => setLogs(res.data.logs.slice(0, 5))).catch(() => setLogs([]));
  }, []);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Notifications center</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">Recent system events</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300">Review the last alerts, logs, and platform updates.</p>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Activity feed</p>
          <div className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500">No recent logs available.</p>
            ) : (
              logs.map((item) => (
                <div key={item.id} className="rounded-3xl border border-slate-200/70 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                  <p className="font-semibold text-slate-900 dark:text-white">{item.event_type.replace(/_/g, " ")}</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.detail}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">{new Date(item.timestamp).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </Card>
        <Card className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Quick reminders</p>
          <div className="space-y-3">
            {mockNotifications.map((notification) => (
              <div key={notification.id} className="rounded-3xl bg-slate-50 p-4 dark:bg-slate-900">
                <p className="font-semibold text-slate-900 dark:text-white">{notification.title}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{notification.subtitle}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-slate-400">{notification.time}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
