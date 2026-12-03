import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  PackageCheck,
  Phone,
  Route,
} from "lucide-react";
import { driverApi } from "../../../../shared/services/api";

const rupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;

function formatPhoneForWhatsApp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

function formatRoute(distanceMeters, durationSeconds) {
  const distance = Number(distanceMeters);
  const duration = Number(durationSeconds);
  if (!Number.isFinite(distance) || distance <= 0) return "Rute belum tersedia";
  const kilometers = distance >= 1000
    ? `${(distance / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`
    : `${Math.round(distance)} m`;
  const minutes = Number.isFinite(duration) && duration > 0
    ? ` (+${Math.max(1, Math.round(duration / 60))} menit)`
    : "";
  return `${kilometers}${minutes}`;
}

export default function Antaran() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get("taskId") || state?.task?.id || null;

  const [task, setTask] = useState(state?.task ?? null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    const request = taskId
      ? driverApi.get(`/courier/tasks/${taskId}`).then(({ data }) => {
          if (active) {
            setTask(data?.data ?? null);
            setError("");
          }
        })
      : driverApi.get("/courier/tasks").then(({ data }) => {
          if (!active) return;
          const activeList = data?.data ?? [];
          const current = activeList.find((item) => ["picked_up", "on_delivery", "accepted"].includes(item.assignment_status)) ?? activeList[0] ?? null;
          setTask(current);
          setError("");
        });

    request
      .catch((err) => {
        if (active) setError(err.response?.data?.error?.message || "Detail antaran gagal dimuat.");
      })
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, [taskId]);

  async function handleTaskAction(action) {
    if (!task) return;
    try {
      setBusy(true);
      setError("");
      setNotice("");
      const { data } = await driverApi.post(`/courier/tasks/${task.id}/${action}`);
      const updatedTask = data?.data ?? task;
      setTask(updatedTask);
      setNotice(
        action === "accept"
          ? "Tugas berhasil diterima."
          : "Pengantaran dimulai. Membuka Google Maps...",
      );

      if (action === "on-delivery" && updatedTask.maps_url) {
        window.location.assign(updatedTask.maps_url);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || "Status pengantaran gagal diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="driver-home__loading">Memuat detail antaran...</p>;
  }

  if (!task) {
    return (
      <section className="driver-delivery__unavailable">
        <h2>Detail antaran tidak tersedia</h2>
        <p>{error || "Pilih tugas dari halaman Tugas Antar."}</p>
        <button type="button" onClick={() => navigate("/tugas")}>Kembali ke Tugas Antar</button>
      </section>
    );
  }

  const items = task.items ?? [];
  const whatsappPhone = formatPhoneForWhatsApp(task.recipient_phone);
  const isCodUnpaid = task.is_cod && !task.is_paid;
  const canStartDelivery = ["accepted", "picked_up"].includes(task.assignment_status);

  return (
    <section className="driver-delivery">
      <header className="driver-delivery__header">
        <button
          type="button"
          className="driver-delivery__back"
          aria-label="Kembali ke daftar tugas"
          onClick={() => navigate("/tugas")}
        >
          <ArrowLeft size={17} />
        </button>
        <span>
          <strong>Detail Pengantaran</strong>
          <small>Order #{task.order_number} · {task.start_time || "—"}–{task.end_time || "—"}</small>
        </span>
      </header>

      <div className="driver-delivery__content">
        <article className="driver-delivery__card">
          <div className="driver-delivery__target">
            <div>
              <small>Tujuan</small>
              <h2>{task.recipient_name}</h2>
            </div>
            {isCodUnpaid && (
              <span className="driver-delivery__cod-badge">COD {rupiah(task.cod_amount_due)}</span>
            )}
          </div>

          <p className="driver-delivery__address">
            <MapPin size={13} aria-hidden="true" />
            <span>{task.address}</span>
          </p>
          {task.address_notes && (
            <p className="driver-delivery__landmark">
              <strong>Patokan:</strong> {task.address_notes}
            </p>
          )}

          <div className="driver-delivery__contacts">
            {whatsappPhone && (
              <a
                href={`https://wa.me/${whatsappPhone}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={12} aria-hidden="true" />
                WhatsApp
              </a>
            )}
            {task.recipient_phone && (
              <a href={`tel:${task.recipient_phone}`}>
                <Phone size={12} aria-hidden="true" />
                Telepon
              </a>
            )}
          </div>
        </article>

        <article className="driver-delivery__card">
          <h2 className="driver-delivery__section-title">
            <PackageCheck size={14} aria-hidden="true" />
            {items.length} Barang Sembako Dibawa
          </h2>
          <div className="driver-delivery__items">
            {items.map((item) => (
              <div className="driver-delivery__item" key={item.id}>
                <Check size={12} aria-hidden="true" />
                <span>
                  {item.quantity}x {item.product_name}
                  {item.variant_name ? ` ${item.variant_name}` : ""}
                </span>
              </div>
            ))}
            {!items.length && <p>Rincian barang tidak tersedia.</p>}
          </div>
        </article>

        <article className="driver-delivery__card driver-delivery__summary">
          <div>
            <span><Route size={11} /> Jarak & estimasi rute</span>
            <strong>{formatRoute(task.route_distance_meters, task.route_duration_seconds)}</strong>
          </div>
          <div>
            <span>Metode pembayaran</span>
            <strong>{task.is_cod ? "Tunai di tempat (COD)" : "QRIS"}</strong>
          </div>
          {task.is_cod && (
            <div className="driver-delivery__summary-total">
              <span>{isCodUnpaid ? "Wajib tagih tunai (COD)" : "Pembayaran COD"}</span>
              <strong>{isCodUnpaid ? rupiah(task.cod_amount_due) : "Lunas"}</strong>
            </div>
          )}
        </article>

        {error && <p className="driver-alert" role="alert">{error}</p>}
        {notice && <p className="driver-notice" role="status">{notice}</p>}
      </div>

      <footer className="driver-delivery__footer">
        {task.assignment_status === "assigned" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleTaskAction("accept")}
          >
            <CheckCircle2 size={14} />
            {busy ? "Memproses..." : "Terima Tugas"}
          </button>
        ) : canStartDelivery ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleTaskAction("on-delivery")}
          >
            <Navigation size={14} />
            {busy ? "Memproses..." : "Antar Pesanan (Mulai Jalan)"}
          </button>
        ) : (
          <a href={task.maps_url} target="_blank" rel="noopener noreferrer">
            <Navigation size={14} />
            Buka Navigasi
          </a>
        )}
      </footer>
    </section>
  );
}
