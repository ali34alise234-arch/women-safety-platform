import { useEffect, useRef, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import api, { alertApi } from "../services/api";

const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

function loadGoogleMaps(key) {
  return new Promise((resolve, reject) => {
    if (!key) return reject(new Error("Google Maps API key not configured (VITE_GOOGLE_MAPS_API_KEY)"));
    if (window.google && window.google.maps) return resolve(window.google.maps);
    const id = "gmaps-sdk";
    if (document.getElementById(id)) {
      const interval = setInterval(() => {
        if (window.google && window.google.maps) {
          clearInterval(interval);
          resolve(window.google.maps);
        }
      }, 200);
      return;
    }
    const script = document.createElement("script");
    script.id = id;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&v=weekly`;
    script.async = true;
    script.onload = () => {
      if (window.google && window.google.maps) resolve(window.google.maps);
      else reject(new Error("Google maps failed to load"));
    };
    script.onerror = (e) => reject(e);
    document.head.appendChild(script);
  });
}

function getOsmStaticUrl(lat, lng) {
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=16&size=640x480&markers=${lat},${lng},red-pushpin`;
}

function getOsmLink(lat, lng) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

function getOsmEmbedUrl(lat, lng) {
  const delta = 0.005;
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
}

export default function LiveMapPage() {
  const mapRef = useRef(null);
  const mapElRef = useRef(null);
  const watchIdRef = useRef(null);
  const [status, setStatus] = useState("Idle");
  const [coords, setCoords] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [useOsmFallback, setUseOsmFallback] = useState(false);
  const [osmCenter, setOsmCenter] = useState({ latitude: 0, longitude: 0 });

  useEffect(() => {
    if (!GOOGLE_KEY) {
      setMapError("Google Maps API key not configured. Showing OpenStreetMap fallback.");
      setUseOsmFallback(true);
      return;
    }

    loadGoogleMaps(GOOGLE_KEY)
      .then((maps) => {
        const map = new maps.Map(mapElRef.current, {
          center: { lat: 0, lng: 0 },
          zoom: 16,
          disableDefaultUI: true,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#0f172a" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#0f172a" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
          ],
        });
        mapRef.current = map;
        mapRef.current.userMarker = new maps.Marker({
          map: mapRef.current,
          title: "You",
          optimized: true,
        });
        mapRef.current.emergencyMarker = new maps.Marker({
          map: mapRef.current,
          title: "Emergency",
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: "#ff0033",
            fillOpacity: 1,
            strokeWeight: 0,
          },
        });
        setMapReady(true);
      })
      .catch((err) => {
        setMapError(err.message || "Google Maps failed to load");
        setUseOsmFallback(true);
        setStatus("Google Maps failed to load");
        console.error(err);
      });

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  const sendLocationToServer = async (position, isEmergency = false) => {
    try {
      await api.post("alerts/location/", {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        is_emergency: isEmergency,
      });
    } catch (e) {
      console.warn("Failed to send location to server", e);
    }
  };

  const handlePosition = (position) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    const newCoords = { latitude: lat, longitude: lng };
    setCoords(newCoords);
    setAccuracy(position.coords.accuracy);
    setLastUpdated(new Date().toISOString());
    setStatus("Location updated");
    setOsmCenter(newCoords);
    if (mapRef.current) {
      mapRef.current.setCenter({ lat, lng });
      mapRef.current.userMarker.setPosition({ lat, lng });
    }
    sendLocationToServer(position, false);
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      setStatus("Geolocation not supported");
      return;
    }
    setStatus("Starting tracking...");
    const id = navigator.geolocation.watchPosition(
      handlePosition,
      (err) => {
        setStatus(`GPS error: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
    watchIdRef.current = id;
    setIsTracking(true);
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setIsTracking(false);
      setStatus("Tracking stopped");
    }
  };

  const centerMap = () => {
    if (!coords || !mapRef.current) return;
    mapRef.current.setCenter({ lat: coords.latitude, lng: coords.longitude });
    setStatus("Map centered");
  };

  const shareLocation = async () => {
    if (!coords) return;
    const url = `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Map link copied to clipboard");
    } catch (e) {
      window.open(url, "_blank");
    }
  };

  const openExternal = () => {
    if (!coords) return;
    const url = `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
    window.open(url, "_blank");
  };

  const triggerSOSFromMap = async () => {
    if (!coords) return;
    setStatus("Triggering SOS...");
    try {
      await alertApi.triggerSOS({
        latitude: coords.latitude,
        longitude: coords.longitude,
        map_url: `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`,
        message: "Emergency triggered from Live Map",
      });
      setStatus("SOS triggered");
    } catch (e) {
      setStatus("Failed to trigger SOS");
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[36px] border border-white/20 bg-[#FFF4FA]/60 p-6 shadow-pinkGlow backdrop-blur-xl">
        <h2 className="text-3xl font-semibold text-[#4A044E]">Live Map</h2>
        <p className="mt-2 text-sm text-[#9D174D]">Track your location in real time and share emergency routes with your guardians instantly.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="p-0 rounded-[32px] overflow-hidden">
          {mapReady && !useOsmFallback ? (
            <div ref={mapElRef} className="h-[70vh] w-full" style={{ overflow: "hidden" }} />
          ) : (
            <div className="flex h-[70vh] w-full flex-col items-center justify-start rounded-[24px] bg-[#FFF4FA] p-4 text-center text-[#4A044E]">
              <div className="mb-4 text-lg font-semibold text-[#4A044E]">Live map is active</div>
              <div className="max-w-[32rem] text-sm leading-relaxed">
                {mapError || "OpenStreetMap fallback is shown because Google Maps is not configured."}
              </div>
              <div className="mt-4 w-full overflow-hidden rounded-2xl border border-white/20 bg-[#FFEAF5]">
                <iframe
                  title="OpenStreetMap Live Preview"
                  src={getOsmEmbedUrl(osmCenter.latitude, osmCenter.longitude)}
                  className="h-[55vh] w-full border-0"
                  loading="eager"
                />
                <div className="space-y-2 border-t border-white/10 bg-[#FFF4FA] p-3 text-left text-xs text-[#9D174D]">
                  <p>OpenStreetMap fallback is shown by default when Google Maps is unavailable.</p>
                  <p className="truncate">Center: {osmCenter.latitude.toFixed(6)}, {osmCenter.longitude.toFixed(6)}</p>
                  <p>
                    <a href={getOsmLink(osmCenter.latitude, osmCenter.longitude)} target="_blank" rel="noreferrer" className="text-indigo-300 hover:text-indigo-200">
                      Open location in OpenStreetMap
                    </a>
                  </p>
                </div>
              </div>
            </div>
          )}
        </Card>
        <div className="space-y-4">
          <Card>
            <p className="text-sm text-slate-400">GPS Status</p>
            <p className="text-lg font-semibold text-white">{status}</p>
            <div className="mt-3 space-y-2">
              <p className="text-xs text-slate-400">Latitude</p>
              <p className="font-mono text-white">{coords?.latitude ?? "—"}</p>
              <p className="text-xs text-slate-400">Longitude</p>
              <p className="font-mono text-white">{coords?.longitude ?? "—"}</p>
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="font-mono text-white">{accuracy ?? "—"} meters</p>
              <p className="text-xs text-slate-400">Last updated</p>
              <p className="font-mono text-white">{lastUpdated ?? "—"}</p>
            </div>
          </Card>

          <Card>
            <div className="flex flex-col gap-3">
              <Button onClick={centerMap} variant="primary">Center Location</Button>
              {!isTracking ? (
                <Button onClick={startTracking} variant="secondary">Start Tracking</Button>
              ) : (
                <Button onClick={stopTracking} variant="danger">Stop Tracking</Button>
              )}
              <Button onClick={shareLocation} variant="neutral">Share Location</Button>
              <Button onClick={openExternal} variant="neutral">Open External Maps</Button>
              <Button onClick={triggerSOSFromMap} variant="danger">Trigger SOS</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
