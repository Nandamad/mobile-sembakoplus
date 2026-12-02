import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock3, MapPin, PackageCheck, X } from "lucide-react";
import { driverApi } from "../../../../shared/services/api";

const rupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function getStatusLabel(assignment) {
  const labels = {
    assigned: "Menunggu Diterima",
    accepted: "Tugas Diterima",
    picked_up: "Pesanan Diambil",
    on_delivery: "Sedang Diantar",
    completed: "Selesai",
    failed: "Gagal Diantar",
    rejected: "Ditolak",
    cancelled: "Dibatalkan",
  };
  const time = assignment.assignment_status === "completed"
    ? formatTime(assignment.completed_at)
    : "";
  return time ? `Selesai · ${time} WIB` : labels[assignment.assignment_status] || "Status tugas";
}

function getPaymentSummary(assignment) {
  if (assignment.is_cod && !assignment.is_paid) {
    return { text: `COD ${rupiah(assignment.cod_amount_due)}`, tone: "cod" };
  }
  if (assignment.is_cod) {
    return { text: `Lunas COD ${rupiah(assignment.order_total)}`, tone: "paid" };
  }
  return { text: `Lunas ${rupiah(assignment.order_total)}`, tone: "paid" };
}

export default function Riwayat() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completionTask, setCompletionTask] = useState(null);
  const [proofPhoto, setProofPhoto] = useState(null);
  const [recipientName, setRecipientName] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [amountReceived, setAmountReceived] = useState("");
  const [completionError, setCompletionError] = useState("");
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([driverApi.get("/courier/tasks"), driverApi.get("/courier/history")])
      .then(([tasksResponse, historyResponse]) => {
        if (!active) return;
        const tasks = tasksResponse.data?.data ?? [];
        const history = historyResponse.data?.data ?? [];
        setItems([...tasks, ...history]);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error?.message || "Riwayat antaran gagal dimuat.");
        }
      })
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, []);

  function updateAssignment(updatedAssignment) {
    if (!updatedAssignment) return;
    setItems((currentItems) => currentItems.map((item) => (
      String(item.id) === String(updatedAssignment.id)
        ? { ...item, ...updatedAssignment }
        : item
    )));
    setCompletionTask((currentTask) => (
      currentTask && String(currentTask.id) === String(updatedAssignment.id)
        ? { ...currentTask, ...updatedAssignment }
        : currentTask
    ));
  }

  function openCompletionForm(item) {
    setCompletionTask(item);
    setProofPhoto(null);
    setRecipientName(item.recipient_name || "");
    setCompletionNotes("");
    setAmountReceived(item.cod_amount_due ? String(item.cod_amount_due) : "");
    setCompletionError("");
  }

  async function completeOrder(event) {
    event.preventDefault();
    if (!completionTask) return;

    if (!completionTask.has_delivery_confirmation && !proofPhoto) {
      setCompletionError("Pilih foto bukti pengantaran terlebih dahulu.");
      return;
    }

    const codAmount = Number(completionTask.cod_amount_due ?? completionTask.order_total ?? 0);
    const receivedAmount = Number(amountReceived);
    if (completionTask.is_cod && !completionTask.is_paid && receivedAmount !== codAmount) {
      setCompletionError(`Nominal yang diterima harus sesuai tagihan COD ${rupiah(codAmount)}.`);
      return;
    }

    try {
      setCompleting(true);
      setCompletionError("");

      let currentTask = completionTask;
      if (proofPhoto) {
        const proofData = new FormData();
        proofData.append("photo", proofPhoto);
        if (recipientName.trim()) proofData.append("recipient_name", recipientName.trim());
        if (completionNotes.trim()) proofData.append("notes", completionNotes.trim());
        const { data } = await driverApi.post(`/courier/tasks/${currentTask.id}/proof`, proofData);
        currentTask = data?.data?.delivery ?? { ...currentTask, has_delivery_confirmation: true };
        updateAssignment(currentTask);
      }

      if (currentTask.is_cod && !currentTask.is_paid) {
        const { data } = await driverApi.post(`/courier/tasks/${currentTask.id}/confirm-cod`, {
          amount_received: receivedAmount,
        });
        currentTask = data?.data?.delivery ?? { ...currentTask, is_paid: true };
        updateAssignment(currentTask);
      }

      const { data } = await driverApi.post(`/courier/tasks/${currentTask.id}/complete`);
      updateAssignment(data?.data);
      setCompletionTask(null);
      setProofPhoto(null);
    } catch (requestError) {
      setCompletionError(
        requestError.response?.data?.error?.message
          || requestError.response?.data?.message
          || requestError.message
          || "Pesanan gagal diselesaikan.",
      );
    } finally {
      setCompleting(false);
    }
  }

  const closeCompletionForm = () => {
    if (completing) return;
    setCompletionTask(null);
    setProofPhoto(null);
    setCompletionError("");
  };

  const today = getLocalDateKey();
  const activeToday = items.filter(
    (item) => item.delivery_date === today && !["completed", "failed", "rejected", "cancelled"].includes(item.assignment_status),
  ).length;
  const completedToday = items.filter(
    (item) => item.delivery_date === today && item.assignment_status === "completed",
  ).length;
  const sortedItems = [...items].sort((a, b) => {
    const aFinished = ["completed", "failed", "rejected", "cancelled"].includes(a.assignment_status);
    const bFinished = ["completed", "failed", "rejected", "cancelled"].includes(b.assignment_status);
    if (aFinished !== bFinished) return aFinished ? 1 : -1;
    if (aFinished) {
      return String(b.completed_at || b.delivery_date || "").localeCompare(
        String(a.completed_at || a.delivery_date || ""),
      );
    }
    return `${a.delivery_date || ""} ${a.start_time || ""}`.localeCompare(
      `${b.delivery_date || ""} ${b.start_time || ""}`,
    );
  });

  return (
    <section className="driver-history">
      <header className="driver-history__header">
        <h1>Riwayat Pengantaran</h1>
        <p>Daftar tugas yang sedang berjalan dan sudah diselesaikan</p>
      </header>

      <section className="driver-history__summary" aria-label="Ringkasan hari ini">
        <strong>Ringkasan Hari Ini</strong>
        <div>
          <span className="driver-history__summary-active">
            {loading ? "—" : activeToday} Aktif
          </span>
          <span className="driver-history__summary-completed">
            {loading ? "—" : completedToday} Selesai
          </span>
        </div>
      </section>

      {error && <p className="driver-alert" role="alert">{error}</p>}
      {loading && <p className="driver-home__loading">Memuat riwayat antaran...</p>}
      {!loading && !error && !items.length && (
        <section className="driver-history__empty">
          <PackageCheck size={25} aria-hidden="true" />
          <strong>Belum Ada Riwayat Pengantaran</strong>
          <p>Tugas pengantaranmu akan muncul di sini.</p>
        </section>
      )}

      {!loading && !error && sortedItems.map((item) => {
        const isCompleted = item.assignment_status === "completed";
        const isFinished = ["completed", "failed", "rejected", "cancelled"].includes(item.assignment_status);
        const payment = getPaymentSummary(item);
        const routeDistance = Number(item.route_distance_meters);
        const distanceText = Number.isFinite(routeDistance) && routeDistance > 0
          ? `${(routeDistance / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`
          : "";

        return (
          <article
            className={`driver-history__card${isCompleted ? " driver-history__card--completed" : ""}`}
            key={item.id}
          >
            <header className="driver-history__card-top">
              <span className={`driver-history__status driver-history__status--${item.assignment_status}`}>
                {getStatusLabel(item)}
              </span>
              <strong>#{item.order_number}</strong>
            </header>

            <div className="driver-history__recipient">
              <strong>{item.recipient_name}</strong>
              <span className={`driver-history__payment driver-history__payment--${payment.tone}`}>
                {payment.text}
              </span>
            </div>

            <p className="driver-history__address">
              <MapPin size={11} aria-hidden="true" />
              <span>{item.address}</span>
            </p>

            <p className="driver-history__meta">
              <PackageCheck size={11} aria-hidden="true" />
              {item.items?.length ?? 0} item sembako
              {distanceText && <> · <span>{distanceText}</span></>}
              {item.start_time && (
                <>
                  {" "}· <Clock3 size={10} aria-hidden="true" /> {item.start_time}–{item.end_time} WIB
                </>
              )}
            </p>

            {isFinished ? (
              <button className="driver-history__completed-button" type="button" disabled>
                <CheckCircle2 size={12} aria-hidden="true" />
                {isCompleted ? "Pesanan Sudah Selesai" : getStatusLabel(item)}
              </button>
            ) : item.assignment_status === "on_delivery" ? (
              <button
                className="driver-history__open-button"
                type="button"
                onClick={() => openCompletionForm(item)}
              >
                Pesanan Selesai
              </button>
            ) : (
              <button
                className="driver-history__open-button"
                type="button"
                onClick={() => navigate(`/antaran?taskId=${item.id}`, { state: { task: item } })}
              >
                Lihat Pengantaran
              </button>
            )}
          </article>
        );
      })}

      {completionTask && (
        <div className="driver-history__dialog-backdrop">
          <section
            className="driver-history__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="driver-completion-title"
          >
            <header>
              <div>
                <h2 id="driver-completion-title">Selesaikan Pesanan</h2>
                <p>Order #{completionTask.order_number}</p>
              </div>
              <button
                type="button"
                className="driver-history__dialog-close"
                aria-label="Tutup"
                disabled={completing}
                onClick={closeCompletionForm}
              >
                <X size={15} />
              </button>
            </header>

            <form onSubmit={completeOrder}>
              {!completionTask.has_delivery_confirmation && (
                <label>
                  Foto bukti pengantaran
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    required
                    onChange={(event) => setProofPhoto(event.target.files?.[0] ?? null)}
                  />
                  <small>Wajib, format JPG/PNG/WEBP, maksimal 5 MB.</small>
                </label>
              )}

              <label>
                Nama penerima (opsional)
                <input
                  type="text"
                  maxLength={120}
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                />
              </label>

              <label>
                Catatan (opsional)
                <textarea
                  maxLength={500}
                  value={completionNotes}
                  onChange={(event) => setCompletionNotes(event.target.value)}
                />
              </label>

              {completionTask.is_cod && !completionTask.is_paid && (
                <label>
                  Nominal COD diterima
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={amountReceived}
                    onChange={(event) => setAmountReceived(event.target.value)}
                  />
                  <small>Harus sesuai tagihan {rupiah(completionTask.cod_amount_due)}.</small>
                </label>
              )}

              {completionError && <p className="driver-alert" role="alert">{completionError}</p>}

              <button className="driver-history__submit-button" type="submit" disabled={completing}>
                {completing ? "Memproses..." : "Konfirmasi Pesanan Selesai"}
              </button>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
