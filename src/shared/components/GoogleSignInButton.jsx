import { useEffect, useRef } from "react";
import api, { saveAuthToken } from "../services/api";

const GIS_SCRIPT_ID = "google-identity-services";
const GIS_SRC = "https://accounts.google.com/gsi/client";

function loadGisScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.google?.accounts?.id) return Promise.resolve(window.google);

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GIS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Google Sign-In.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = GIS_SCRIPT_ID;
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Gagal memuat Google Identity Services."));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ mode = "signin", onError, onLoadingChange }) {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
  const containerRef = useRef(null);

  useEffect(() => {
    if (!clientId || !containerRef.current) return undefined;
    let active = true;

    loadGisScript()
      .then((google) => {
        if (!active || !google?.accounts?.id || !containerRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (res) => {
            if (!res?.credential) {
              onError?.("Token Google tidak diterima. Silakan coba lagi.");
              return;
            }
            onError?.("");
            onLoadingChange?.(true);
            try {
              const response = await api.post("/auth/google", {
                id_token: res.credential,
              });
              const token = response.data?.data?.token;
              if (!token) {
                throw new Error("Token sesi tidak diterima dari server.");
              }
              saveAuthToken(token);
              window.location.href = "/beranda";
            } catch (err) {
              onError?.(
                err.response?.data?.error?.message ||
                  err.response?.data?.message ||
                  "Login Google gagal diproses."
              );
            } finally {
              onLoadingChange?.(false);
            }
          },
        });
        containerRef.current.innerHTML = "";
        google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          text: mode === "signup" ? "signup_with" : "signin_with",
          width: containerRef.current.offsetWidth || 320,
          locale: "id",
        });
      })
      .catch((err) => {
        if (active) {
          onError?.(err.message || "Google Sign-In tidak tersedia saat ini.");
        }
      });

    return () => {
      active = false;
    };
  }, [clientId, mode, onError, onLoadingChange]);

  if (!clientId) return null;

  return (
    <>
      <div className="login__divider">
        <span>{mode === "signup" ? "atau daftar dengan" : "atau masuk dengan"}</span>
      </div>
      <div
        ref={containerRef}
        style={{ display: "flex", justifyContent: "center", minHeight: 44 }}
      />
    </>
  );
}
