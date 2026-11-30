import { useState } from "react";
import api, { saveAuthToken } from "../../services/api";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import "./Login.css";

export default function Login() {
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
      const response = await api.post("/auth/login", {
        identifier: login,
        password,
      });
      saveAuthToken(response.data?.data?.token);
      window.location.href = "/beranda";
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

      <h1 className="login__title">Masuk Akun</h1>
      <p className="login__subtitle">
        Masuk untuk melanjutkan belanja kebutuhan dapur segar dari pasar Cilacap.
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

      <GoogleSignInButton mode="signin" onError={setError} onLoadingChange={setLoading} />

      <p className="login__register">
        Belum punya akun? <a href="/daftar">Daftar Sekarang</a>
      </p>
    </main>
  );
}