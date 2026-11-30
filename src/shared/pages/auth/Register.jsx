import { useState } from "react";
import api, { saveAuthToken } from "../../services/api";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import { ChevronLeft, User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import "./Login.css"; // dipakai bersama (class .login, .login__field, dll.)
import "./Register.css";

export default function Register() {
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "" });
  const [agree, setAgree] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!agree) {
      setError("Centang persetujuan Syarat Ketentuan dan Kebijakan Privasi dulu.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/register", {
        name: form.name,
        phone: form.phone ? "+62" + form.phone.replace(/^0+/, "") : null,
        email: form.email || null,
        password: form.password,
        password_confirmation: form.password,
      });
      saveAuthToken(response.data?.data?.token);
      window.location.href = "/beranda";
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.response?.data?.message || "Pendaftaran gagal. Coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login">
      <header className="login__top">
        <button
          type="button"
          className="login__back"
          aria-label="Kembali"
          onClick={() => window.history.back()}
        >
          <ChevronLeft size={20} />
        </button>
        <img src="/logo.svg" width="35" alt="SembakoPlus" className="login__logo" />
      </header>

      <h1 className="login__title">Buat Akun Baru</h1>
      <p className="login__subtitle">
        Daftar dalam 1 menit dan nikmati belanja sembako hemat dari pasar.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <label className="login__label" htmlFor="name">Nama Lengkap</label>
        <div className="login__field">
          <User size={18} className="login__icon" />
          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="Masukkan Nama Lengkap"
            value={form.name}
            onChange={update("name")}
            required
          />
        </div>

        <label className="login__label" htmlFor="phone">Nomor WhatsApp / HP</label>
        <div className="login__field">
          <span className="register__prefix">+62</span>
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="Masukkan No Hp"
            value={form.phone}
            onChange={update("phone")}
            required
          />
        </div>

        <label className="login__label" htmlFor="email">Email</label>
        <div className="login__field">
          <Mail size={18} className="login__icon" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="Masukkan Email"
            value={form.email}
            onChange={update("email")}
            required
          />
        </div>

        <label className="login__label" htmlFor="password">Kata Sandi</label>
        <div className="login__field">
          <Lock size={18} className="login__icon" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Masukkan Password"
            value={form.password}
            onChange={update("password")}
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

        <label className="register__agree">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
          />
          <span>
            Saya menyetujui Syarat Ketentuan dan Kebijakan Privasi SembakoPlus.
          </span>
        </label>

        {error && <p className="login__error" role="alert">{error}</p>}

        <button type="submit" className="login__submit" disabled={loading}>
          {loading ? "Memproses..." : "Daftar Akun Baru"}
        </button>
      </form>

      <GoogleSignInButton mode="signup" onError={setError} onLoadingChange={setLoading} />

      <p className="login__register">
        Sudah punya akun? <a href="/masuk">Masuk di sini</a>
      </p>
    </main>
  );
}