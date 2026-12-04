import { useState } from "react";
import { useLocation } from "react-router-dom";
import api, { driverApi, saveAuthToken, saveDriverAuthToken } from "../../services/api";
import { isCourierAccount, isCustomerAccount } from "../../services/authRoles";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import "./Login.css";

function getRedirectTarget(requestedRedirect) {
  if (!requestedRedirect?.startsWith("/") || requestedRedirect.startsWith("//")) {
    return "/beranda";
  }

  try {
    const destination = new URL(requestedRedirect, window.location.origin);
    if (destination.origin !== window.location.origin) return "/beranda";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/beranda";
  }
}

export default function Login() {
  const location = useLocation();
  const requestedRedirect = new URLSearchParams(location.search).get("redirect");
  const redirectTarget = getRedirectTarget(requestedRedirect);
  const redirectPath = new URL(redirectTarget, window.location.origin).pathname;
  const isCourierLogin = redirectPath === "/driver" || redirectPath.startsWith("/driver/");
  const hasRequestedRedirect = Boolean(requestedRedirect);
  const [login, setLogin] = useState(""); // No. HP atau email
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const authApi = isCourierLogin ? driverApi : api;
      const response = await authApi.post("/auth/login", {
        identifier: login,
        password,
      });
      const user = response.data?.data?.user;
      const isCourier = isCourierAccount(user);
      if (isCourierLogin && !isCourier) {
        setError("Akun ini tidak memiliki akses kurir. Masuk dengan email atau No. HP akun kurir.");
        return;
      }
      if (isCourier && !hasRequestedRedirect) {
        saveDriverAuthToken(response.data?.data?.token);
        window.location.href = "/driver";
      } else if (isCourierLogin) {
        saveDriverAuthToken(response.data?.data?.token);
        window.location.href = redirectTarget;
      } else if (!isCustomerAccount(user)) {
        setError("Akun ini tidak memiliki akses pelanggan. Gunakan akun pelanggan untuk masuk.");
      } else {
        saveAuthToken(response.data?.data?.token);
        window.location.href = redirectTarget;
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.response?.data?.message || "No. HP/email atau password salah."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login">
      <header className="login__top">
        <img src="/logo.svg" width="35" alt="SembakoPlus" className="login__logo" />
      </header>

      <h1 className="login__title">{isCourierLogin ? "Masuk Akun Kurir" : "Masuk Akun"}</h1>
      <p className="login__subtitle">
        {isCourierLogin
          ? "Gunakan No. HP atau email yang terdaftar pada akun kurir."
          : "Masuk untuk melanjutkan belanja kebutuhan dapur segar dari pasar Cilacap."}
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <label className="login__label" htmlFor="login">No. HP / Email</label>
        <div className="login__field">
          <User size={18} className="login__icon" />
          <input
            id="login"
            type="text"
            autoComplete="username"
            placeholder="Masukkan No. HP / Email"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
          />
        </div>

        <label className="login__label" htmlFor="password">Password</label>
        <div className="login__field">
          <Lock size={18} className="login__icon" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className="login__eye"
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>

        <a href="/lupa-password" className="login__forgot">Lupa password?</a>

        {error && <p className="login__error" role="alert">{error}</p>}

        <button type="submit" className="login__submit" disabled={loading}>
          {loading ? "Memproses..." : "Masuk Sekarang"}
        </button>
      </form>

      {!isCourierLogin && (
        <GoogleSignInButton mode="signin" onError={setError} onLoadingChange={setLoading} />
      )}

      {!isCourierLogin && (
        <p className="login__register">
          Belum punya akun? <a href="/daftar">Daftar Sekarang</a>
        </p>
      )}
    </main>
  );
}
