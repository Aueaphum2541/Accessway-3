"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, LocateFixed, MapPinned, RefreshCw } from "lucide-react";

export type MapReport = {
  id: string;
  title: string;
  type: string;
  severity: "low" | "medium" | "high";
  x: number;
  y: number;
  lat: number;
  lng: number;
};

type GoogleMapProps = {
  origin: string;
  destination: string;
  reports: MapReport[];
  selectedRoute: string;
  navigationActive: boolean;
  apiKeyRevision: number;
  onReportSelect: (id: string) => void;
  onRequestKey: () => void;
};

declare global {
  interface Window {
    google?: any;
    __accessWayGoogleMapsPromise?: Promise<void>;
  }
}

const mapStyles = [
  { elementType: "geometry", stylers: [{ color: "#e9f0eb" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#36524f" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f4f7f4" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ visibility: "off" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#d5e1da" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#cadcd5" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#dce7e1" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#a7d8df" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4f7f85" }] },
];

function loadGoogleMaps(apiKey: string) {
  if (window.google?.maps) return Promise.resolve();
  if (window.__accessWayGoogleMapsPromise) return window.__accessWayGoogleMapsPromise;

  window.__accessWayGoogleMapsPromise = new Promise<void>((resolve, reject) => {
    const callback = `__accesswayMapReady_${Date.now()}`;
    (window as any)[callback] = () => {
      delete (window as any)[callback];
      resolve();
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey,
    )}&libraries=places&v=weekly&callback=${callback}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      window.__accessWayGoogleMapsPromise = undefined;
      reject(new Error("Google Maps script could not be loaded"));
    };
    document.head.appendChild(script);
  });

  return window.__accessWayGoogleMapsPromise;
}

export default function GoogleMap({
  origin,
  destination,
  reports,
  selectedRoute,
  navigationActive,
  apiKeyRevision,
  onReportSelect,
  onRequestKey,
}: GoogleMapProps) {
  const nativeMapRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"loading" | "native" | "embed">("loading");
  const [mapError, setMapError] = useState("");
  const [locating, setLocating] = useState(false);

  const embedUrl = useMemo(() => {
    const start = encodeURIComponent(origin || "Siam Paragon Bangkok");
    const end = encodeURIComponent(destination || "Lumphini Park Bangkok");
    return `https://www.google.com/maps?output=embed&saddr=${start}&daddr=${end}&travelmode=walking&hl=th`;
  }, [origin, destination]);

  const externalUrl = useMemo(() => {
    const start = encodeURIComponent(origin || "Siam Paragon Bangkok");
    const end = encodeURIComponent(destination || "Lumphini Park Bangkok");
    return `https://www.google.com/maps/dir/?api=1&origin=${start}&destination=${end}&travelmode=walking`;
  }, [origin, destination]);

  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      setMode("loading");
      setMapError("");
      try {
        const savedKey = localStorage.getItem("accessway_google_maps_key") ?? "";
        const apiKey = savedKey || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
        if (!apiKey) {
          if (!cancelled) setMode("embed");
          return;
        }

        await loadGoogleMaps(apiKey);
        if (cancelled || !nativeMapRef.current || !window.google?.maps) return;

        const center = { lat: 13.7466, lng: 100.5347 };
        const map = new window.google.maps.Map(nativeMapRef.current, {
          center,
          zoom: 14,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
          styles: mapStyles,
        });

        const directionsService = new window.google.maps.DirectionsService();
        const directionsRenderer = new window.google.maps.DirectionsRenderer({
          map,
          suppressMarkers: false,
          polylineOptions: {
            strokeColor: selectedRoute === "smoothest" ? "#7c6af2" : "#008c7a",
            strokeOpacity: 0.95,
            strokeWeight: navigationActive ? 8 : 6,
          },
        });

        directionsService.route(
          {
            origin: origin || "Siam Paragon Bangkok",
            destination: destination || "Lumphini Park Bangkok",
            travelMode: window.google.maps.TravelMode.WALKING,
            provideRouteAlternatives: true,
          },
          (result: any, status: string) => {
            if (status === "OK" && result) {
              directionsRenderer.setDirections(result);
              const routeIndex = selectedRoute === "fastest" ? 1 : selectedRoute === "smoothest" ? 2 : 0;
              directionsRenderer.setRouteIndex(Math.min(routeIndex, result.routes.length - 1));
            } else {
              setMapError("Directions API ยังไม่เปิดใช้งาน - กำลังแสดงแผนที่แบบ Embed");
              setMode("embed");
            }
          },
        );

        reports.forEach((report) => {
          const marker = new window.google.maps.Marker({
            map,
            position: { lat: report.lat, lng: report.lng },
            title: report.title,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              fillColor: report.severity === "high" ? "#ff5e48" : "#f4a641",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 3,
              scale: report.severity === "high" ? 10 : 8,
            },
          });
          marker.addListener("click", () => onReportSelect(report.id));
        });

        if (!cancelled) setMode("native");
      } catch {
        if (!cancelled) {
          setMapError("โหลด Native Maps ไม่สำเร็จ - ใช้งาน Google Maps Embed แทน");
          setMode("embed");
        }
      }
    }

    initMap();
    return () => {
      cancelled = true;
    };
  }, [
    apiKeyRevision,
    destination,
    navigationActive,
    onReportSelect,
    origin,
    reports,
    selectedRoute,
  ]);

  function locateUser() {
    setLocating(true);
    if (!navigator.geolocation) {
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setLocating(false),
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="map-stage" aria-label="Google Maps">
      <div ref={nativeMapRef} className={`native-map ${mode === "native" ? "is-visible" : ""}`} />

      {mode !== "native" && (
        <iframe
          className={`embed-map ${mode === "loading" ? "is-loading" : ""}`}
          key={embedUrl}
          title="Google Maps accessible walking route"
          src={embedUrl}
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}

      {mode === "loading" && (
        <div className="map-loader">
          <RefreshCw size={22} className="spin" />
          <span>กำลังเชื่อม Google Maps</span>
        </div>
      )}

      {mode === "embed" && (
        <div className="route-visual" aria-hidden="true">
          <svg viewBox="0 0 1000 700" preserveAspectRatio="none">
            <path className="route-shadow" d="M215 605 C 292 520, 268 432, 402 376 S 581 364, 646 242 S 755 145, 843 98" />
            <path
              className={`route-line route-${selectedRoute}`}
              d={
                selectedRoute === "smoothest"
                  ? "M215 605 C 248 518, 352 529, 367 418 S 535 401, 561 303 S 699 217, 843 98"
                  : selectedRoute === "fastest"
                    ? "M215 605 C 352 568, 312 443, 451 407 S 604 315, 654 241 S 744 157, 843 98"
                    : "M215 605 C 292 520, 268 432, 402 376 S 581 364, 646 242 S 755 145, 843 98"
              }
            />
          </svg>
          <div className="route-node route-origin">
            <span />
          </div>
          <div className="route-node route-destination">
            <MapPinned size={18} />
          </div>
          {reports.map((report) => (
            <button
              className={`barrier-dot severity-${report.severity}`}
              style={{ left: `${report.x}%`, top: `${report.y}%` }}
              key={report.id}
              type="button"
              aria-label={`${report.title} ดูรายละเอียด`}
              onClick={() => onReportSelect(report.id)}
            >
              <span>!</span>
            </button>
          ))}
        </div>
      )}

      <div className="map-mode-pill">
        <span className={`live-dot ${mode === "native" ? "native" : ""}`} />
        Google Maps · {mode === "native" ? "Native API" : "Embed"}
        {mode !== "native" && (
          <button type="button" onClick={onRequestKey}>
            เชื่อม API
          </button>
        )}
      </div>

      <div className="map-float-controls">
        <button type="button" onClick={locateUser} aria-label="หาตำแหน่งของฉัน">
          <LocateFixed size={20} className={locating ? "pulse" : ""} />
        </button>
        <a href={externalUrl} target="_blank" rel="noreferrer" aria-label="เปิดเส้นทางใน Google Maps">
          <ExternalLink size={20} />
        </a>
      </div>

      {mapError && <div className="map-error">{mapError}</div>}
    </div>
  );
}
