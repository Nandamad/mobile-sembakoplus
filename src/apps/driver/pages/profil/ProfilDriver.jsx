import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellRing,
  ChevronRight,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Volume2,
} from "lucide-react";
import {
  clearDriverAuthToken,
  driverApi,
  hasDriverAuthToken,
  saveDriverAuthToken,
} from "../../../../shared/services/api";
import { isCourierAccount } from "../../../../shared/services/authRoles";

const rupiah = (amount) => `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
const terminalStatuses = ["completed", "failed", "rejected", "cancelled"];

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getContactsCount(supportContact) {
  if (Array.isArray(supportContact)) return supportContact.length;
  if (Array.isArray(supportContact?.courier_contacts)) {
    return supportContact.courier_contacts.length;
  }
  return supportContact?.courier_whatsapp_number ? 1 : 0;
}

async function loadCourierSummary() {
  const [tasksResponse, historyResponse] = await Promise.all([
    driverApi.get("/courier/tasks"),
    driverApi.get("/courier/history"),
  ]);
  const today = getLocalDateKey();
  const todayTasks = (tasksResponse.data?.data ?? []).filter(
    (task) => task.delivery_date === today,
  );
  const todayHistory = (historyResponse.data?.data ?? []).filter(
    (task) => task.delivery_date === today,
  );

  return {
    active: todayTasks.filter((task) => !terminalStatuses.includes(task.assignment_status)).length,
    completed: todayHistory.filter((task) => task.assignment_status === "completed").length,
    codDue: todayTasks.reduce((total, task) => total + Number(task.cod_amount_due || 0), 0),
  };
}

export default function ProfilDriver() {
  const navigate = useNavigate();
  const [hasStoredToken] = useState(hasDriverAuthToken);
  const [user, setUser] = useState(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(hasStoredToken);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(hasStoredToken);
  const [error, setError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [preferences, setPreferences] = useState(null);
  const [supportContact, setSupportContact] = useState(null);
  const [settingsLoading, setSettingsLoading] = useState(hasStoredToken);
  const [settingsError, setSettingsError] = useState("");
  const isCourier = isCourierAccount(user);

  useEffect(() => {
    if (!hasStoredToken) return undefined;
    let active = true;
    driverApi.get("/profile")
      .then(({ data }) => {
        if (!active) return;
        const account = data?.data ?? null;
        if (!isCourierAccount(account)) {
          clearDriverAuthToken();
          setUser(null);
          setError("Sesi ini bukan akun kurir. Silakan masuk dengan akun kurir.");
          return;
        }
        setUser(account);
      })
      .catch((err) => {
        if (active) {
          setUser(null);
          setError(err.response?.data?.error?.message || "Profil kurir gagal dimuat.");
        }
      })
      .finally(() => active && setLoading(false));

    loadCourierSummary()
      .then((data) => active && setSummary(data))
      .catch((err) => {
        if (active) {
          setSummaryError(err.response?.data?.error?.message || "Ringkasan pengantaran gagal dimuat.");
        }
      })
      .finally(() => active && setSummaryLoading(false));

    return () => { active = false; };
  }, [hasStoredToken]);

  useEffect(() => {
    if (!user?.id) return undefined;

    let active = true;

    const requests = [
      driverApi.get("/courier/contacts")
        .then(({ data }) => active && setSupportContact(data?.data ?? []))
        .catch((err) => {
          if (active) {
            setSettingsError(
              err.response?.data?.error?.message || "Kontak kasir/admin gagal dimuat.",
            );
          }
        }),
    ];

    if (isCourier) {
      requests.push(
        driverApi.get("/courier/preferences")
          .then(({ data }) => active && setPreferences(data?.data ?? null))
          .catch((err) => {
            if (active) {
              setSettingsError(
                err.response?.data?.error?.message || "Pengaturan kurir gagal dimuat.",
              );
            }
          }),
      );
    }

    Promise.all(requests).finally(() => active && setSettingsLoading(false));
    return () => { active = false; };
  }, [user?.id, isCourier]);

  async function handleLogin(event) {
    event.preventDefault();
    try {
      setError("");
      setSettingsLoading(true);
      setSettingsError("");
      const { data } = await driverApi.post("/auth/login", { identifier, password });
      const nextUser = data?.data?.user ?? null;
      if (!isCourierAccount(nextUser)) {
        setError("Akun ini tidak memiliki akses kurir. Masuk dengan akun kurir terdaftar.");
        setSettingsLoading(false);
        return;
      }
      saveDriverAuthToken(data?.data?.token);
      setUser(nextUser);
      setPassword("");
      setSummaryLoading(true);
      try {
        setSummary(await loadCourierSummary());
        setSummaryError("");
      } catch (summaryLoadError) {
        setSummaryError(
          summaryLoadError.response?.data?.error?.message ||
            "Ringkasan pengantaran gagal dimuat.",
        );
      } finally {
        setSummaryLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.response?.data?.message || "Login kurir gagal.");
    }
  }

  async function handleLogout() {
    try {
      await driverApi.post("/auth/logout");
    } catch {
      // Token tetap dibersihkan agar sesi lokal dapat ditutup.
    } finally {
      clearDriverAuthToken();
      setUser(null);
      setSummary(null);
      setPreferences(null);
      setSupportContact(null);
      setSettingsLoading(false);
      navigate("/profil", { replace: true });
    }
  }

  if (loading) {
    return <p className="driver-home__loading">Memuat profil kurir...</p>;
  }

  if (!user) {
    return (
      <section className="driver-profile driver-profile--login">
        <header className="driver-profile__header">
          <h1>Profil Kurir</h1>
          <p>Masuk untuk melihat akun pengantaran</p>
        </header>
        <form className="driver-profile__login-card" onSubmit={handleLogin}>
          <h2>Masuk Akun Kurir</h2>
          <input
            type="text"
            placeholder="Email atau No. HP Kurir"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error && <p className="driver-alert" role="alert">{error}</p>}
          <button type="submit">Masuk Driver</button>
        </form>
      </section>
    );
  }

  const name = user.name || "Kurir";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <section className="driver-profile">
      <header className="driver-profile__header">
        <h1>Profil Kurir</h1>
        <p>Informasi akun dan aktivitas pengantaran</p>
      </header>

      <article className="driver-profile__account">
        <div className="driver-profile__identity">
          <span className="driver-profile__avatar" aria-hidden="true">{initials || "K"}</span>
          <span className="driver-profile__identity-copy">
            <strong>{name}</strong>
            <small>
              {isCourier ? "Kurir SembakoPlus" : (user.roles ?? []).join(", ")}
              {user.id ? ` · ID Akun #${user.id}` : ""}
            </small>
          </span>
          <span className={`driver-profile__status${user.is_active ? "" : " is-inactive"}`}>
            <span aria-hidden="true" />
            {user.is_active ? "Aktif" : "Nonaktif"}
          </span>
        </div>

        <div className="driver-profile__details">
          <div>
            <span><Phone size={11} /> No. WhatsApp</span>
            <strong>{user.phone || "Belum tersedia"}</strong>
          </div>
          <div>
            <span><Mail size={11} /> Email akun</span>
            <strong>{user.email || "Belum tersedia"}</strong>
          </div>
        </div>
      </article>

      <article className="driver-profile__summary">
        <h2>Ringkasan Pengantaran Hari Ini</h2>
        {summaryError && <p className="driver-alert" role="alert">{summaryError}</p>}
        <div className="driver-profile__stats">
          <div>
            <small>Aktif</small>
            <strong>{summaryLoading ? "—" : summary?.active ?? "—"}</strong>
            <span>Pesanan</span>
          </div>
          <div>
            <small>Selesai</small>
            <strong>{summaryLoading ? "—" : summary?.completed ?? "—"}</strong>
            <span>Pesanan</span>
          </div>
          <div>
            <small>Tagihan COD</small>
            <strong className="driver-profile__cash">
              {summaryLoading ? "—" : summary ? rupiah(summary.codDue) : "—"}
            </strong>
            <span>Perlu ditagih</span>
          </div>
        </div>
      </article>

      {isCourier && (
        <article className="driver-profile__settings">
          <h2>Pengaturan Kurir</h2>
          <button
            type="button"
            className="driver-profile__setting-row driver-profile__setting-button"
            onClick={() => navigate("/status-terima-orderan")}
          >
            <span className="driver-profile__setting-label">
              <BellRing size={13} aria-hidden="true" />
              <strong>Status Terima Order</strong>
            </span>
            <span className="driver-profile__setting-value">
              {settingsLoading
                ? "Memuat..."
                : preferences?.availability_status === "break"
                  ? "Istirahat"
                  : preferences?.availability_status === "offline"
                    ? "Offline"
                    : preferences?.accepting_orders
                      ? "Online"
                      : "Tidak tersedia"}
              <ChevronRight size={13} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className="driver-profile__setting-row driver-profile__setting-button"
            onClick={() => navigate("/suara-notifikasi")}
            disabled={settingsLoading || !preferences}
          >
            <span className="driver-profile__setting-label">
              <Volume2 size={13} aria-hidden="true" />
              <strong>Suara Notifikasi Masuk</strong>
            </span>
            <span className="driver-profile__setting-value">
              {settingsLoading
                ? "Memuat..."
                : `${preferences?.notification_volume_percent ?? 100}%`}
              <ChevronRight size={13} aria-hidden="true" />
            </span>
          </button>

          {settingsError && <p className="driver-alert" role="alert">{settingsError}</p>}

          <button
            type="button"
            className="driver-profile__setting-row driver-profile__setting-button"
            onClick={() => navigate("/hubungi-kasir")}
            disabled={settingsLoading || !supportContact}
          >
            <span className="driver-profile__setting-label">
              <MessageCircle size={13} aria-hidden="true" />
              <strong>Hubungi Kasir / Admin Toko</strong>
            </span>
            <span className="driver-profile__setting-value">
              {settingsLoading
                ? "Memuat..."
                : `${getContactsCount(supportContact)} kontak`}
              <ChevronRight size={13} aria-hidden="true" />
            </span>
          </button>
        </article>
      )}

      <button className="driver-profile__logout" type="button" onClick={handleLogout}>
        <LogOut size={13} />
        Keluar Akun
      </button>
      {!user.is_active && (
        <p className="driver-profile__inactive-note" role="status">
          Akun sedang nonaktif. Hubungi admin toko untuk bantuan.
        </p>
      )}
      {error && <p className="driver-alert" role="alert">{error}</p>}
    </section>
  );
}
