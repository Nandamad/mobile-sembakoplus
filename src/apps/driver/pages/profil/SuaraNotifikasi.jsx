import { useEffect, useState } from "react";
import { ArrowLeft, Check, Circle, Volume2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { driverApi } from "../../../../shared/services/api";
import { playCourierTaskAlert } from "../../services/taskAlert";

const soundOptions = [
  {
    value: "bell",
    title: "Bel Toko / Klakson (Kencang)",
    description: "Suara paling nyaring, cocok saat sedang berkendara di jalan ramai.",
  },
  {
    value: "phone",
    title: "Nada Dering Standar HP",
    description: "Rangkaian nada lembut bernuansa notifikasi ponsel.",
  },
  {
    value: "siren",
    title: "Dering Sirine Singkat",
    description: "Bunyi pendek tiga kali setiap kali kasir mengirim antaran baru.",
  },
];

function getDefaultVolume(preferences) {
  if (preferences?.notification_volume_percent !== undefined) {
    return Number(preferences.notification_volume_percent);
  }
  return {
    silent: 0,
    low: 30,
    medium: 60,
    high: 100,
  }[preferences?.notification_volume] ?? 100;
}

function volumeLabel(volume) {
  if (volume === 0) return "Senyap";
  if (volume >= 70) return "Kencang";
  if (volume >= 40) return "Sedang";
  return "Pelan";
}

export default function SuaraNotifikasi() {
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState(null);
  const [volume, setVolume] = useState(100);
  const [vibration, setVibration] = useState(true);
  const [sound, setSound] = useState("bell");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    driverApi.get("/courier/preferences")
      .then(({ data }) => {
        if (!active) return;
        const result = data?.data ?? {};
        const normalized = {
          notification_volume_percent: getDefaultVolume(result),
          notification_vibration: result.notification_vibration ?? true,
          notification_sound: result.notification_sound || "bell",
        };
        setPreferences(normalized);
        setVolume(normalized.notification_volume_percent);
        setVibration(normalized.notification_vibration);
        setSound(normalized.notification_sound);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error?.message || "Pengaturan suara notifikasi gagal dimuat.");
        }
      })
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, []);

  const draft = {
    notification_volume_percent: volume,
    notification_vibration: vibration,
    notification_sound: sound,
  };
  const isDirty = !preferences
    || draft.notification_volume_percent !== preferences.notification_volume_percent
    || draft.notification_vibration !== preferences.notification_vibration
    || draft.notification_sound !== preferences.notification_sound;

  async function testSound() {
    try {
      setTesting(true);
      setError("");
      setNotice("");
      const result = await playCourierTaskAlert(draft);
      if (!result.audioPlayed && !result.vibrationPlayed) {
        setNotice("Volume senyap. Naikkan volume untuk mendengar tes nada.");
      } else if (vibration && !result.vibrationPlayed) {
        setNotice(result.audioPlayed
          ? "Nada tes diputar. Perangkat/browser ini tidak mendukung getar."
          : "Perangkat/browser ini tidak mendukung getar.");
      } else {
        setNotice(result.audioPlayed ? "Tes bunyi notifikasi diputar." : "Tes getar notifikasi diputar.");
      }
    } catch (err) {
      setError(err.message || "Tes bunyi notifikasi gagal diputar.");
    } finally {
      setTesting(false);
    }
  }

  async function saveSettings() {
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const { data } = await driverApi.patch("/courier/preferences", draft);
      const result = data?.data ?? {};
      const saved = {
        notification_volume_percent: getDefaultVolume(result),
        notification_vibration: result.notification_vibration ?? vibration,
        notification_sound: result.notification_sound || sound,
      };
      setPreferences(saved);
      setVolume(saved.notification_volume_percent);
      setVibration(saved.notification_vibration);
      setSound(saved.notification_sound);
      setNotice("Pengaturan suara notifikasi berhasil disimpan.");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Pengaturan suara notifikasi gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="driver-notification-settings">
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
          <strong>Suara Notifikasi Masuk</strong>
          <small>Agar dering orderan terdengar jelas di jalan</small>
        </span>
      </header>

      <div className="driver-notification-settings__content">
        {error && <p className="driver-alert" role="alert">{error}</p>}
        {notice && <p className="driver-notice" role="status">{notice}</p>}

        <article className="driver-notification-settings__card">
          <div className="driver-notification-settings__volume-heading">
            <strong>Volume Dering Order</strong>
            <span>{volumeLabel(volume)} ({volume}%)</span>
          </div>
          <input
            className="driver-notification-settings__slider"
            type="range"
            min="0"
            max="100"
            step="1"
            aria-label="Volume dering order"
            value={volume}
            style={{ "--volume-progress": `${volume}%` }}
            disabled={loading || saving}
            onChange={(event) => setVolume(Number(event.target.value))}
          />

          <div className="driver-notification-settings__vibration">
            <strong>Getar Keras Saat Order Masuk</strong>
            <button
              type="button"
              role="switch"
              aria-checked={vibration}
              aria-label="Getar keras saat order masuk"
              className={`driver-notification-settings__switch${vibration ? " is-on" : ""}`}
              disabled={loading || saving}
              onClick={() => setVibration((current) => !current)}
            >
              <span />
            </button>
          </div>
        </article>

        <h1>Pilih Nada Dering:</h1>
        <fieldset className="driver-notification-settings__sounds" disabled={loading || saving}>
          <legend className="driver-sr-only">Pilih jenis nada notifikasi</legend>
          {soundOptions.map((option) => {
            const selected = sound === option.value;
            return (
              <label
                className={`driver-notification-settings__sound${selected ? " is-selected" : ""}`}
                key={option.value}
              >
                <input
                  type="radio"
                  name="notification_sound"
                  value={option.value}
                  checked={selected}
                  onChange={() => setSound(option.value)}
                />
                <span className="driver-availability__radio" aria-hidden="true">
                  {selected ? <Check size={10} /> : <Circle size={10} />}
                </span>
                <span className="driver-availability__mode-copy">
                  <strong>{option.title}</strong>
                  <small>{option.description}</small>
                </span>
              </label>
            );
          })}
        </fieldset>

        <button
          type="button"
          className="driver-notification-settings__test"
          disabled={loading || testing}
          onClick={testSound}
        >
          <Volume2 size={12} aria-hidden="true" />
          {testing ? "Memutar tes..." : "Tes Bunyi Notifikasi Sekarang"}
        </button>
      </div>

      <footer className="driver-availability__footer">
        <button
          type="button"
          onClick={saveSettings}
          disabled={loading || saving || !isDirty}
        >
          {saving ? "Menyimpan..." : "Simpan Pengaturan Suara"}
        </button>
      </footer>
    </section>
  );
}
