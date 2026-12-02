import { useEffect, useState } from "react";
import { ArrowLeft, MessageCircle, Phone, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { driverApi } from "../../../../shared/services/api";

function getInitials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function HubungiKasir() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    driverApi.get("/courier/contacts")
      .then(({ data }) => {
        if (active) setContacts(Array.isArray(data?.data) ? data.data : []);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error?.message || "Kontak kasir/admin gagal dimuat.");
        }
      })
      .finally(() => active && setLoading(false));

    return () => { active = false; };
  }, []);

  return (
    <section className="driver-contacts">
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
          <strong>Hubungi Kasir / Admin Toko</strong>
          <small>Kontak untuk membantu pengantaran</small>
        </span>
      </header>

      <div className="driver-contacts__content">
        {error && <p className="driver-alert" role="alert">{error}</p>}
        {loading && <p className="driver-home__loading" role="status">Memuat kontak toko...</p>}
        {!loading && !error && contacts.length === 0 && (
          <article className="driver-contacts__empty">
            <UserRound size={20} aria-hidden="true" />
            <strong>Kontak belum tersedia</strong>
            <p>Admin toko belum menambahkan kontak untuk kurir.</p>
          </article>
        )}

        {!loading && !error && contacts.map((contact, index) => (
          <article className="driver-contacts__card" key={`${contact.phone}-${index}`}>
            <div className="driver-contacts__person">
              <span className="driver-contacts__avatar" aria-hidden="true">
                {getInitials(contact.name) || <UserRound size={13} />}
              </span>
              <span>
                <strong>{contact.name}</strong>
                <small>{contact.phone}</small>
              </span>
            </div>
            <div className="driver-contacts__actions">
              {contact.whatsapp_url ? (
                <a
                  className="is-whatsapp"
                  href={contact.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={11} aria-hidden="true" />
                  Chat WhatsApp
                </a>
              ) : (
                <span className="is-unavailable">WhatsApp tidak tersedia</span>
              )}
              {contact.phone_url ? (
                <a href={contact.phone_url}>
                  <Phone size={11} aria-hidden="true" />
                  Telepon
                </a>
              ) : (
                <span className="is-unavailable">Telepon tidak tersedia</span>
              )}
            </div>
          </article>
        ))}

        <article className="driver-contacts__guide">
          <strong>Panduan Cepat di Lapangan:</strong>
          <ul>
            <li>Penerima tidak di rumah? Hubungi via WhatsApp untuk arahan.</li>
            <li>Jumlah COD tidak cocok? Konfirmasi kasir sebelum menyerahkan barang.</li>
            <li>Kendala kendaraan? Telepon kasir agar dapat dibantu.</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
