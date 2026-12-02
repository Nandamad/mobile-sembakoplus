import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  ClipboardList,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { driverApi, hasDriverAuthToken } from "../../../../shared/services/api";

const rupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;

function getScheduleLabel(startTime) {
  if (!startTime) return "Jadwal Pengantaran";
  const hour = Number(String(startTime || "").slice(0, 2));
  if (!Number.isFinite(hour)) return "Jadwal Pengantaran";
  if (hour < 11) return "Jadwal Pagi";
  if (hour < 15) return "Jadwal Siang";
  return "Jadwal Sore";
}

function formatTime(time) {
  const match = String(time || "").match(/^(\d{1,2}:\d{2})/);
  return match?.[1] || "—";
}

function formatDistance(distanceMeters) {
  const distance = Number(distanceMeters);
  if (!Number.isFinite(distance) || distance <= 0) return "";
  if (distance < 1000) return `${Math.round(distance)} m`;
  const kilometers = Number((distance / 1000).toFixed(1));
  return `${kilometers} km`;
}

export default function Tugas() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const refreshTasksRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function refreshTasks(showLoading) {
      if (showLoading && active) setLoading(true);
      try {
        const tasksResponse = await driverApi.get("/courier/tasks");
        if (!active) return;

        const nextTasks = tasksResponse.data?.data ?? [];
        setTasks(nextTasks);
        setError("");
      } catch (err) {
        if (active) {
          setError(err.response?.data?.error?.message || "Daftar tugas kurir gagal dimuat. Pastikan login sebagai kurir.");
        }
      } finally {
        if (showLoading && active) setLoading(false);
      }
    }

    refreshTasksRef.current = () => refreshTasks(true);
    refreshTasks(true);
    const refreshInterval = window.setInterval(() => refreshTasks(false), 30000);

    if (hasDriverAuthToken()) {
      driverApi.get("/profile")
        .then(({ data }) => {
          if (active) setUser(data?.data ?? null);
        })
        .catch((err) => {
          if (active) {
            setProfileError(
              err.response?.data?.error?.message || "Profil kurir gagal dimuat.",
            );
          }
        });
    }

    return () => {
      active = false;
      window.clearInterval(refreshInterval);
      refreshTasksRef.current = null;
    };
  }, []);

  async function loadTasks() {
    await refreshTasksRef.current?.();
  }

  async function openTask(task) {
    const action = task.assignment_status === "assigned"
      ? "accept"
      : task.assignment_status === "accepted"
        ? "pickup"
        : null;

    if (!action) {
      navigate(`/antaran?taskId=${task.id}`, { state: { task } });
      return;
    }

    try {
      setBusyId(task.id);
      setError("");
      const { data } = await driverApi.post(`/courier/tasks/${task.id}/${action}`);
      navigate(`/antaran?taskId=${task.id}`, {
        state: { task: data?.data ?? { ...task, assignment_status: action === "accept" ? "accepted" : "picked_up" } },
      });
    } catch (err) {
      setError(err.response?.data?.error?.message || "Aksi tugas gagal diproses.");
    } finally {
      setBusyId(null);
    }
  }

  const unacceptedCount = tasks.filter((task) => task.assignment_status === "assigned").length;
  const codDue = tasks.reduce((total, task) => total + Number(task.cod_amount_due || 0), 0);
  const driverInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "K";

  return (
    <section className="driver-home">
      <header className="driver-home__profile">
        <span className="driver-home__avatar" aria-hidden="true">
          {user?.name ? driverInitial : <UserRound size={18} />}
        </span>
        <span className="driver-home__identity">
          <strong>{user?.name || "Kurir SembakoPlus"}</strong>
          <small>{user?.phone || "Akun pengantaran"}</small>
        </span>
        <span className="driver-home__connection">
          <span aria-hidden="true" />
          {user ? "Terhubung" : "Driver"}
        </span>
      </header>

      {profileError && <p className="driver-alert" role="alert">{profileError}</p>}

      <div className="driver-home__stats" aria-label="Ringkasan tugas">
        <article className="driver-home__stat">
          <small>TUGAS AKTIF</small>
          <strong>{loading || error ? "—" : tasks.length}</strong>
          <span>Pesanan</span>
        </article>
        <article className="driver-home__stat">
          <small>BELUM DIAMBIL</small>
          <strong>{loading || error ? "—" : unacceptedCount}</strong>
          <span>Tugas</span>
        </article>
        <article className="driver-home__stat">
          <small>TAGIHAN COD</small>
          <strong>{loading || error ? "—" : rupiah(codDue)}</strong>
          <span>Belum dibayar</span>
        </article>
      </div>

      <div className="driver-section__head">
        <h2>Tugas Antar</h2>
        <button type="button" onClick={loadTasks} disabled={loading}>
          <RefreshCw size={12} className={loading ? "driver-spin" : ""} />
          Muat ulang
        </button>
      </div>

      {error && <p className="driver-alert" role="alert">{error}</p>}
      {loading && (
        <p className="driver-home__loading" role="status">
          <RefreshCw size={15} className="driver-spin" />
          Memuat tugas pengantaran...
        </p>
      )}
      {!loading && !error && !tasks.length && (
        <article className="driver-home__empty">
          <span className="driver-home__empty-icon" aria-hidden="true">
            <ClipboardList size={23} />
          </span>
          <h2>Belum Ada Antaran Baru</h2>
          <p>
            Tugas yang dialokasikan untukmu akan muncul di sini. Pastikan aplikasi
            tetap siap digunakan dan periksa kembali secara berkala.
          </p>
          <button type="button" onClick={loadTasks} disabled={loading}>
            <RefreshCw size={13} />
            Periksa tugas
          </button>
          <span className="driver-home__hint">
            <Check size={12} />
            Tugas baru muncul setelah dialokasikan ke akunmu.
          </span>
        </article>
      )}

      {!loading && !error && tasks.map((task) => {
        const items = task.items ?? [];
        const distance = formatDistance(task.route_distance_meters);
        const isAssigned = task.assignment_status === "assigned";
        const isAccepted = task.assignment_status === "accepted";

        return (
          <article className="driver-task-card" key={task.id}>
            <header className="driver-task-card__top">
              <span className="driver-task-card__schedule">
                {getScheduleLabel(task.start_time)} · {formatTime(task.start_time)} - {formatTime(task.end_time)}
              </span>
              <strong>#{task.order_number}</strong>
            </header>

            <div className="driver-task-card__details">
              <div className="driver-task-card__recipient">
                <strong>{task.recipient_name}</strong>
                <span className={task.is_cod && !task.is_paid ? "is-cod" : "is-paid"}>
                  {task.is_cod
                    ? task.is_paid
                      ? "Lunas (COD)"
                      : `COD ${rupiah(task.cod_amount_due)}`
                    : "Lunas (QRIS)"}
                </span>
              </div>

              <p className="driver-task-card__address">{task.address}</p>
              <p className="driver-task-card__items">
                {items.length} Item Sembako{distance ? ` · Jarak ${distance}` : ""}
              </p>
            </div>

            <button
              type="button"
              className="driver-task-card__open"
              disabled={busyId === task.id}
              onClick={() => openTask(task)}
            >
              {busyId === task.id
                ? "Memproses..."
                : isAssigned
                  ? "Terima & Buka Pengantaran"
                  : isAccepted
                    ? "Ambil Barang & Buka Pengantaran"
                    : "Lanjutkan Pengantaran"}
            </button>
          </article>
        );
      })}
    </section>
  );
}
