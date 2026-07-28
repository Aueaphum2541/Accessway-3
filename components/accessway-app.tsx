"use client";

import {
  Accessibility,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bike,
  Building2,
  Camera,
  Check,
  ChevronRight,
  CircleDot,
  Clock3,
  Construction,
  Eye,
  Footprints,
  Gauge,
  HeartHandshake,
  History,
  KeyRound,
  Layers3,
  Lightbulb,
  LocateFixed,
  Map,
  MapPin,
  Menu,
  MessageCircleMore,
  Mic2,
  MoreHorizontal,
  Navigation2,
  PanelLeftClose,
  Route,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  TicketCheck,
  TrafficCone,
  UserRound,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import GoogleMap, { type MapReport } from "./google-map";

const Wheelchair = Accessibility;

type ActiveTab = "route" | "reports" | "community";
type MobilityType = "manual" | "powered" | "cane" | "vision";
type RouteId = "safest" | "smoothest" | "fastest";
type CaseStatus = "received" | "verified" | "assigned" | "progress" | "resolved";

type Report = MapReport & {
  place: string;
  date: string;
  status: CaseStatus;
  district: string;
  votes: number;
  description: string;
};

const mobilityProfiles: Array<{
  id: MobilityType;
  label: string;
  hint: string;
  icon: typeof Wheelchair;
}> = [
  { id: "manual", label: "รถเข็นธรรมดา", hint: "ลดความชันและระยะทาง", icon: Wheelchair },
  { id: "powered", label: "รถเข็นไฟฟ้า", hint: "เน้นทางต่อเนื่องและทางลาด", icon: Zap },
  { id: "cane", label: "ไม้เท้า / Walker", hint: "พื้นเรียบและจุดพัก", icon: Footprints },
  { id: "vision", label: "ผู้มีสายตาเลือนราง", hint: "ทางนำสัมผัสและไฟสว่าง", icon: Eye },
];

const routeOptions: Array<{
  id: RouteId;
  name: string;
  thaiName: string;
  score: number;
  distance: string;
  time: string;
  color: string;
  icon: typeof ShieldCheck;
  tags: string[];
  desc: string;
}> = [
  {
    id: "safest",
    name: "Safest",
    thaiName: "ปลอดภัยที่สุด",
    score: 92,
    distance: "4.8 กม.",
    time: "18 นาที",
    color: "#008c7a",
    icon: ShieldCheck,
    tags: ["ทางลาด 12 จุด", "พื้นเรียบ", "ไฟสว่าง"],
    desc: "เลี่ยง 3 จุดเสี่ยง และไม่มีบันไดตลอดเส้นทาง",
  },
  {
    id: "smoothest",
    name: "Smoothest",
    thaiName: "พื้นผิวดีที่สุด",
    score: 88,
    distance: "5.2 กม.",
    time: "21 นาที",
    color: "#7262e8",
    icon: Sparkles,
    tags: ["พื้นเรียบ 94%", "ทางกว้าง", "ทางลาด"],
    desc: "เหมาะกับรถเข็นธรรมดา ใช้แรงน้อยกว่าเส้นทางทั่วไป",
  },
  {
    id: "fastest",
    name: "Fastest",
    thaiName: "เร็วที่สุด",
    score: 80,
    distance: "4.4 กม.",
    time: "16 นาที",
    color: "#2b7ed6",
    icon: Gauge,
    tags: ["ทางลาด 8 จุด", "คนหนาแน่น", "ทางข้าม"],
    desc: "เร็วกว่า 2 นาที แต่ผ่านพื้นที่คนหนาแน่นหนึ่งช่วง",
  },
];

const initialReports: Report[] = [
  {
    id: "AW-BKK-2512-0312",
    title: "ทางเท้าแตกร้าว",
    type: "broken",
    severity: "high",
    x: 52,
    y: 49,
    lat: 13.7447,
    lng: 100.5317,
    place: "ถนนพระราม 1 · ปทุมวัน",
    date: "วันนี้ · 10:32",
    status: "progress",
    district: "เขตปทุมวัน",
    votes: 24,
    description: "พื้นต่างระดับและมีรอยแตกกว้าง รถเข็นผ่านได้ยาก",
  },
  {
    id: "AW-BKK-2512-0298",
    title: "ไม่มีทางลาดขึ้นฟุตบาท",
    type: "ramp",
    severity: "high",
    x: 64,
    y: 35,
    lat: 13.7484,
    lng: 100.5414,
    place: "ซอยจุฬา 12 · ปทุมวัน",
    date: "วันนี้ · 09:48",
    status: "assigned",
    district: "เขตปทุมวัน",
    votes: 18,
    description: "ขอบทางสูงประมาณ 18 ซม. และไม่มี curb ramp",
  },
  {
    id: "AW-BKK-2512-0265",
    title: "สิ่งกีดขวางทางเท้า",
    type: "obstruction",
    severity: "medium",
    x: 38,
    y: 62,
    lat: 13.7391,
    lng: 100.5264,
    place: "ถนนอังรีดูนังต์",
    date: "เมื่อวาน · 17:20",
    status: "verified",
    district: "เขตปทุมวัน",
    votes: 9,
    description: "ป้ายก่อสร้างกีดขวาง เหลือช่องทางเดินน้อยกว่า 90 ซม.",
  },
  {
    id: "AW-BKK-2512-0219",
    title: "ไฟทางเดินชำรุด",
    type: "lighting",
    severity: "low",
    x: 73,
    y: 58,
    lat: 13.7418,
    lng: 100.5482,
    place: "สวนลุมพินี ประตู 3",
    date: "25 ก.ค. · 20:04",
    status: "resolved",
    district: "เขตปทุมวัน",
    votes: 31,
    description: "จุดทางข้ามมืด ไฟซ่อมเสร็จแล้วเมื่อ 27 ก.ค.",
  },
];

const issueTypes = [
  { id: "broken", label: "ทางเท้าแตก", icon: Construction },
  { id: "ramp", label: "ไม่มีทางลาด", icon: Accessibility },
  { id: "obstruction", label: "มีสิ่งกีดขวาง", icon: TrafficCone },
  { id: "tactile", label: "ทางนำชำรุด", icon: CircleDot },
  { id: "lighting", label: "แสงสว่างไม่พอ", icon: Lightbulb },
  { id: "crossing", label: "ทางข้ามไม่ปลอดภัย", icon: Footprints },
];

const statusMeta: Record<CaseStatus, { label: string; short: string; color: string }> = {
  received: { label: "รับเรื่องแล้ว", short: "รับเรื่อง", color: "#58a6ff" },
  verified: { label: "AI ตรวจสอบแล้ว", short: "ตรวจสอบแล้ว", color: "#00a68f" },
  assigned: { label: "ส่งต่อหน่วยงาน", short: "มอบหมายแล้ว", color: "#8c72f6" },
  progress: { label: "กำลังดำเนินการ", short: "กำลังซ่อม", color: "#f4a641" },
  resolved: { label: "แก้ไขเรียบร้อย", short: "เสร็จสิ้น", color: "#0f9f71" },
};

const districts = [
  { name: "ปทุมวัน", reports: 545, resolved: 30, risk: "สูง" },
  { name: "ราชเทวี", reports: 385, resolved: 35, risk: "สูง" },
  { name: "คลองเตย", reports: 379, resolved: 26, risk: "กลาง" },
];

function LogoMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand-lockup ${compact ? "compact" : ""}`}>
      <div className="brand-mark" aria-hidden="true">
        <MapPin size={compact ? 24 : 30} />
        <Wheelchair size={compact ? 14 : 17} className="brand-wheelchair" />
      </div>
      {!compact && (
        <div>
          <strong>AccessWay</strong>
          <span>BKK</span>
        </div>
      )}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  icon: Icon,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  icon: typeof ShieldCheck;
}) {
  return (
    <button type="button" className="preference-row" onClick={onChange} aria-pressed={checked}>
      <span className="preference-icon">
        <Icon size={18} />
      </span>
      <span>{label}</span>
      <span className={`switch ${checked ? "on" : ""}`}>
        <span />
      </span>
    </button>
  );
}

function Modal({
  title,
  eyebrow,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className={`modal-card ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="ปิด">
            <X size={20} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export default function AccessWayApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("route");
  const [origin, setOrigin] = useState("สยามพารากอน");
  const [destination, setDestination] = useState("สวนลุมพินี");
  const [selectedRoute, setSelectedRoute] = useState<RouteId>("safest");
  const [mobility, setMobility] = useState<MobilityType>("manual");
  const [preferences, setPreferences] = useState({
    avoidStairs: true,
    requireRamps: true,
    smoothSurface: true,
    betterLighting: false,
  });
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [profileOpen, setProfileOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [mapsKeyOpen, setMapsKeyOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [navigationActive, setNavigationActive] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [apiKeyRevision, setApiKeyRevision] = useState(0);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      const savedReports = localStorage.getItem("accessway_reports");
      const savedProfile = localStorage.getItem("accessway_profile");
      if (savedReports) {
        const parsed = JSON.parse(savedReports);
        if (Array.isArray(parsed) && parsed.length) setReports(parsed);
      }
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.mobility) setMobility(parsed.mobility);
        if (parsed.preferences) setPreferences(parsed.preferences);
      }
    } catch {
      // Keep the resilient defaults when local browser data is invalid.
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selectedRouteData = routeOptions.find((route) => route.id === selectedRoute)!;
  const selectedCase = reports.find((report) => report.id === selectedCaseId) ?? null;
  const activeProfile = mobilityProfiles.find((profile) => profile.id === mobility)!;

  const handleReportSelect = useCallback((id: string) => {
    setSelectedCaseId(id);
  }, []);

  const stats = useMemo(
    () => ({
      active: reports.filter((report) => report.status !== "resolved").length,
      resolved: reports.filter((report) => report.status === "resolved").length,
      high: reports.filter((report) => report.severity === "high" && report.status !== "resolved").length,
    }),
    [reports],
  );

  function swapRoute() {
    setOrigin(destination);
    setDestination(origin);
    setToast("สลับจุดเริ่มต้นและปลายทางแล้ว");
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setOrigin("ตำแหน่งปัจจุบัน");
      return;
    }
    setToast("กำลังหาตำแหน่งปัจจุบัน…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin(`${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`);
        setToast("ใช้ตำแหน่งปัจจุบันเป็นจุดเริ่มต้นแล้ว");
      },
      () => {
        setOrigin("ตำแหน่งปัจจุบัน · กรุงเทพฯ");
        setToast("ใช้ตำแหน่งโดยประมาณ");
      },
      { enableHighAccuracy: true, timeout: 7000 },
    );
  }

  function startNavigation() {
    setNavigationActive(true);
    setToast(`เริ่มนำทางด้วยเส้นทาง ${selectedRouteData.thaiName}`);
    if (voiceOn && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(
        new SpeechSynthesisUtterance("เริ่มนำทาง อีกหนึ่งร้อยยี่สิบเมตร เลี้ยวขวาเข้าสู่ซอยจุฬา สิบสอง"),
      );
    }
  }

  function saveProfile() {
    localStorage.setItem("accessway_profile", JSON.stringify({ mobility, preferences }));
    setProfileOpen(false);
    setToast("บันทึกโปรไฟล์การเดินทางแล้ว");
  }

  function addReport(report: Report) {
    const updated = [report, ...reports];
    setReports(updated);
    localStorage.setItem("accessway_reports", JSON.stringify(updated));
    setReportOpen(false);
    setSelectedCaseId(report.id);
    setToast("รับรายงานแล้ว · AI กำลังตรวจสอบภาพและตำแหน่ง");

    window.setTimeout(() => {
      setReports((current) => {
        const verified = current.map((item) =>
          item.id === report.id ? { ...item, status: "verified" as CaseStatus } : item,
        );
        localStorage.setItem("accessway_reports", JSON.stringify(verified));
        return verified;
      });
      setToast("AI ตรวจสอบรายงานแล้ว · อัปเดตคะแนนเส้นทางเรียบร้อย");
    }, 1800);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="mobile-menu"
          onClick={() => setSidebarOpen((open) => !open)}
          aria-label="เปิดเมนู"
        >
          <Menu size={22} />
        </button>
        <LogoMark />
        <div className="topbar-center">
          <span className="system-online">
            <span />
            Bangkok accessibility network
          </span>
          <span className="topbar-divider" />
          <span>อัปเดตล่าสุด 2 นาทีที่แล้ว</span>
        </div>
        <div className="topbar-actions">
          <button type="button" className="status-button" onClick={() => setMapsKeyOpen(true)}>
            <KeyRound size={16} />
            <span>Google Maps</span>
            <i />
          </button>
          <button type="button" className="icon-button notification" aria-label="การแจ้งเตือน">
            <Bell size={19} />
            <b>2</b>
          </button>
          <button type="button" className="avatar-button" onClick={() => setProfileOpen(true)}>
            <span>PT</span>
            <div>
              <strong>Phatpitcha</strong>
              <small>{activeProfile.label}</small>
            </div>
          </button>
        </div>
      </header>

      <aside className={`side-rail ${sidebarOpen ? "open" : ""}`}>
        <div className="rail-nav">
          <button
            type="button"
            className={activeTab === "route" ? "active" : ""}
            onClick={() => {
              setActiveTab("route");
              setSidebarOpen(false);
            }}
          >
            <Route size={22} />
            <span>เส้นทาง</span>
          </button>
          <button
            type="button"
            className={activeTab === "reports" ? "active" : ""}
            onClick={() => {
              setActiveTab("reports");
              setSidebarOpen(false);
            }}
          >
            <History size={22} />
            <span>รายงาน</span>
            <b>{stats.active}</b>
          </button>
          <button
            type="button"
            className={activeTab === "community" ? "active" : ""}
            onClick={() => {
              setActiveTab("community");
              setSidebarOpen(false);
            }}
          >
            <HeartHandshake size={22} />
            <span>ชุมชน</span>
          </button>
        </div>
        <div className="rail-bottom">
          <button type="button" onClick={() => setProfileOpen(true)}>
            <Settings2 size={21} />
            <span>โปรไฟล์</span>
          </button>
          <button type="button" aria-label="ย่อเมนู" className="desktop-only">
            <PanelLeftClose size={20} />
          </button>
        </div>
      </aside>

      <section className="workspace">
        <aside className="control-panel">
          {activeTab === "route" && (
            <RoutePanel
              origin={origin}
              destination={destination}
              setOrigin={setOrigin}
              setDestination={setDestination}
              selectedRoute={selectedRoute}
              setSelectedRoute={setSelectedRoute}
              activeProfile={activeProfile}
              onSwap={swapRoute}
              onLocate={useCurrentLocation}
              onProfile={() => setProfileOpen(true)}
              onNavigate={startNavigation}
              onReport={() => setReportOpen(true)}
            />
          )}
          {activeTab === "reports" && (
            <ReportsPanel
              reports={reports}
              stats={stats}
              onOpen={setSelectedCaseId}
              onCreate={() => setReportOpen(true)}
            />
          )}
          {activeTab === "community" && <CommunityPanel />}
        </aside>

        <div className="map-container">
          <GoogleMap
            origin={origin}
            destination={destination}
            reports={reports}
            selectedRoute={selectedRoute}
            navigationActive={navigationActive}
            apiKeyRevision={apiKeyRevision}
            onReportSelect={handleReportSelect}
            onRequestKey={() => setMapsKeyOpen(true)}
          />

          <div className="map-search-mobile">
            <Search size={18} />
            <div>
              <span>ปลายทาง</span>
              <strong>{destination}</strong>
            </div>
            <button type="button" aria-label="ตัวเลือก">
              <MoreHorizontal size={20} />
            </button>
          </div>

          <div className="map-summary-card">
            <div className="summary-score">
              <span>{selectedRouteData.score}</span>
              <small>/100</small>
            </div>
            <div>
              <span className="eyebrow">ACCESSIBILITY SCORE</span>
              <strong>{selectedRouteData.thaiName}</strong>
              <p>{selectedRouteData.desc}</p>
            </div>
            <button type="button" onClick={() => setActiveTab("route")}>
              รายละเอียด <ChevronRight size={16} />
            </button>
          </div>

          <div className="map-legend">
            <span><i className="legend-route" />เส้นทางแนะนำ</span>
            <span><i className="legend-risk" />จุดเสี่ยง</span>
            <span><i className="legend-access" />สิ่งอำนวยความสะดวก</span>
          </div>

          <button type="button" className="floating-report" onClick={() => setReportOpen(true)}>
            <Camera size={20} />
            <span>รายงานจุดกีดขวาง</span>
          </button>

          {navigationActive && (
            <NavigationOverlay
              destination={destination}
              voiceOn={voiceOn}
              setVoiceOn={setVoiceOn}
              onEnd={() => {
                setNavigationActive(false);
                setToast("สิ้นสุดการนำทางแล้ว ขอบคุณที่เดินทางกับ AccessWay");
              }}
              onReport={() => setReportOpen(true)}
            />
          )}
        </div>
      </section>

      <nav className="mobile-nav" aria-label="เมนูหลัก">
        <button type="button" className={activeTab === "route" ? "active" : ""} onClick={() => setActiveTab("route")}>
          <Route size={20} /><span>เส้นทาง</span>
        </button>
        <button type="button" className={activeTab === "reports" ? "active" : ""} onClick={() => setActiveTab("reports")}>
          <History size={20} /><span>รายงาน</span>
        </button>
        <button type="button" className="report-main" onClick={() => setReportOpen(true)}>
          <Camera size={22} /><span>แจ้งปัญหา</span>
        </button>
        <button type="button" className={activeTab === "community" ? "active" : ""} onClick={() => setActiveTab("community")}>
          <HeartHandshake size={20} /><span>ชุมชน</span>
        </button>
        <button type="button" onClick={() => setProfileOpen(true)}>
          <UserRound size={20} /><span>โปรไฟล์</span>
        </button>
      </nav>

      {profileOpen && (
        <ProfileModal
          mobility={mobility}
          setMobility={setMobility}
          preferences={preferences}
          setPreferences={setPreferences}
          onSave={saveProfile}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {reportOpen && (
        <ReportModal
          onClose={() => setReportOpen(false)}
          onSubmit={addReport}
          destination={destination}
        />
      )}

      {selectedCase && (
        <CaseModal
          report={selectedCase}
          onClose={() => setSelectedCaseId(null)}
          onShare={() => {
            const shareData = { title: selectedCase.title, text: `${selectedCase.id} · ${selectedCase.place}` };
            if (navigator.share) navigator.share(shareData).catch(() => undefined);
            else {
              navigator.clipboard?.writeText(`${shareData.title} - ${shareData.text}`);
              setToast("คัดลอกรายละเอียดรายงานแล้ว");
            }
          }}
        />
      )}

      {mapsKeyOpen && (
        <MapsKeyModal
          onClose={() => setMapsKeyOpen(false)}
          onSave={() => {
            setApiKeyRevision((revision) => revision + 1);
            setMapsKeyOpen(false);
            setToast("กำลังเชื่อมต่อ Google Maps Native API");
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <BadgeCheck size={20} />
          <span>{toast}</span>
        </div>
      )}
    </main>
  );
}

function RoutePanel({
  origin,
  destination,
  setOrigin,
  setDestination,
  selectedRoute,
  setSelectedRoute,
  activeProfile,
  onSwap,
  onLocate,
  onProfile,
  onNavigate,
  onReport,
}: {
  origin: string;
  destination: string;
  setOrigin: (value: string) => void;
  setDestination: (value: string) => void;
  selectedRoute: RouteId;
  setSelectedRoute: (value: RouteId) => void;
  activeProfile: (typeof mobilityProfiles)[number];
  onSwap: () => void;
  onLocate: () => void;
  onProfile: () => void;
  onNavigate: () => void;
  onReport: () => void;
}) {
  const ActiveIcon = activeProfile.icon;
  return (
    <div className="panel-scroll">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">PLAN YOUR ROUTE</span>
          <h1>ไปได้ทุกที่<br /><em>ในแบบของคุณ</em></h1>
        </div>
        <span className="access-badge">
          <Accessibility size={16} />
          Accessible
        </span>
      </div>

      <div className="route-fields">
        <div className="route-rail">
          <i className="start" />
          <span />
          <i className="end" />
        </div>
        <label>
          <span>จุดเริ่มต้น</span>
          <input value={origin} onChange={(event) => setOrigin(event.target.value)} />
          <button type="button" onClick={onLocate} aria-label="ใช้ตำแหน่งปัจจุบัน">
            <LocateFixed size={18} />
          </button>
        </label>
        <label>
          <span>ปลายทาง</span>
          <input value={destination} onChange={(event) => setDestination(event.target.value)} />
          <button type="button" aria-label="ค้นหาปลายทาง">
            <Search size={18} />
          </button>
        </label>
        <button type="button" className="swap-button" onClick={onSwap} aria-label="สลับต้นทางและปลายทาง">
          <ArrowLeftRight size={18} />
        </button>
      </div>

      <div className="quick-places">
        {["สยาม", "จุฬาฯ", "สวนลุมพินี"].map((place) => (
          <button type="button" key={place} onClick={() => setDestination(place)}>
            <MapPin size={14} /> {place}
          </button>
        ))}
      </div>

      <button type="button" className="profile-chip" onClick={onProfile}>
        <span className="profile-icon"><ActiveIcon size={21} /></span>
        <span>
          <small>โปรไฟล์การเดินทาง</small>
          <strong>{activeProfile.label}</strong>
        </span>
        <span className="profile-tags">ไม่ใช้บันได · ต้องมีทางลาด</span>
        <ChevronRight size={17} />
      </button>

      <div className="section-title">
        <div>
          <span className="eyebrow">ROUTE OPTIONS</span>
          <h2>เลือกเส้นทางที่เหมาะกับคุณ</h2>
        </div>
        <Settings2 size={19} />
      </div>

      <div className="route-options">
        {routeOptions.map((route) => {
          const Icon = route.icon;
          const active = selectedRoute === route.id;
          return (
            <button
              type="button"
              key={route.id}
              className={`route-card ${active ? "active" : ""}`}
              onClick={() => setSelectedRoute(route.id)}
              style={{ "--route-color": route.color } as React.CSSProperties}
            >
              <span className="route-card-radio">{active && <Check size={12} />}</span>
              <span className="route-card-icon"><Icon size={21} /></span>
              <span className="route-card-main">
                <span className="route-name">
                  <strong>{route.thaiName}</strong>
                  <small>{route.name}</small>
                </span>
                <span className="route-meta">
                  <b><Clock3 size={14} /> {route.time}</b>
                  <b><Route size={14} /> {route.distance}</b>
                </span>
                <span className="route-tags">
                  {route.tags.map((tag) => <i key={tag}>{tag}</i>)}
                </span>
              </span>
              <span className="route-score">
                <strong>{route.score}</strong>
                <small>/100</small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="route-insight">
        <Sparkles size={19} />
        <p><strong>Crowd-AI Insight</strong> เราเลี่ยงทางเท้าแตกร้าว 3 จุดจากรายงานล่าสุดให้แล้ว</p>
      </div>

      <button type="button" className="primary-button" onClick={onNavigate}>
        <Navigation2 size={20} />
        เริ่มนำทาง
        <ArrowRight size={19} />
      </button>
      <button type="button" className="secondary-action" onClick={onReport}>
        <Camera size={18} /> พบสิ่งกีดขวาง? แจ้งเรา
      </button>
    </div>
  );
}

function ReportsPanel({
  reports,
  stats,
  onOpen,
  onCreate,
}: {
  reports: Report[];
  stats: { active: number; resolved: number; high: number };
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="panel-scroll reports-panel">
      <div className="panel-heading compact-heading">
        <div>
          <span className="eyebrow">REPORT CENTER</span>
          <h1>เมืองดีขึ้น<br /><em>จากเสียงของเรา</em></h1>
        </div>
      </div>
      <button type="button" className="primary-button report-cta" onClick={onCreate}>
        <Camera size={20} /> รายงานจุดกีดขวางใหม่ <ArrowRight size={18} />
      </button>
      <div className="report-stats">
        <div><strong>{stats.active}</strong><span>กำลังดำเนินการ</span></div>
        <div><strong>{stats.high}</strong><span>จุดเสี่ยงสูง</span></div>
        <div><strong>{stats.resolved}</strong><span>แก้ไขแล้ว</span></div>
      </div>
      <div className="section-title list-title">
        <div><span className="eyebrow">LIVE CASES</span><h2>รายงานล่าสุด</h2></div>
        <button type="button">ทั้งหมด</button>
      </div>
      <div className="report-list">
        {reports.map((report) => (
          <button type="button" className="report-list-item" key={report.id} onClick={() => onOpen(report.id)}>
            <span className={`report-type severity-${report.severity}`}>
              {report.type === "lighting" ? <Lightbulb size={18} /> : <AlertTriangle size={18} />}
            </span>
            <span className="report-list-copy">
              <strong>{report.title}</strong>
              <small>{report.place}</small>
              <span><i style={{ background: statusMeta[report.status].color }} />{statusMeta[report.status].short} · {report.date}</span>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
    </div>
  );
}

function CommunityPanel() {
  return (
    <div className="panel-scroll community-panel">
      <div className="panel-heading compact-heading">
        <div>
          <span className="eyebrow">COMMUNITY PULSE</span>
          <h1>ข้อมูลของทุกคน<br /><em>เปลี่ยนเมืองได้</em></h1>
        </div>
      </div>
      <div className="impact-hero">
        <div className="impact-orbit"><HeartHandshake size={31} /></div>
        <span className="eyebrow">BANGKOK IMPACT</span>
        <strong>15,204</strong>
        <p>รายงานปัญหาด้านการเข้าถึงถูกนำมาวิเคราะห์เพื่อปรับเส้นทาง</p>
        <div className="impact-progress"><span /></div>
        <small>64% ของเคสยังต้องการการติดตามจากเมือง</small>
      </div>
      <div className="section-title list-title">
        <div><span className="eyebrow">DISTRICT RISK</span><h2>พื้นที่ที่ต้องช่วยกันจับตา</h2></div>
        <Layers3 size={18} />
      </div>
      <div className="district-list">
        {districts.map((district, index) => (
          <div key={district.name}>
            <span className={`district-rank rank-${index + 1}`}>{index + 1}</span>
            <span><strong>เขต{district.name}</strong><small>{district.reports} รายงาน</small></span>
            <span className="district-rate">{district.resolved}%<small>แก้ไขแล้ว</small></span>
          </div>
        ))}
      </div>
      <div className="community-card">
        <Star size={20} />
        <div><strong>Accessibility Champion</strong><p>คุณช่วยยืนยันข้อมูลไปแล้ว 12 จุดในเดือนนี้</p></div>
        <ChevronRight size={17} />
      </div>
    </div>
  );
}

function NavigationOverlay({
  destination,
  voiceOn,
  setVoiceOn,
  onEnd,
  onReport,
}: {
  destination: string;
  voiceOn: boolean;
  setVoiceOn: (value: boolean) => void;
  onEnd: () => void;
  onReport: () => void;
}) {
  return (
    <div className="navigation-overlay">
      <div className="nav-instruction">
        <span className="turn-icon"><ArrowRight size={35} /></span>
        <div>
          <span>อีก 120 เมตร</span>
          <strong>เลี้ยวขวาเข้าสู่ซอยจุฬา 12</strong>
          <small>จากนั้นตรงไป 450 เมตร</small>
        </div>
        <button type="button" onClick={() => setVoiceOn(!voiceOn)} aria-label={voiceOn ? "ปิดเสียง" : "เปิดเสียง"}>
          {voiceOn ? <Volume2 size={23} /> : <VolumeX size={23} />}
        </button>
      </div>
      <div className="nav-progress">
        <span><i style={{ width: "38%" }} /></span>
        <div><strong>12 นาที</strong><small>3.1 กม. · ถึง 10:58</small></div>
        <div><span>ปลายทาง</span><strong>{destination}</strong></div>
      </div>
      <div className="nav-alert">
        <AlertTriangle size={22} />
        <div><strong>ทางเท้าถูกปิดด้านหน้า</strong><span>กำลังเปลี่ยนเป็นเส้นทางที่เข้าถึงได้</span></div>
        <RefreshCwIcon />
      </div>
      <div className="nav-actions">
        <button type="button" onClick={onReport}><Camera size={18} /> รายงาน</button>
        <button type="button" className="end-navigation" onClick={onEnd}>สิ้นสุด</button>
      </div>
    </div>
  );
}

function RefreshCwIcon() {
  return <span className="refresh-icon"><Zap size={18} /></span>;
}

function ProfileModal({
  mobility,
  setMobility,
  preferences,
  setPreferences,
  onSave,
  onClose,
}: {
  mobility: MobilityType;
  setMobility: (value: MobilityType) => void;
  preferences: {
    avoidStairs: boolean;
    requireRamps: boolean;
    smoothSurface: boolean;
    betterLighting: boolean;
  };
  setPreferences: React.Dispatch<React.SetStateAction<typeof preferences>>;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title="โปรไฟล์การเดินทาง" eyebrow="PERSONALISED ROUTING" onClose={onClose} wide>
      <div className="modal-body profile-modal">
        <div className="profile-intro">
          <span className="profile-intro-icon"><Accessibility size={29} /></span>
          <div><strong>เส้นทางที่ดี ไม่ได้เหมือนกันสำหรับทุกคน</strong><p>ข้อมูลนี้ใช้ปรับคะแนนความชัน พื้นผิว ทางลาด และสิ่งกีดขวางให้ตรงกับคุณ</p></div>
        </div>
        <span className="field-title">เลือกอุปกรณ์ช่วยในการเดินทาง</span>
        <div className="mobility-grid">
          {mobilityProfiles.map((profile) => {
            const Icon = profile.icon;
            return (
              <button
                type="button"
                key={profile.id}
                className={mobility === profile.id ? "active" : ""}
                onClick={() => setMobility(profile.id)}
              >
                <span><Icon size={26} /></span>
                <strong>{profile.label}</strong>
                <small>{profile.hint}</small>
                {mobility === profile.id && <i><Check size={13} /></i>}
              </button>
            );
          })}
        </div>
        <span className="field-title">ความต้องการของเส้นทาง</span>
        <div className="preference-list">
          <Toggle checked={preferences.avoidStairs} onChange={() => setPreferences((p) => ({ ...p, avoidStairs: !p.avoidStairs }))} label="หลีกเลี่ยงบันไดทั้งหมด" icon={Footprints} />
          <Toggle checked={preferences.requireRamps} onChange={() => setPreferences((p) => ({ ...p, requireRamps: !p.requireRamps }))} label="ต้องมีทางลาดหรือลิฟต์" icon={Accessibility} />
          <Toggle checked={preferences.smoothSurface} onChange={() => setPreferences((p) => ({ ...p, smoothSurface: !p.smoothSurface }))} label="ให้ความสำคัญกับพื้นเรียบ" icon={Sparkles} />
          <Toggle checked={preferences.betterLighting} onChange={() => setPreferences((p) => ({ ...p, betterLighting: !p.betterLighting }))} label="เลือกเส้นทางที่มีแสงสว่าง" icon={Lightbulb} />
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="ghost-button" onClick={onClose}>ยกเลิก</button>
        <button type="button" className="primary-button" onClick={onSave}>บันทึกโปรไฟล์ <ArrowRight size={18} /></button>
      </div>
    </Modal>
  );
}

function ReportModal({
  onClose,
  onSubmit,
  destination,
}: {
  onClose: () => void;
  onSubmit: (report: Report) => void;
  destination: string;
}) {
  const [type, setType] = useState("broken");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [description, setDescription] = useState("");
  const [preview, setPreview] = useState("");
  const [location, setLocation] = useState(`ใกล้ ${destination}`);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  function locate() {
    setLocation("กำลังค้นหาตำแหน่ง GPS…");
    navigator.geolocation?.getCurrentPosition(
      (position) => setLocation(`${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`),
      () => setLocation(`ใกล้ ${destination} · ตำแหน่งโดยประมาณ`),
      { enableHighAccuracy: true, timeout: 7000 },
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    const selected = issueTypes.find((issue) => issue.id === type)!;
    const report: Report = {
      id: `AW-BKK-${new Date().getFullYear().toString().slice(-2)}${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(Date.now()).slice(-4)}`,
      title: selected.label,
      type,
      severity,
      x: 47 + Math.round(Math.random() * 20),
      y: 35 + Math.round(Math.random() * 26),
      lat: 13.742 + Math.random() * 0.008,
      lng: 100.531 + Math.random() * 0.012,
      place: location,
      date: "เมื่อสักครู่",
      status: "received",
      district: "เขตปทุมวัน",
      votes: 1,
      description: description || "รายงานจากผู้ใช้ AccessWay รอรายละเอียดเพิ่มเติม",
    };
    window.setTimeout(() => onSubmit(report), 650);
  }

  return (
    <Modal title="รายงานจุดกีดขวาง" eyebrow="CROWD + AI REPORT" onClose={onClose} wide>
      <form className="modal-body report-form" onSubmit={submit}>
        <label className={`photo-drop ${preview ? "has-photo" : ""}`}>
          {preview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="ภาพปัญหาที่เลือก" />
              <span><Camera size={18} /> เปลี่ยนรูป</span>
            </>
          ) : (
            <>
              <span className="camera-orbit"><Camera size={28} /></span>
              <strong>ถ่ายรูปหรืออัปโหลดภาพ</strong>
              <small>AI จะช่วยจำแนกประเภทและระดับความรุนแรง</small>
            </>
          )}
          <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} />
        </label>

        <span className="field-title">ปัญหาที่พบ</span>
        <div className="issue-grid">
          {issueTypes.map((issue) => {
            const Icon = issue.icon;
            return (
              <button type="button" key={issue.id} className={type === issue.id ? "active" : ""} onClick={() => setType(issue.id)}>
                <Icon size={20} /><span>{issue.label}</span>{type === issue.id && <Check size={14} />}
              </button>
            );
          })}
        </div>

        <div className="report-row">
          <div>
            <span className="field-title">ระดับความรุนแรง</span>
            <div className="severity-select">
              {(["low", "medium", "high"] as const).map((level) => (
                <button type="button" key={level} className={severity === level ? `active ${level}` : ""} onClick={() => setSeverity(level)}>
                  {level === "low" ? "ต่ำ" : level === "medium" ? "ปานกลาง" : "สูง"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="field-title">ตำแหน่ง</span>
            <button type="button" className="location-field" onClick={locate}><MapPin size={17} /><span>{location}</span><LocateFixed size={16} /></button>
          </div>
        </div>

        <label className="description-field">
          <span className="field-title">รายละเอียดเพิ่มเติม <small>(ไม่บังคับ)</small></span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="เช่น พื้นต่างระดับ มีรอยแตกกว้าง รถเข็นผ่านไม่ได้…"
            maxLength={240}
          />
          <small>{description.length}/240</small>
        </label>

        <div className="ai-notice">
          <Sparkles size={19} />
          <p><strong>AI + GIS Verification</strong> ระบบจะตรวจภาพ ตำแหน่ง และจับคู่กับช่วงทางเท้าก่อนอัปเดตคะแนนเส้นทาง</p>
        </div>

        <div className="modal-footer form-footer">
          <button type="button" className="ghost-button" onClick={onClose}>ยกเลิก</button>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? <><span className="button-spinner" /> กำลังส่งรายงาน</> : <><Send size={18} /> ส่งรายงาน</>}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CaseModal({
  report,
  onClose,
  onShare,
}: {
  report: Report;
  onClose: () => void;
  onShare: () => void;
}) {
  const order: CaseStatus[] = ["received", "verified", "assigned", "progress", "resolved"];
  const currentIndex = order.indexOf(report.status);
  return (
    <Modal title="สถานะรายงาน" eyebrow={report.id} onClose={onClose}>
      <div className="modal-body case-modal">
        <div className="case-summary">
          <span className={`report-type severity-${report.severity}`}><AlertTriangle size={20} /></span>
          <div><strong>{report.title}</strong><span><MapPin size={14} /> {report.place}</span><p>{report.description}</p></div>
          <span className="severity-label">{report.severity === "high" ? "เสี่ยงสูง" : report.severity === "medium" ? "ปานกลาง" : "เสี่ยงต่ำ"}</span>
        </div>
        <div className="case-ai">
          <BadgeCheck size={20} />
          <div><strong>ความมั่นใจจาก AI 94%</strong><span>ตรวจสอบกับภาพ ตำแหน่ง และรายงานใกล้เคียงแล้ว</span></div>
        </div>
        <div className="timeline">
          {order.map((status, index) => {
            const complete = index <= currentIndex;
            return (
              <div key={status} className={complete ? "complete" : ""}>
                <span className="timeline-dot">{complete ? <Check size={13} /> : index + 1}</span>
                <div>
                  <strong>{statusMeta[status].label}</strong>
                  <small>
                    {status === "received" && "ระบบได้รับภาพและตำแหน่ง GPS"}
                    {status === "verified" && "AI/GIS ตรวจสอบประเภทและความรุนแรง"}
                    {status === "assigned" && `ส่งต่อ ${report.district}`}
                    {status === "progress" && "ทีมช่างรับงานและกำลังแก้ไข"}
                    {status === "resolved" && "อัปเดตแผนที่และลดค่าความเสี่ยงแล้ว"}
                  </small>
                </div>
                {complete && <time>{index === 0 ? report.date : index === currentIndex ? "ล่าสุด" : "ยืนยันแล้ว"}</time>}
              </div>
            );
          })}
        </div>
        <div className="municipal-response">
          <Building2 size={23} />
          <div><span className="eyebrow">MUNICIPAL RESPONSE</span><strong>{report.status === "resolved" ? "แก้ไขและตรวจรับเรียบร้อย" : "เขตปทุมวันรับเรื่องแล้ว"}</strong><p>{report.status === "resolved" ? "พื้นผิวได้รับการปรับระดับและเปิดใช้งานตามปกติ" : "กำหนดตรวจพื้นที่ภายใน 24 ชั่วโมง และจะแจ้งความคืบหน้าที่นี่"}</p></div>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="ghost-button" onClick={onShare}><MessageCircleMore size={17} /> แชร์รายงาน</button>
        <button type="button" className="primary-button" onClick={onClose}>เสร็จสิ้น <Check size={18} /></button>
      </div>
    </Modal>
  );
}

function MapsKeyModal({ onClose, onSave }: { onClose: () => void; onSave: () => void }) {
  const [key, setKey] = useState("");
  const [hasSavedKey, setHasSavedKey] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("accessway_google_maps_key") ?? "";
    setHasSavedKey(Boolean(saved));
  }, []);

  function save() {
    if (key.trim()) localStorage.setItem("accessway_google_maps_key", key.trim());
    onSave();
  }

  function remove() {
    localStorage.removeItem("accessway_google_maps_key");
    setHasSavedKey(false);
    setKey("");
    onSave();
  }

  return (
    <Modal title="เชื่อม Google Maps" eyebrow="NATIVE MAP MODE" onClose={onClose}>
      <div className="modal-body key-modal">
        <div className="key-hero"><Map size={31} /><div><strong>เปิดความสามารถเต็มรูปแบบ</strong><p>Directions, Places, markers และการคำนวณเส้นทางแบบ native</p></div></div>
        <label>
          <span className="field-title">Google Maps Browser API key</span>
          <div className="key-field"><KeyRound size={18} /><input type="password" value={key} onChange={(event) => setKey(event.target.value)} placeholder={hasSavedKey ? "มี key บันทึกในเบราว์เซอร์แล้ว" : "AIza…"} /></div>
        </label>
        <div className="key-help">
          <ShieldCheck size={18} />
          <p>Key นี้ถูกเก็บเฉพาะในเบราว์เซอร์เครื่องนี้ ควรจำกัด key ตามโดเมนและเปิด Maps JavaScript API, Directions API และ Places API</p>
        </div>
        <div className="embed-note">
          <BadgeCheck size={18} />
          <p><strong>ไม่ใส่ key ก็ใช้ได้</strong> ระบบจะใช้ Google Maps Embed สำหรับดูแผนที่และเปิดเส้นทางภายนอกให้ทันที</p>
        </div>
      </div>
      <div className="modal-footer">
        {hasSavedKey ? <button type="button" className="danger-link" onClick={remove}>ลบ key เดิม</button> : <span />}
        <button type="button" className="primary-button" onClick={save} disabled={!key.trim() && !hasSavedKey}>เชื่อมต่อ <ArrowRight size={18} /></button>
      </div>
    </Modal>
  );
}
