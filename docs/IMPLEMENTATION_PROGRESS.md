# IMPLEMENTATION PROGRESS — SEMBAKOPLUS CUSTOMER FRONTEND & DRIVER PWA

## Catatan Pengerjaan — 1 Desember 2026

### Checkout, Voucher, Koin
- Checkout memperlihatkan daftar produk dan total dari preview backend. Bila voucher ditolak, UI mempertahankan/ meminta ulang preview tanpa voucher agar subtotal, ongkir, dan total normal tetap terlihat; error voucher tetap ditampilkan.
- Penyebab penolakan `BELANJA35K` terverifikasi: `start_at=2026-12-01T09:54:00Z`, sementara waktu verifikasi sebelumnya `04:22:26 UTC`. Tidak mengubah jadwal promo.
- Preview backend tanpa voucher teruji: subtotal `87500`, diskon produk `7875`, ongkir `8000`, total `87625`.
- Voucher sudah bisa dilihat di `/profil/voucher` (voucher akun, publik, dan riwayat), dan dapat dipakai di checkout.
- Pemakaian koin untuk potongan checkout sudah tersedia di checkout. Halaman profil hanya menampilkan saldo.
- Belum ada halaman customer untuk katalog reward/penukaran koin, rincian saldo, atau riwayat transaksi koin. Endpoint backend rewards/wallet ada; integrasi frontend belum dibuat.

### Alamat
- Bug tombol Kembali pada halaman tambah alamat ditemukan: `navigate(-1)` bisa kembali ke rute tambah alamat sendiri bila history browser tidak memiliki halaman asal yang sesuai.
- `src/apps/user/pages/profil/TambahAlamat.jsx`: tombol kembali untuk mode tambah sekarang menavigasi eksplisit ke `/profil/alamat` dengan `replace: true`.
- Verifikasi browser: dari `/profil/alamat/ubah`, klik kembali menuju `/profil/alamat`.
- Verifikasi frontend setelah perubahan: `npm run lint`, `npm run build`, `git diff --check` **PASS**.

### Kurir & Google Maps — Audit, Belum Dibangun
- Backend order menyimpan snapshot alamat dan koordinat pelanggan; `CourierDeliveryResource` mengembalikan `latitude`, `longitude`, dan `maps_url` memakai Google Maps Search.
- Endpoint tugas/accept kurir tersedia. Backend belum melakukan redirect otomatis ke Maps; redirect perlu dilakukan oleh frontend kurir setelah API accept berhasil.
- URL resource saat ini `maps/search`, belum URL rute `maps/dir`; frontend kurir belum dibuat dan belum ada E2E alur tombol terima → Google Maps.
- Data alamat baru mewajibkan koordinat melalui API, namun validitas koordinat order lama pada resource kurir belum diaudit penuh.

### Simulasi Order COD
- User menyetujui simulasi COD nyata, tetapi simulasi belum dijalankan: browser Chrome awalnya terkunci dan baru kemudian berhasil dibuka, namun tidak tersedia kredensial login customer tersimpan. Vault menawarkan penyimpanan login tetapi pengguna menolak.
- Tidak ada order, stok, jadwal, pembayaran COD, atau settlement yang dibuat/diubah dalam upaya ini.
- Langkah lanjut: login customer melalui browser tanpa mengirim password ke chat; lalu verifikasi order COD pada data uji dan kelengkapan akun kurir/admin sebelum membuat transaksi nyata.

---

### Progress Checks
- Address back browser check **PASS**.
- Customer lint/build/diff-check **PASS**.
- Tidak ada simulasi order COD atau alur kurir E2E yang diklaim selesai.

---


## Update Pengerjaan — 1 Desember 2026: Voucher Gagal Menghapus Preview

- Screenshot menunjukkan produk checkout sudah tampil, tetapi setelah voucher diterapkan semua rincian berubah menjadi `—`.
- Root cause: request `/checkout/preview` dengan voucher gagal (`VOUCHER_INVALID` karena jadwal voucher belum mulai), lalu frontend mengosongkan `preview` dengan `setPreview(null)`. Akibatnya subtotal, ongkir, dan total valid ikut hilang.
- `Checkout.jsx` diperbaiki agar preview terakhir tetap ditampilkan saat voucher invalid. Frontend juga meminta ulang preview tanpa voucher sehingga total normal tetap muncul, sementara pesan error voucher tetap terlihat.
- Voucher `BELANJA35K` diverifikasi: status `active`, tetapi `start_at=2026-12-01T09:54:00Z`; backend menolak sebelum waktu mulai sesuai aturan.
- Preview tanpa voucher diverifikasi: subtotal `87500`, diskon produk `7875`, ongkir `8000`, total `87625`.
- Verifikasi: customer lint/build/diff-check **PASS**; backend PHP lint dan optimize clear **PASS**.

---

## Update Pengerjaan — 30 November 2026: Diagnosis Voucher & Preview Nol


## Update Pengerjaan — 1 Desember 2026: Diagnosis Voucher & Preview Nol

- Screenshot menunjukkan voucher `BELANJA35K` ditolak dan semua rincian bernilai nol. Live authenticated API `/checkout/preview` tanpa voucher menghasilkan subtotal `87500`, diskon produk `7875`, ongkir `8000`, total `87625`; jadi engine kalkulasi berjalan ketika cart, alamat, dan jadwal valid.
- Root cause voucher: row database `BELANJA35K` berstatus `active`, tetapi jadwal `start_at=2026-12-01T09:54:00Z`, sedangkan saat verifikasi `now=2026-12-01T04:22:26Z`. Voucher memang belum mulai berlaku saat screenshot/uji; API benar menolak `VOUCHER_INVALID`. Tidak mengubah jadwal promo bisnis tanpa persetujuan.
- Customer cart API untuk user lokal terverifikasi berisi 2 produk, quantity 3, dengan harga berlaku. Kombinasi cart dan preview HTTP berhasil melalui token customer.
- Checkout UI mengubah field preview yang belum tersedia dari angka Rp 0 menjadi `—`, agar kegagalan preview tidak tampak seperti tagihan nol valid.
- `VoucherController::index` sekarang hanya menyertakan customer voucher yang status dan periodenya sedang berlaku; voucher terjadwal masa depan tidak ditawarkan sebagai dapat dipakai.
- Verifikasi frontend lint/build/diff-check, backend PHP lint dan optimize clear **PASS**.

---


## Update Pengerjaan — 30 November 2026: Keranjang Orphan & Checkout Kosong

- Screenshot terakhir menunjukkan halaman keranjang gagal memuat. Request terautentikasi nyata membuktikan `GET /api/v1/cart` sebelumnya HTTP 500: `CartItemResource` mencoba membaca `name` dari product `null` pada row lama yang variant-nya orphan.
- Data cart customer lokal (user ID 2) berisi 3 baris; salah satu menunjuk ke `product_variant_id=2` yang tidak lagi memiliki relasi product. API cart kini membuang hanya row orphan dalam cart milik user yang meminta endpoint; baris valid tidak disentuh.
- `app/Http/Controllers/Api/V1/CartController.php`: filter dan hapus orphan cart rows sebelum membangun CartResource agar satu baris rusak tidak menggagalkan seluruh respons.
- Live API setelah patch mengembalikan HTTP 200, menampilkan 2 produk valid (Gula Pasir, Minyak Goreng), total quantity 4, subtotal `96250`; orphan row dibersihkan.
- Live API PATCH cart item diuji `quantity 2 -> 3 -> 2`; response mengembalikan nilai benar dan data dikembalikan ke quantity awal.
- `php -l`, `php artisan optimize:clear`, customer `npm run lint`, `npm run build`, `git diff --check`: **PASS**.

---

## Update Pengerjaan — 30 November 2026: Checkout Masih Kosong

- Bukti screenshot menunjukkan `Daftar Pesanan (0 Barang)` dan pesan `Keranjang gagal dimuat.`; ini bukan sekadar masalah tampilan item.
- Root cause tambahan: endpoint cart membutuhkan Bearer token (`GET /api/v1/cart` tanpa token merespons `401 UNAUTHENTICATED`). Frontend sebelumnya membiarkan checkout tetap tampil kosong saat request cart gagal.
- `src/shared/services/api.js`: response `401` sekarang menghapus token invalid dan mengarahkan user ke `/masuk?redirect=/checkout` agar checkout tidak berjalan dengan sesi autentikasi mati.
- `src/apps/user/pages/keranjang/Checkout.jsx`: error cart dipisahkan dari error data pendukung; tombol buat pesanan dinonaktifkan jika cart gagal, item kosong, alamat/jadwal belum ada, atau preview gagal. User melihat error API nyata.
- Verifikasi setelah patch: `npm run lint`, `npm run build`, `git diff --check` **PASS**.
- Belum bisa menguji cart dengan sesi login user pada browser karena profil browser terkunci. Screenshot menunjukkan user perlu login ulang atau token customer sudah invalid/hilang.

---


## Update Pengerjaan — 30 November 2026: Cart & Checkout Data

- Lanjutan perbaikan quantity setelah UI menampilkan `Jumlah produk gagal diubah`: `changeCartQuantity()` sekarang menerapkan perubahan optimistic, mengirim `PATCH`, memakai response canonical `CartItemResource`, lalu merekonsiliasi `GET /cart`. Jika PATCH sukses tetapi GET rekonsiliasi gagal, perubahan sukses tidak dibatalkan keliru.
- Error cart kini menampilkan pesan backend/API (`error.message`, `message`, atau exception), bukan hanya teks generik.
- Backend `CartController` dan route PATCH terdaftar; PHP syntax valid. PHPUnit cart masih terhalang SQLite PDO driver yang tidak tersedia.
- Setelah patch: `npm run lint`, `npm run build`, `git diff --check`, dan `php artisan optimize:clear` **PASS**.
- Tetap perlu uji klik dengan akun customer aktif untuk memastikan backend MySQL menerima PATCH pada item yang sedang dipakai.

---

## Update Pengerjaan — 30 November 2026: Cart & Checkout Data

- Akar masalah checkout ditemukan pada parsing response Laravel Resource Collection. `GET /cart` mengembalikan item pada `data.items.data`, sedangkan frontend sebelumnya membaca `data.items` langsung sehingga array kosong.
- `src/apps/user/pages/keranjang/cartData.js` sekarang menerima format `data.items.data` dan `data.items`, termasuk relasi product yang dibungkus `product.data`.
- Checkout memakai `loadCart()` yang sama, sehingga barang dari keranjang sekarang dipetakan ke daftar checkout berdasarkan response API terbaru.
- Tombol tambah/kurangi jumlah diperbaiki dengan pencocokan ID string/angka yang aman, optimistic update, request `PATCH /cart/items/{id}`, request `DELETE` saat jumlah menjadi nol, reload response server, dan rollback jika API gagal.
- Endpoint backend tersedia dan syntax valid: `GET/POST/PATCH/DELETE /api/v1/cart*`.
- Verifikasi customer setelah patch: `npm run lint` **PASS**, `npm run build` **PASS** (`2297 modules transformed`), `git diff --check` **PASS**.
- Uji klik browser dengan sesi login pelanggan belum dilakukan karena profil browser lokal sedang terkunci. Status runtime tombol tetap **belum terverifikasi E2E**.

---

## Update Pengerjaan — 30 November 2026: Checkout & Voucher

- `src/apps/user/pages/keranjang/Checkout.jsx` diperbaiki agar `loadCart()` berjalan terpisah dari alamat, jadwal, voucher, dan wallet memakai `Promise.allSettled()`.
- Sebelum perbaikan, satu request pendukung yang gagal dapat membuat seluruh `Promise.all()` gagal sehingga state `items` tidak pernah diisi. Akibatnya halaman checkout menampilkan keranjang kosong walau data cart tersedia.
- Sekarang data barang checkout tetap dimuat dan ditampilkan bila request voucher/wallet/alamat/jadwal gagal; pesan kegagalan data pendukung ditampilkan terpisah.
- Preview total tetap memakai `POST /checkout/preview`; total, diskon produk, diskon voucher, koin, ongkir, dan total akhir tetap berasal dari backend.
- Sistem voucher backend terhubung: `GET /vouchers` menampilkan voucher milik customer; kode voucher atau voucher terpilih dikirim ke `/checkout/preview` dan `/checkout`; `PricingService` memvalidasi status, periode, entitlement, minimum pembelian, kuota global, batas per customer, scope produk/kategori, tipe diskon, dan kombinasi koin.
- Uji voucher live browser belum dilakukan karena sesi browser lokal terkunci; PHPUnit checkout/voucher juga terblokir pada mesin ini karena SQLite PDO driver tidak tersedia (`could not find driver`).
- Verifikasi frontend setelah patch: `npm run lint` **PASS**, `npm run build` **PASS** (`2297 modules transformed`), `git diff --check` **PASS**.

---

## Tujuan dan batas
Frontend pelanggan & kurir React/Vite: `D:\projek magang\mobile-sembakoplus`.
Backend Laravel API: `C:\laragon\www\sembakoplus`.
Kontrak utama: API `/api/v1`, Bearer token (`sembakoplus.auth.token`).

Status diperbarui pada **29 November 2026** berdasarkan kode dan verifikasi lokal terbaru.

## Update Pengerjaan — 29 November 2026

### Fitur yang Diselesaikan

1. **Google Sign-In / Register via Google Identity Services (`src/shared/components/GoogleSignInButton.jsx`, `Login.jsx`, `Register.jsx`)**:
   - Memuat skrip resmi Google Identity Services saat `VITE_GOOGLE_CLIENT_ID` dikonfigurasi dan mengirim `id_token` ke `POST /api/v1/auth/google`.
   - Tombol Google disembunyikan otomatis bila `VITE_GOOGLE_CLIENT_ID` belum diatur agar tidak menampilkan tombol non-fungsional.
2. **Peta Interaktif Alamat Leaflet + OpenStreetMap + Pencarian Nominatim (`src/shared/components/AddressMapPicker.jsx`, `TambahAlamat.jsx`)**:
   - Menambahkan dependency `leaflet` dan komponen peta OpenStreetMap dengan pin yang dapat digeser/diklik untuk menentukan `latitude` dan `longitude` secara presisi pada mode tambah maupun ubah alamat, kolom pencarian alamat via `GET /api/v1/geo/search` (Nominatim OSM), input kota/kecamatan dengan `<datalist>` preset + teks bebas, serta tombol *Gunakan Lokasi Saya* (GPS browser).
3. **Penyelarasan Pesan Error Reset Password (`LupaPassword.jsx`, `ResetPassword.jsx`)**:
   - Membaca `err.response?.data?.error?.message` terlebih dahulu sebelum fallback `err.response?.data?.message`.
4. **Payload Notifikasi Laravel (`src/apps/user/pages/notifikasi/Notifikasi.jsx`)**:
   - Membaca `item.data?.title`, `item.data?.message`, dan `item.data?.category` sesuai struktur payload notifikasi database Laravel.

### Verifikasi Terbaru (29 November 2026)

- `npm run lint` (`eslint .`): **PASS** (0 errors, 0 warnings).
- `npm run build` (`vite build`): **PASS** (`2297 modules transformed`, `665ms`).
- Backend PHPUnit (`sembakoplus`): **123 passed, 801 assertions, 0 failures** (`11909 ms`), mencakup `PasswordResetTest` dan `ExtendedOperationsTest`.
- Live Browser E2E (`http://localhost:5173`): `/masuk`, `/beranda`, `/profil/alamat/tambah` (`.leaflet-container` + tile OSM + search bar), dan `/notifikasi` lolos tanpa console error.

### Fitur Masih Belum / Sebagian

- **Uji live sandbox Midtrans QRIS (P0.3), SMTP email reset nyata (P0.2), OSRM self-hosted (P0.4), Google OAuth live (`VITE_GOOGLE_CLIENT_ID`), & Push FCM (P1.6)**: menunggu kredensial serta infrastruktur staging/produksi (HTTPS).

---

## Ringkasan

Seluruh modul Customer Frontend dan Driver PWA dari rancangan v2.4 **telah terintegrasi dengan API backend** dan **bersih dari fallback data demo** (`DEMO_*`, `SAMPLE_REVIEWS`, `INITIAL_NOTIFICATIONS`, `"Hanif Satria"`, `simulated: true`, `/api/promos` telah dihapus total dan diverifikasi nihil oleh pencarian statis). `npm run lint` dan `npm run build` lolos tanpa error atau warning.

## Sudah terhubung

| Area | Implementasi frontend | Bukti/verifikasi | Status |
|---|---|---|---|
| API client | Base URL `/api/v1`, Bearer token dari `localStorage.sembakoplus.auth.token` | Lint/build & live HTTP smoke test | Terhubung |
| Register/login | Memanggil `/auth/register`, `/auth/login` dan menyimpan token; pesan validasi server ditampilkan | Register + token smoke HTTP ke MySQL lolos; Google Sign-In UI & forgot-password masih catatan di bawah | Terhubung (email/HP + password) |
| Beranda, Katalog & Ulasan | `/home`, `/categories`, `/products` (mendukung filter `discounted`), `/products/{id}`, `/products/{id}/reviews`, `productMapper.js` | HTTP smoke test + lint/build | Terhubung |
| Cart | GET/POST/PATCH/DELETE `/cart*`; varian ID backend; loading/error/empty state | HTTP smoke test + lint/build | Terhubung |
| Alamat | GET/POST/PATCH/DELETE `/profile/addresses`; default toggle; GPS mengisi koordinat | HTTP smoke test + lint/build | Terhubung |
| Checkout, Idempotency, Voucher & Koin | `/delivery-schedules/available`, `POST /checkout/preview`, `POST /checkout` dengan header `Idempotency-Key`, voucher input + `/vouchers`, saldo `/wallet`, tanpa hitung total di frontend | Live HTTP smoke test (termasuk replay `Idempotency-Key` identik) + backend suite + lint/build | Terhubung |
| Pembayaran QRIS & COD | `PaymentQRIS.jsx` (`qrcode`), `POST /payments/{paymentId}/create-qris`, polling `GET /payments/{paymentId}?sync=1`, `StatusPembayaran.jsx` membaca `/orders/{id}`, tanpa tombol simulasi bayar | Backend Midtrans test + lint/build | Terhubung ke API (uji live sandbox butuh key Midtrans `.env`) |
| Pesanan, Lacak, Reorder, Ulasan & Struk | `Pesanan.jsx`, `LacakPesanan.jsx` (+ polling `/orders/{id}/status`, `/tracking`, cancel), `BeliLagi.jsx` (`/orders/{id}/reorder` & `/orders/reorderable-products`), `BeriPenilaian.jsx` (`/orders/{id}/reviews`), `StrukBelanja.jsx` (e-receipt snapshot, PDF thermal blob, share link HMAC `/shared/receipts/{token}`) | Live HTTP tracking/cancel + backend receipt test + lint/build | Terhubung |
| Promo, Notifikasi & Profil | `Promo.jsx` (`/vouchers`, `/banners`, `/home`), `Voucher.jsx` (`/vouchers`, `/wallet`), `Notifikasi.jsx` (`/notifications*` + read/read-all), `Profil.jsx`, `PengaturanKeamanan.jsx`, `UbahNama.jsx`, `UbahSandi.jsx`, `UbahTelepon.jsx` (OTP flow), `HapusAkun.jsx` | Backend test + lint/build | Terhubung |
| Bantuan, Legal & Kontak | `PusatBantuan.jsx` (`/help/faqs`), `KebijakanPrivasi.jsx` (`/content/privacy-policy`), `PanduanPembayaran.jsx` (`/support/contact` + tautan WhatsApp aman) | Live HTTP public endpoint check + lint/build | Terhubung |
| Driver PWA | `Tugas.jsx`, `Antaran.jsx`, `Riwayat.jsx`, `ProfilDriver.jsx` (`/courier/tasks*`, `accept/reject/pickup/on-delivery/complete`, unggah bukti foto multipart, `confirm-cod`) | Backend courier test + lint/build | Terhubung ke API |

## Hasil verifikasi terbaru (26 November 2026)

- `npm run lint` (`eslint .`): **PASS** (0 errors, 0 warnings).
- `npm run build` (`vite build`): **PASS** (`2293 modules transformed`, selesai `338ms`).
- Audit statis `src/` (`DEMO_|SAMPLE_REVIEWS|INITIAL_NOTIFICATIONS|Hanif Satria|simulated:|/api/promos`): **0 kecocokan**.
- Backend API `sembakoplus` (DB MySQL `sembakoplus_v2`): `php artisan test` **111 passed, 719 assertions**, ditambah authenticated HTTP smoke test end-to-end.

## Sisa catatan & keterbatasan eksternal

### Items yang berada di luar cakupan atau menunggu kredensial/lingkungan

1. **Google Sign-In UI (`Login.jsx` & `Register.jsx`)**: Tombol Google pada UI saat ini masih mengarah ke `http://localhost:8000/auth/google/redirect`, sedangkan backend v2.4 memakai verifikasi Google ID Token lewat `POST /api/v1/auth/google`. Diperlukan inisialisasi Google Identity Services + `VITE_GOOGLE_CLIENT_ID` di frontend apabila fitur login Google diaktifkan.
2. **Lupa Password UI (`LupaPassword.jsx` & `VerifyOtp.jsx`)**: Masih memanggil `/sanctum/csrf-cookie`, `/forgot-password`, dan `/verify-otp`, yang tidak tercantum pada spesifikasi route backend v2.4.
3. **Preferensi lokal metode pembayaran (`paymentMethodData.js`)**: Menyimpan pilihan metode default UI (`qris`/`cod`) untuk pra-pilih tombol saat masuk checkout; seluruh validasi pembayaran, nominal, dan status transaksi tetap berasal sepenuhnya dari backend (`/checkout` & `/payments/*`).
4. **Browser E2E interaktif dengan infrastruktur eksternal**:
   - Uji transaksi QRIS nyata & callback dari server Midtrans membutuhkan `MIDTRANS_SERVER_KEY` / `MIDTRANS_CLIENT_KEY` sandbox/live di `.env` backend dan endpoint webhook publik.
   - Uji GPS (`TambahAlamat.jsx`) dan unggah foto bukti kurir (`Antaran.jsx`) melalui perangkat fisik/browser nyata memerlukan origin `https://` atau `http://localhost`.

## Handoff Gap — Jangan Keluar dari Rancangan v2.4

Dokumen sumber dan daftar gap terperinci: `C:\\laragon\\www\\sembakoplus\\docs\\IMPLEMENTATION_PROGRESS.md`, bagian **HANDOFF GAP AKTUAL**. Baca sebelum melanjutkan frontend atau menambah kontrak API.

### Belum lengkap / belum terintegrasi

- Google Login/Register: backend `/auth/google` tersedia; frontend belum menjalankan Google Identity Services dan belum mengirim ID token.
- Reset password: endpoint backend ada, tetapi email/SMTP/queue dan token end-to-end belum diverifikasi; selaraskan UI yang masih memakai route lama.
- Alamat: CRUD dan GPS ada, tetapi peta Leaflet/OpenStreetMap, marker yang dapat dikoreksi, dan geocoding belum ada. Pilihan kota saat ini statis.
- QRIS: frontend memakai API; sandbox Midtrans/webhook publik belum diuji nyata.
- Push notification: notifikasi in-app tersambung; FCM, lifecycle device token dan broadcast belum lengkap.
- Driver camera/GPS HTTPS: perlu uji browser/perangkat nyata.
- Browser E2E seluruh alur customer/driver belum selesai.

### Batas desain wajib

- Jangan jadikan frontend sumber harga, stok, total, ongkir, voucher, koin, atau payment status.
- Peta mengikuti rancangan: Leaflet + OpenStreetMap + provider geocoding yang disetujui + OSRM self-hosted. Jangan menggantinya dengan Google Maps API berbayar.
- Tidak ada courier GPS real-time; customer melihat timeline status saja.
- Foto bukti pengantaran tidak boleh dibuka customer.
- Jangan mengaktifkan refund, PPN, settlement internal, atau master wilayah tanpa keputusan bisnis dan kontrak API.
- Jangan menampilkan fitur Google/QRIS/email seolah tersedia jika environment belum dikonfigurasi.
- Lint/build bukan bukti browser E2E atau transaksi production.

### Urutan penerus

1. Sinkronkan dokumen auth/reset-password dengan route aktif.
2. Selesaikan Google OAuth frontend dan uji token valid/invalid.
3. Buktikan email reset melalui SMTP/queue staging.
4. Implementasikan peta alamat/geocoding setelah provider disetujui.
5. Uji Midtrans sandbox + webhook idempotent.
6. Selesaikan push/device token dan HTTPS browser tests.
7. Jalankan E2E browser customer/driver, lalu update progres dengan bukti aktual.

## Kriteria selesai fitur

- Endpoint dan payload sesuai FormRequest/resource Laravel. ✅
- Create/update/delete mengubah database dan ownership customer dibatasi backend. ✅
- Data tetap konsisten setelah refresh atau membuka route langsung. ✅
- Harga, stok, voucher, ongkir, total, payment status, dan order status bersumber dari backend. ✅
- Loading, empty state, dan pesan error API ditampilkan eksplisit tanpa fallback data dummy. ✅
- Lint, production build Vite, dan test backend terbaru lolos pasca perubahan terakhir. ✅
