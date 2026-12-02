import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  ChevronRight,
  ClipboardList,
  MapPin,
  Navigation,
  RefreshCw,
  UserRound,
} from "lucide-react";
import api from "../../../../shared/services/api";

const rupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;

function getScheduleLabel(startTime) {
  if (!startTime) return "Jadwal pengantaran";
  const hour = Number(String(startTime || "").slice(0, 2));
  if (!Number.isFinite(hour)) return "Jadwal pengantaran";
  if (hour < 11) return "Jadwal pagi";
  if (hour < 15) return "Jadwal siang";
  return "Jadwal sore";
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
        const tasksResponse = await api.get("/courier/tasks");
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

    if (localStorage.getItem("sembakoplus.auth.token")) {
      api.get("/profile")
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

  async function runAction(id, action) {
    try {
      setBusyId(id);
      setError("");
      await api.post(`/courier/tasks/${id}/${action}`);
      await loadTasks();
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
      {!loading && !error && unacceptedCount > 0 && (
        <aside className="driver-home__incoming" role="status">
          <span className="driver-home__incoming-icon" aria-hidden="true">
            <ClipboardList size={15} />
          </span>
          <span className="driver-home__incoming-copy">
            <strong>Tugas antaran masuk!</strong>
            <small>{unacceptedCount} pesanan tersedia untuk diterima</small>
          </span>
          <span className="driver-home__incoming-count">{unacceptedCount} baru</span>
        </aside>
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
        const totalQuantity = items.reduce(
          (total, item) => total + Number(item.quantity || 0),
          0,
        );
        const isAssigned = task.assignment_status === "assigned";
        const isAccepted = task.assignment_status === "accepted";

        return (
          <article className="driver-task-card" key={task.id}>
            <header className="driver-task-card__top">
              <span className="driver-task-card__schedule">
                {getScheduleLabel(task.start_time)} · {task.start_time || "—"}–{task.end_time || "—"}
              </span>
              <strong>#{task.order_number}</strong>
            </header>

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

            <p className="driver-task-card__address">
              <MapPin size={12} aria-hidden="true" />
              <span>{task.address}</span>
            </p>

            {items.length > 0 && (
              <p className="driver-task-card__items">
                {items.length} item sembako · {totalQuantity} unit
              </p>
            )}

            <div className="driver-task-card__actions">
              {isAssigned && (
                <>
                  <button
                    type="button"
                    disabled={busyId === task.id}
                    onClick={() => runAction(task.id, "accept")}
                  >
                    {busyId === task.id ? "Memproses..." : "Terima Tugas"}
                  </button>
                  <button
                    type="button"
                    className="is-text"
                    disabled={busyId === task.id}
                    onClick={() => runAction(task.id, "reject")}
                  >
                    Tolak
                  </button>
                </>
              )}
              {isAccepted && (
                <button
                  type="button"
                  disabled={busyId === task.id}
                  onClick={() => runAction(task.id, "pickup")}
                >
                  {busyId === task.id ? "Memproses..." : "Ambil Barang"}
                </button>
              )}
              {!isAssigned && !isAccepted && (
                <button
                  type="button"
                  onClick={() => navigate(`/antaran?taskId=${task.id}`, { state: { task } })}
                >
                  Lanjutkan Pengantaran
                </button>
              )}
              <a href={task.maps_url} target="_blank" rel="noopener noreferrer">
                <Navigation size={12} aria-hidden="true" />
                Rute
              </a>
              <button
                type="button"
                className="is-text"
                onClick={() => navigate(`/antaran?taskId=${task.id}`, { state: { task } })}
              >
                Detail <ChevronRight size={12} />
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
