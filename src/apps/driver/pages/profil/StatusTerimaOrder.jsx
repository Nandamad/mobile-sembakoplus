import { useEffect, useState } from "react";
import { ArrowLeft, Check, Circle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { driverApi } from "../../../../shared/services/api";

const modes = [
  {
    value: "active",
    title: "Online Aktif (Terima Semua)",
    description: "Pesanan sembako dari kasir toko langsung masuk ke HP Anda.",
  },
  {
    value: "break",
    title: "Istirahat Sebentar (Jeda 30 Menit)",
    description: "Orderan baru ditunda sementara saat ini. Status akan kembali aktif setelah 30 menit.",
  },
  {
    value: "offline",
    title: "Offline / Selesai Shift",
    description: "Tidak menerima tugas antar sampai Anda mengaktifkan status kembali.",
  },
];

export default function StatusTerimaOrder() {
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);
  const [selectedMode, setSelectedMode] = useState("active");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    driverApi.get("/courier/preferences")
      .then(({ data }) => {
        if (!active) return;
        const preferences = data?.data ?? {};
        const nextStatus = preferences.availability_status
          || (preferences.accepting_orders ? "active" : "offline");
        setStatus(nextStatus);
        setSelectedMode(nextStatus);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error?.message || "Status terima order gagal dimuat.");
        }
      })
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, []);

  async function saveStatus() {
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const { data } = await driverApi.patch("/courier/preferences", {
        availability_status: selectedMode,
      });
      setStatus(data?.data?.availability_status ?? selectedMode);
      setNotice("Status kurir berhasil disimpan.");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Status kurir gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  const active = status === "active";
  const currentLabel = status === "break"
    ? "Istirahat 30 Menit"
    : status === "offline"
      ? "Offline"
      : "Online · Siap menerima tugas baru";

  return (
    <section className="driver-availability">
      <header className="driver-availability__header">
        <button
          type="button"
          className="driver-availability__back"
          aria-label="Kembali ke profil"
          onClick={() => navigate("/profil")}
        >
          <ArrowLeft size={17} />
        </button>
        <span>
          <strong>Status Terima Orderan</strong>
          <small>Atur kesiapan Anda menerima antaran</small>
        </span>
      </header>

      <div className="driver-availability__content">
        {error && <p className="driver-alert" role="alert">{error}</p>}
        {notice && <p className="driver-notice" role="status">{notice}</p>}

        <article className="driver-availability__current">
          <span>
            <strong>Status Kurir Saat Ini</strong>
            <small className={active ? "is-online" : ""}>{loading ? "Memuat status..." : currentLabel}</small>
          </span>
          <span
            className={`driver-availability__switch${active ? " is-on" : ""}`}
            aria-label={active ? "Online" : "Tidak online"}
          >
            <span />
          </span>
        </article>

        <h1>Pilih Mode Operasional:</h1>
        <fieldset className="driver-availability__modes" disabled={loading || saving}>
          <legend className="driver-sr-only">Mode operasional kurir</legend>
          {modes.map((mode) => {
            const selected = selectedMode === mode.value;
            return (
              <label
                className={`driver-availability__mode${selected ? " is-selected" : ""}`}
                key={mode.value}
              >
                <input
                  type="radio"
                  name="availability_status"
                  value={mode.value}
                  checked={selected}
                  onChange={() => setSelectedMode(mode.value)}
                />
                <span className="driver-availability__radio" aria-hidden="true">
                  {selected ? <Check size={10} /> : <Circle size={10} />}
                </span>
                <span className="driver-availability__mode-copy">
                  <strong>{mode.title}</strong>
                  <small>{mode.description}</small>
                </span>
              </label>
            );
          })}
        </fieldset>

        <aside className="driver-availability__hint">
          <Check size={11} aria-hidden="true" />
          <span>Status berlaku untuk penugasan baru. Order yang sudah ditugaskan tetap dapat diselesaikan.</span>
        </aside>
      </div>

      <footer className="driver-availability__footer">
        <button
          type="button"
          onClick={saveStatus}
          disabled={loading || saving || selectedMode === status}
        >
          {saving ? "Menyimpan..." : "Simpan Status Kurir"}
        </button>
      </footer>
    </section>
  );
}
