import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaBolt, FaHeartbeat, FaShieldAlt, FaLocationArrow, FaBell, FaExclamationTriangle } from "react-icons/fa";
import Card from "../components/Card";
import Button from "../components/Button";
import EmergencyAlertModal from "../components/EmergencyAlertModal";
import { alertApi, adminApi, contactsApi, locationApi } from "../services/api";
import OfflineStore from "../services/offlineStore";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [coordinates, setCoordinates] = useState(null);
  const [latestContact, setLatestContact] = useState(null);
  const [locationStatus, setLocationStatus] = useState("Waiting for GPS...");
  const [locationUpdatedAt, setLocationUpdatedAt] = useState(null);
  const [trackingActive, setTrackingActive] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const watchIdRef = useRef(null);

  useEffect(() => {
    const loadDashboard = async () => {
      let fetchedOverview = null;
      let fetchedAlerts = [];
      let fetchedContacts = [];

      try {
        const [analyticsRes, alertsRes, contactsRes] = await Promise.allSettled([
          adminApi.analytics(),
          alertApi.list(),
          contactsApi.list(),
        ]);

        if (analyticsRes.status === "fulfilled") {
          fetchedOverview = analyticsRes.value.data;
          setOverview(fetchedOverview);
        }

        if (alertsRes.status === "fulfilled") {
          fetchedAlerts = alertsRes.value.data || [];
          setRecentAlerts(fetchedAlerts);
          await OfflineStore.saveAlerts(fetchedAlerts);
        }

        if (contactsRes.status === "fulfilled") {
          fetchedContacts = contactsRes.value.data || [];
          setContacts(fetchedContacts);
          await OfflineStore.saveContacts(fetchedContacts);
        }
      } catch (err) {
        console.warn("Unable to load dashboard data", err);
      }

      if (!navigator.onLine) {
        const cachedContacts = await OfflineStore.getContacts();
        if (cachedContacts?.length) setContacts(cachedContacts);

        const cachedAlerts = await OfflineStore.getAlerts();
        if (cachedAlerts?.length) setRecentAlerts(cachedAlerts);
      }
    };

    loadDashboard();

    const loadLatestData = async () => {
      try {
        const [contactRes, locationRes] = await Promise.allSettled([
          contactsApi.latest(),
          locationApi.latest(),
        ]);

        if (contactRes.status === "fulfilled") {
          setLatestContact(contactRes.value.data || null);
        }

        if (locationRes.status === "fulfilled") {
          const data = locationRes.value.data;
          if (data && data.latitude != null && data.longitude != null) {
            setCoordinates({
              latitude: Number(data.latitude),
              longitude: Number(data.longitude),
              formatted: `${Number(data.latitude).toFixed(6)}, ${Number(data.longitude).toFixed(6)}`,
            });
            setLocationUpdatedAt(new Date(data.timestamp));
            setLocationStatus("Live location synced");
          }
        }
      } catch (err) {
        console.warn("Unable to load dashboard data", err);
      }
    };

    loadLatestData();
    const interval = window.setInterval(loadLatestData, 5000);

    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        async (pos) => {
          const payload = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            is_emergency: false,
          };

          setCoordinates({
            latitude: payload.latitude,
            longitude: payload.longitude,
            formatted: `${payload.latitude.toFixed(6)}, ${payload.longitude.toFixed(6)}`,
          });
          setLocationStatus("Tracking active");
          setLocationUpdatedAt(new Date());
          setTrackingActive(true);

          try {
            await locationApi.save(payload);
          } catch (saveError) {
            console.warn("Unable to save live location", saveError);
          }
        },
        (err) => {
          setTrackingActive(false);
          setLocationStatus(err.code === 1 ? "Location permission denied" : `GPS error: ${err.message}`);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 10000,
        }
      );
    } else {
      setLocationStatus("Geolocation not supported in browser.");
    }

    return () => {
      window.clearInterval(interval);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const policeNumber = import.meta.env.VITE_POLICE_NUMBER || "15";

  const displayedContact = latestContact || (contacts && contacts.length > 0 ? contacts[0] : null);
  const emergencyNumber = displayedContact?.whatsapp || displayedContact?.phone || "Not configured";

  const sendWhatsAppAlert = ({ includeCoords = true } = {}) => {
    try {
      const emergencyContact = displayedContact?.whatsapp || displayedContact?.phone || "";
      if (!emergencyContact) {
        alert("No emergency contact configured. Please add one in Contacts.");
        return;
      }
      const coords = coordinates ? `${coordinates.latitude.toFixed(6)},${coordinates.longitude.toFixed(6)}` : null;
      const mapsLink = coords ? `https://maps.google.com/?q=${coords}` : "https://maps.google.com";
      const message = encodeURIComponent(`🚨 Emergency!\nPlease check this location: ${mapsLink}`);
      // try web.whatsapp first
      const digits = (emergencyContact || "").replace(/[^0-9]/g, "");
      const waWeb = `https://web.whatsapp.com/send?phone=${digits}&text=${message}`;
      const waMobile = `https://wa.me/${digits}?text=${message}`;
      let win = null;
      try {
        win = window.open(waWeb, "_blank");
      } catch (e) {
        win = window.open(waMobile, "_blank");
      }
      if (!win) alert("Popup blocked. Allow popups to send WhatsApp alert.");
    } catch (e) {
      console.warn(e);
      alert("Unable to prepare WhatsApp alert.");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 overflow-x-hidden px-4 pb-8 sm:px-6 lg:px-8">
      <section className="grid max-w-full gap-6 xl:grid-cols-[0.7fr_0.3fr] items-start">
        <div className="space-y-6">
          <Card className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 shadow-[0_10px_40px_rgba(236,72,153,0.08)]">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl space-y-3 min-w-0">
                <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">Dashboard</p>
                <h1 className="text-[36px] font-bold leading-tight text-[#2D0A3A]">Your safety command center</h1>
                <p className="max-w-2xl text-[15px] leading-7 text-[#6B4B6B]">
                  Monitor live activity and activate emergency response from a calm, focused command view.
                </p>
              </div>
               <Button type="button" variant="danger" className="h-12 min-w-[160px] px-5 text-sm font-bold" onClick={() => navigate("/app/sos") }>
                Open Mash Emergency
              </Button>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-4 shadow-[0_10px_40px_rgba(236,72,153,0.08)] min-h-[120px]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-white shadow-sm">
                  <FaHeartbeat className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">Active users</p>
                </div>
              </div>
              <p className="mt-4 text-[34px] font-bold text-[#2D0A3A]">{overview?.users?.total_users ?? "--"}</p>
              <p className="mt-2 text-[14px] text-[#6B4B6B]">Current active profiles.</p>
            </div>
            <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-4 shadow-[0_10px_40px_rgba(236,72,153,0.08)] min-h-[120px]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-white shadow-sm">
                  <FaShieldAlt className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">Alerts sent</p>
                </div>
              </div>
              <p className="mt-4 text-[34px] font-bold text-[#2D0A3A]">{overview?.alerts?.total_alerts ?? "--"}</p>
              <p className="mt-2 text-[14px] text-[#6B4B6B]">Signals dispatched.</p>
            </div>
            <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-4 shadow-[0_10px_40px_rgba(236,72,153,0.08)] min-h-[120px]">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-white shadow-sm">
                  <FaBolt className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">System status</p>
                </div>
              </div>
              <p className="mt-4 text-[34px] font-bold text-[#2D0A3A]">Ready</p>
              <p className="mt-2 text-[14px] text-[#6B4B6B]">All systems normal.</p>
            </div>
          </div>

          <Card className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-6 shadow-[0_10px_40px_rgba(236,72,153,0.08)]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">Recent alerts</p>
                <h2 className="mt-2 text-[28px] font-semibold text-[#2D0A3A]">Incident feed</h2>
              </div>
            </div>
            <div className="mt-6 max-h-[360px] space-y-3 overflow-y-auto pr-2">
              {recentAlerts.length === 0 ? (
                <div className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 text-[#6B4B6B] shadow-[0_10px_30px_rgba(236,72,153,0.08)]">
                  No alerts yet. The feed will update when incidents are reported.
                </div>
              ) : (
                recentAlerts.slice(0, 6).map((alert) => (
                  <div key={alert.id} className="flex items-start gap-4 rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-4 shadow-[0_10px_30px_rgba(236,72,153,0.08)] min-w-0">
                    <div className="mt-1 flex h-12 w-12 items-center justify-center rounded-[18px] bg-[#FCE7F3] text-[#DB2777] shadow-sm">
                      <FaExclamationTriangle className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                                      <p className="text-[16px] font-semibold text-[#2D0A3A] break-words whitespace-normal">{alert.message || "SOS alert received"}</p>
                          <p className="mt-1 text-sm text-[#6B4B6B]">{new Date(alert.created_at).toLocaleString()}</p>
                        </div>
                        <span className="inline-flex items-center h-7 px-3 text-xs font-semibold rounded-full border border-[rgba(236,72,153,0.12)] bg-[#FFF0F6] text-[#DB2777] uppercase tracking-[0.18em]">
                          {alert.status || "Pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-6 shadow-[0_10px_40px_rgba(236,72,153,0.08)]">
            <div>
              <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">Quick actions</p>
              <h2 className="mt-2 text-[24px] font-semibold text-[#2D0A3A]">Emergency tools</h2>
            </div>
            <div className="mt-5 grid gap-3">
              <Button type="button" variant="primary" className="h-12 justify-start px-4 text-sm font-semibold" onClick={() => setAlertModalOpen(true)}>
                <span className="mr-3 inline-flex h-10 w-10 items-center justify-center rounded-[16px] bg-white text-[#C026D3] shadow-sm">
                  <FaBell className="h-5 w-5" />
                </span>
                Send Alert
              </Button>
              <Button type="button" variant="secondary" className="h-12 justify-start px-4 text-sm font-semibold" onClick={() => window.open(coordinates ? `https://maps.google.com/?q=${coordinates.latitude},${coordinates.longitude}` : "https://maps.google.com", "_blank") }>
                <span className="mr-3 inline-flex h-10 w-10 items-center justify-center rounded-[16px] bg-white text-[#C026D3] shadow-sm">
                  <FaLocationArrow className="h-5 w-5" />
                </span>
                Open Map
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="h-12 justify-start px-4 text-sm font-semibold"
                onClick={() => {
                  try {
                    const tel = `tel:${String(policeNumber).replace(/[^+0-9]/g, "")}`;
                    const w = window.open(tel);
                    if (!w) {
                      // fallback to assigning location
                      window.location.href = tel;
                    }
                  } catch (e) {
                    try {
                      window.location.href = `tel:${policeNumber}`;
                    } catch (e2) {
                      alert("Unable to place a call from this device.");
                    }
                  }
                }}
              >
                <span className="mr-3 inline-flex h-10 w-10 items-center justify-center rounded-[16px] bg-white text-[#C026D3] shadow-sm">
                  <FaShieldAlt className="h-5 w-5" />
                </span>
                Contact Police
              </Button>
            </div>
          </Card>

          <Card className="rounded-[24px] border border-[rgba(236,72,153,0.12)] bg-[rgba(255,255,255,0.88)] p-5 shadow-[0_10px_40px_rgba(236,72,153,0.08)]">
            <div>
              <p className="text-[12px] uppercase tracking-[0.35em] text-[#DB2777] font-medium">System status</p>
              <h2 className="mt-2 text-[24px] font-semibold text-[#2D0A3A]">Live health</h2>
            </div>
            <div className="mt-5 space-y-3">
              {[
                {
                  title: "GPS tracker",
                  value: coordinates?.formatted ? "Live" : "Offline",
                  tone: coordinates?.formatted ? "text-emerald-600" : "text-yellow-500",
                },
                {
                  title: "WhatsApp contact",
                  value: emergencyNumber,
                  tone: emergencyNumber !== "Not configured" ? "text-emerald-600" : "text-red-500",
                },
                {
                  title: "Last update",
                  value: locationUpdatedAt ? `${Math.max(0, Math.round((Date.now() - new Date(locationUpdatedAt)) / 1000))}s ago` : "Pending",
                  tone: locationUpdatedAt ? "text-emerald-600" : "text-yellow-500",
                },
                {
                  title: "Live tracking",
                  value: trackingActive ? "Active" : "Paused",
                  tone: trackingActive ? "text-emerald-600" : "text-yellow-500",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-center justify-between rounded-[20px] border border-[rgba(236,72,153,0.12)] bg-white/95 px-4 py-3">
                  <p className="text-sm font-semibold text-[#2D0A3A]">{item.title}</p>
                  <p className={`text-sm font-semibold ${item.tone}`}>{item.value}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>
        <EmergencyAlertModal isOpen={alertModalOpen} onClose={(sent) => setAlertModalOpen(false)} />
    </div>
  );
}
