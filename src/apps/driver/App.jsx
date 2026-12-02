import { useEffect, useRef, useState } from "react";
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ClipboardList, UserRound, History } from "lucide-react";
import Tugas from "./pages/tugas/Tugas";
import Antaran from "./pages/antaran/Antaran";
import Riwayat from "./pages/riwayat/Riwayat";
import ProfilDriver from "./pages/profil/ProfilDriver";
import StatusTerimaOrder from "./pages/profil/StatusTerimaOrder";
import SuaraNotifikasi from "./pages/profil/SuaraNotifikasi";
import HubungiKasir from "./pages/profil/HubungiKasir";
import { driverApi, hasDriverAuthToken } from "../../shared/services/api";
import { playCourierTaskAlert } from "./services/taskAlert";
import "./DriverApp.css";

const DRIVER_SECTIONS = [
  { path: "/tugas", title: "Tugas Antar", Icon: ClipboardList },
  { path: "/riwayat", title: "Riwayat Pengantaran", Icon: History },
  { path: "/profil", title: "Profil Kurir", Icon: UserRound },
];

function DriverShell() {
  const { pathname } = useLocation();
  const isDeliveryDetail = pathname.startsWith("/antaran")
    || pathname.startsWith("/status-terima-orderan")
    || pathname.startsWith("/suara-notifikasi")
    || pathname.startsWith("/hubungi-kasir");
  const [notificationError, setNotificationError] = useState("");
  const taskState = useRef({ initialized: false, ids: new Set(), inFlight: false });

  useEffect(() => {
    let active = true;

    async function checkIncomingTasks() {
      if (taskState.current.inFlight) return;

      if (!hasDriverAuthToken()) {
        taskState.current = { initialized: false, ids: new Set(), inFlight: false };
        setNotificationError("");
        return;
      }

      taskState.current.inFlight = true;
      try {
        const [tasksResponse, preferencesResponse] = await Promise.all([
          driverApi.get("/courier/tasks"),
          driverApi.get("/courier/preferences"),
        ]);
        if (!active) return;

        const tasks = tasksResponse.data?.data ?? [];
        const newAssignment = taskState.current.initialized && tasks.some(
          (task) => task.assignment_status === "assigned" && !taskState.current.ids.has(String(task.id)),
        );

        taskState.current.initialized = true;
        taskState.current.ids = new Set(tasks.map((task) => String(task.id)));
        if (newAssignment) {
          await playCourierTaskAlert(preferencesResponse.data?.data);
        }

        setNotificationError("");
      } catch (error) {
        if (active) {
          setNotificationError(
            error.response?.data?.error?.message || "Pemeriksaan tugas/notifikasi kurir gagal.",
          );
        }
      } finally {
        taskState.current.inFlight = false;
      }
    }

    checkIncomingTasks();
    const intervalId = window.setInterval(checkIncomingTasks, 30000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <main className={`driver-app${isDeliveryDetail ? " driver-app--delivery" : ""}`}>
      {notificationError && <p className="driver-alert" role="status">{notificationError}</p>}
      <Routes>
        <Route path="/" element={<Navigate to="/tugas" replace />} />
        <Route path="/tugas" element={<Tugas />} />
        <Route path="/antaran" element={<Antaran />} />
        <Route path="/riwayat" element={<Riwayat />} />
        <Route path="/profil" element={<ProfilDriver />} />
        <Route path="/status-terima-orderan" element={<StatusTerimaOrder />} />
        <Route path="/suara-notifikasi" element={<SuaraNotifikasi />} />
        <Route path="/hubungi-kasir" element={<HubungiKasir />} />
        <Route path="*" element={<Navigate to="/tugas" replace />} />
      </Routes>
      {!isDeliveryDetail && (
        <nav className="driver-app__nav" aria-label="Navigasi driver">
          {DRIVER_SECTIONS.map(({ path, title, Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={pathname === path ? "is-active" : ""}
            >
              <Icon size={18} />
              <span>{title}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </main>
  );
}

export default function DriverApp() {
  return (
    <BrowserRouter basename="/driver">
      <DriverShell />
    </BrowserRouter>
  );
}
