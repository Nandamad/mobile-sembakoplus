import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "../services/api";

const DEFAULT_CENTER = [-7.726254, 109.015495];

const PIN_ICON = L.divIcon({
  className: "sembako-map-pin",
  html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 9.65 14 22 14 22s14-12.35 14-22C28 6.27 21.73 0 14 0Z" fill="#3A7D1E"/>
    <circle cx="14" cy="14" r="5.5" fill="#FFFFFF"/>
  </svg>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
});

export default function AddressMapPicker({ latitude, longitude, onChange, onUseGps }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchMessage, setSearchMessage] = useState("");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initial =
      latitude != null && longitude != null
        ? [Number(latitude), Number(longitude)]
        : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: initial,
      zoom: latitude != null && longitude != null ? 16 : 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(initial, {
      draggable: true,
      icon: PIN_ICON,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on("click", (event) => {
      const { lat, lng } = event.latlng;
      marker.setLatLng([lat, lng]);
      onChangeRef.current?.(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Map initializes once; coordinate updates are synced via the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (latitude == null || longitude == null) return;
    const target = [Number(latitude), Number(longitude)];
    markerRef.current.setLatLng(target);
    mapRef.current.setView(target, Math.max(mapRef.current.getZoom(), 16));
  }, [latitude, longitude]);

  async function handleSearch() {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchMessage("Ketik minimal 2 huruf nama jalan, desa, atau kecamatan.");
      return;
    }
    setSearching(true);
    setSearchMessage("");
    try {
      const { data } = await api.get("/geo/search", { params: { q } });
      const rows = data?.data ?? [];
      setSearchResults(rows);
      if (!rows.length) {
        setSearchMessage("Lokasi tidak ditemukan. Geser pin secara manual atau gunakan GPS.");
      }
    } catch {
      setSearchMessage("Pencarian alamat sedang tidak tersedia. Gunakan peta/GPS.");
    } finally {
      setSearching(false);
    }
  }

  const hasCoords = latitude != null && longitude != null;

  return (
    <section
      className="add-address__map"
      style={{ padding: 0, overflow: "hidden", display: "grid", gap: 0 }}
    >
      <div
        style={{
          display: "flex",
          gap: 6,
          padding: "8px 10px",
          background: "#f8fbf5",
          borderBottom: "1px solid #e4ebda",
        }}
      >
        <input
          type="search"
          aria-label="Cari alamat di peta"
          placeholder="Cari jalan, desa, atau kecamatan..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSearch();
            }
          }}
          style={{
            flex: 1,
            padding: "6px 10px",
            borderRadius: 8,
            border: "1px solid #d4decb",
            fontSize: 12,
          }}
        />
        <button
          type="button"
          disabled={searching}
          onClick={handleSearch}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            border: "none",
            background: "#3a7d1e",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {searching ? "Cari..." : "Cari"}
        </button>
      </div>

      {searchMessage && (
        <p style={{ margin: 0, padding: "6px 10px", fontSize: 11, color: "#687660", background: "#fcfdf9" }}>
          {searchMessage}
        </p>
      )}

      {searchResults.length > 0 && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, borderBottom: "1px solid #e4ebda", background: "#ffffff" }}>
          {searchResults.map((item, idx) => (
            <li key={`${item.latitude}-${item.longitude}-${idx}`} style={{ borderTop: idx ? "1px solid #eff3ea" : "none" }}>
              <button
                type="button"
                onClick={() => {
                  onChange?.(Number(item.latitude.toFixed(6)), Number(item.longitude.toFixed(6)), item);
                  setSearchResults([]);
                  setSearchMessage("");
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "8px 10px",
                  border: "none",
                  background: "transparent",
                  fontSize: 11,
                  color: "#2c3c24",
                  cursor: "pointer",
                }}
              >
                {item.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        ref={containerRef}
        aria-label="Peta pilih titik alamat pengiriman"
        style={{ width: "100%", height: 220, zIndex: 1 }}
      />
      <div
        className="add-address__map-info"
        style={{
          position: "static",
          padding: "10px 12px",
          background: "#f8fbf5",
          borderTop: "1px solid #e4ebda",
        }}
      >
        <div>
          <strong>{hasCoords ? "Titik Lokasi Dipilih" : "Pilih Titik di Peta"}</strong>
          <small>
            {hasCoords
              ? `${Number(latitude).toFixed(6)}, ${Number(longitude).toFixed(6)} (geser pin jika belum pas)`
              : "Ketuk peta, geser pin, atau gunakan GPS perangkat"}
          </small>
        </div>
        <button type="button" onClick={onUseGps}>
          Gunakan Lokasi Saya ›
        </button>
      </div>
    </section>
  );
}
