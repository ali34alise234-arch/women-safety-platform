import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaRedoAlt, FaShieldAlt } from 'react-icons/fa';
import useMeshEmergency from '../hooks/useMeshEmergency';
import SyncService from '../services/syncService';

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-3xl border border-[#F3E6F4] bg-white px-5 py-6 shadow-sm">
      <p className="text-xs uppercase tracking-[0.24em] text-[#7C3AED]">{label}</p>
      <div className="mt-3 text-2xl font-semibold text-[#2D0A3A]">{value}</div>
      {note ? <p className="mt-2 text-sm leading-6 text-[#6B2A57]">{note}</p> : null}
    </div>
  );
}

function RelayUserCard({ user }) {
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-[#F3E6F4] bg-[#FBF5FF] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-[#2D0A3A] truncate">{user.name}</p>
        <p className="mt-1 text-xs leading-5 text-[#6B2A57]">{user.deviceType}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">{user.status}</span>
        <span className="text-xs text-[#6B2A57]">{user.lastActiveLabel}</span>
      </div>
    </div>
  );
}

export default function EmergencyMeshPage() {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [dismissedSendError, setDismissedSendError] = useState(false);

  const {
    activeRelayUsers,
    connectionState,
    modeLabel,
    deliveryMethod,
    statusMessage,
    operationMessage,
    sendState,
    sendError,
    canSend,
    pendingOfflineCount,
    lastSuccessfulSync,
    refreshRelayStatus,
    sendEmergency,
    clearSendError,
  } = useMeshEmergency();

  useEffect(() => {
    async function loadPending() {
      const count = await SyncService.getPendingCount();
      setPendingCount(count || 0);
    }
    loadPending();
  }, []);

  const relayCount = (activeRelayUsers && activeRelayUsers.length) || 0;
  const isSending = sendState === 'preparing' || sendState === 'sending';

  async function handleSend() {
    setToast(null);
    setDismissedSendError(false);
    try {
      const result = await sendEmergency();
      if (result?.queued) {
        setToast({ type: 'warning', message: 'Alert queued and will retry when online.' });
      } else {
        // successful delivery — clear any previously shown send error
        clearSendError();
        setToast({ type: 'success', message: 'Emergency alerts delivered.' });
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Unable to send emergency alert.' });
    }
  }

  async function handleRetry() {
    setToast(null);
    setDismissedSendError(false);
    try {
      await SyncService.syncPendingAlerts();
      const count = await SyncService.getPendingCount();
      setPendingCount(count || 0);
      // clear the queued UI after successful retry
      clearSendError();
      setToast({ type: 'success', message: 'Pending alerts retried.' });
    } catch (err) {
      setToast({ type: 'error', message: 'Retry failed. Will continue retrying in background.' });
    }
  }

  // reset dismissed state whenever the hook's sendError changes
  useEffect(() => {
    setDismissedSendError(false);
  }, [sendError]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function onClear() {
      setDismissedSendError(true);
    }
    window.addEventListener('mesh:clearSendError', onClear);
    return () => window.removeEventListener('mesh:clearSendError', onClear);
  }, []);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">Emergency Relay Center</p>
            <h1 className="mt-1 text-2xl font-semibold text-[#2D0A3A]">Reliable emergency delivery and offline retry system</h1>
            <p className="mt-2 text-sm text-[#6B2A57] max-w-2xl">Shows internet availability, queued alerts, and verified relay users. Designed for clarity in emergencies.</p>
          </div>
          <div className="mt-3 sm:mt-0 flex items-center gap-3">
            <div className={`rounded-full px-3 py-2 text-sm font-semibold ${connectionState === 'online' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
              {connectionState === 'online' ? 'Online' : 'Offline'}
            </div>
            <div className="rounded-full px-3 py-2 text-sm bg-white border border-[#F3E6F4]">Queued: {pendingCount}</div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: main actions and primary controls */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#F3E6F4] bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#2D0A3A]">Emergency Actions</p>
                  <p className="mt-1 text-xs text-[#6B2A57]">Send alerts immediately, refresh relay status or retry queued alerts.</p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <button
                  onClick={handleSend}
                  disabled={isSending || !canSend}
                  className={`w-full rounded-lg px-4 py-3 text-sm font-semibold text-white shadow ${isSending || !canSend ? 'bg-slate-300 cursor-not-allowed' : 'bg-gradient-to-r from-[#C026D3] to-[#EC4899]'}`}
                >
                  {isSending ? 'Sending…' : 'Send Emergency Alert'}
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => { refreshRelayStatus(); clearSendError(); }}
                    className="w-full rounded-lg border border-[#F3E6F4] bg-white px-4 py-3 text-sm font-medium text-[#2D0A3A] shadow-sm"
                  >
                    Refresh Status
                  </button>
                  <button
                    onClick={handleRetry}
                    className="w-full rounded-lg border border-[#F3E6F4] bg-white px-4 py-3 text-sm font-medium text-[#2D0A3A] shadow-sm"
                  >
                    Retry Queue
                  </button>
                </div>

                {sendError && !dismissedSendError && (
                  (() => {
                    const isQueued = String(sendError).toLowerCase().includes('queue') || String(sendState).toLowerCase() === 'failed';
                    const boxClass = isQueued ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700';
                    return (
                      <div className={`mt-3 rounded-md px-3 py-3 text-sm ${boxClass} flex items-start justify-between`}>
                        <div className="max-w-[80%]">{sendError}</div>
                        <button onClick={() => setDismissedSendError(true)} className="ml-3 text-xs font-medium text-[#6B2A57] underline">Dismiss</button>
                      </div>
                    );
                  })()
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#F3E6F4] bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-3">
                <div className="min-w-[12rem] flex-1 rounded-lg border border-[#F3E6F4] bg-white px-4 py-3">
                  <p className="text-xs font-medium text-[#6B2A57]">Mode</p>
                  <div className="mt-1 text-lg font-semibold text-[#2D0A3A]">{modeLabel}</div>
                  <div className="mt-1 text-sm text-[#6B2A57]">{statusMessage}</div>
                </div>
                <div className="min-w-[12rem] flex-1 rounded-lg border border-[#F3E6F4] bg-white px-4 py-3">
                  <p className="text-xs font-medium text-[#6B2A57]">Delivery</p>
                  <div className="mt-1 text-lg font-semibold text-[#2D0A3A]">{deliveryMethod}</div>
                  <div className="mt-1 text-sm text-[#6B2A57]">{operationMessage}</div>
                </div>
                <div className="min-w-[12rem] flex-1 rounded-lg border border-[#F3E6F4] bg-white px-4 py-3">
                  <p className="text-xs font-medium text-[#6B2A57]">Relay Users</p>
                  <div className="mt-1 text-lg font-semibold text-[#2D0A3A]">{relayCount} Active</div>
                  <div className="mt-1 text-sm text-[#6B2A57]">Only verified active users are shown.</div>
                </div>
                <div className="min-w-[12rem] flex-1 rounded-lg border border-[#F3E6F4] bg-white px-4 py-3">
                  <p className="text-xs font-medium text-[#6B2A57]">Pending Alerts</p>
                  <div className="mt-1 text-lg font-semibold text-[#2D0A3A]">{pendingOfflineCount}</div>
                  <div className="mt-1 text-sm text-[#6B2A57]">Queued for retry when connection returns.</div>
                </div>
              </div>
            </section>
          </div>

          {/* Right: status and relay users */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#F3E6F4] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#2D0A3A]">Active Relay Users</p>
                  <p className="mt-1 text-xs text-[#6B2A57]">Only real active users connected through the backend are displayed.</p>
                </div>
                <div className="text-sm font-semibold text-[#7C3AED]">{relayCount} active</div>
              </div>

              <div className="mt-4 space-y-3">
                {relayCount === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#E9D5FF] bg-[#FAF5FF] p-6 text-center text-sm text-[#6B2A57]">
                    <div className="text-2xl">📡</div>
                    <div className="mt-2 font-semibold text-[#2D0A3A]">No active relay users</div>
                    <div className="mt-1 text-sm text-[#6B2A57]">Nearby active users will appear here. Refresh to re-check.</div>
                  </div>
                ) : (
                  activeRelayUsers.map((user) => (
                    <div key={user.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#F3E6F4] bg-white px-4 py-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#2D0A3A] truncate">{user.name}</div>
                        <div className="mt-1 text-xs text-[#6B2A57]">{user.deviceType}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-[#6B2A57]">{user.status}</div>
                        <div className="mt-1 text-xs text-[#6B2A57]">{user.lastActiveLabel}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#F3E6F4] bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-[#2D0A3A]">Delivery notes</p>
              <p className="mt-2 text-sm text-[#6B2A57]">{operationMessage}</p>
              <p className="mt-3 text-xs text-[#6B2A57]">Last sync: {lastSuccessfulSync ? new Date(lastSuccessfulSync).toLocaleString() : '—'}</p>
            </section>
          </div>
        </div>

        {toast && (
          <div className={`mt-6 rounded-md px-4 py-3 text-sm font-medium ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-800' : toast.type === 'warning' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-800'}`}>
            {toast.message}
          </div>
        )}
      </div>
    </div>
  );
}
