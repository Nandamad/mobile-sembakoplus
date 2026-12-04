# IMPLEMENTATION PROGRESS - SEMBAKOPLUS CUSTOMER FRONTEND & DRIVER PWA

Dokumen ini mencatat perubahan berdasarkan urutan tanggal. Catatan lama dipertahankan sebagai riwayat; status pada bagian bawah adalah keadaan terbaru yang boleh dipakai sebagai ringkasan saat ini.

## Status Ringkas Terbaru - 4 Desember 2026

- PWA pelanggan dan PWA kurir memakai manifest terpisah untuk `/` dan `/driver/`.
- Login pelanggan dan kurir dibedakan berdasarkan role.
- Sesi pelanggan disimpan pada key `sembakoplus.user.auth.token`; sesi kurir pada `sembakoplus.driver.auth.token`.
- Endpoint backend pelanggan dibatasi role `customer`; endpoint kurir dibatasi role `courier`.
- Lint dan build frontend lulus.
- Dua manifest PWA dan kedua ikon PWA yang dikonfigurasi dapat diakses lewat HTTP.
- Backend fitur role/login dan alur pelanggan/kurir telah lulus 52 tes dengan 288 assertion.
- Push/background notification, shift kerja otomatis, instalasi PWA di perangkat fisik, serta login dan pembayaran live masih memerlukan pengujian lanjutan.

## 29 November 2026

### Implementasi awal pelanggan

- Login email/No. HP dan register terhubung ke `/api/v1/auth/login` dan `/api/v1/auth/register`.
- Google Identity Services di frontend disiapkan untuk mengirim `id_token` ke `/api/v1/auth/google` jika `VITE_GOOGLE_CLIENT_ID` dikonfigurasi.
- Alamat menggunakan Leaflet + OpenStreetMap, pencarian via `/geo/search`, GPS browser, serta koordinat latitude/longitude.
- Pesan lupa/reset password diselaraskan dengan payload error backend.
- Payload notifikasi membaca `item.data.title`, `item.data.message`, dan `item.data.category`.

### Verifikasi pada 29 November

- `npm run lint`: PASS.
- `npm run build`: PASS, 2297 modul.
- Backend PHPUnit: 123 tes, 801 assertion, tanpa kegagalan.
- Browser E2E lokal dilaporkan untuk login, beranda, tambah alamat, dan notifikasi.
- Midtrans sandbox, SMTP email reset, OSRM self-hosted, Google OAuth live, dan push FCM masih menunggu konfigurasi/infrastruktur.

## 30 November 2026

### Keranjang dan checkout

- Parsing `GET /cart` diperbaiki untuk menerima `data.items.data` dan `data.items`.
- Quantity cart memakai optimistic update, `PATCH /cart/items/{id}`, `DELETE` saat quantity menjadi nol, dan rekonsiliasi response backend.
- Request cart, alamat, jadwal, voucher, dan wallet dipisahkan agar kegagalan satu sumber pendukung tidak mengosongkan seluruh checkout.
- Preview tetap menggunakan `POST /checkout/preview`; subtotal, ongkir, voucher, koin, dan total tidak dihitung sebagai sumber kebenaran di frontend.
- Saat voucher ditolak, preview terakhir tetap dipertahankan dan preview tanpa voucher dicoba kembali agar UI tidak menampilkan total nol atau `—` secara keliru.
- Error cart dan error data pendukung ditampilkan terpisah.

### Orphan cart

- `GET /cart` menemukan dan membersihkan row cart yang mengarah ke product variant orphan milik pengguna saat ini.
- Item valid tidak dihapus.
- Live API/cart PATCH terverifikasi sampai perubahan quantity kembali ke nilai awal.

### Keterbatasan pengujian

- Browser E2E dengan akun customer aktif belum selesai pada periode ini.
- PHPUnit cart/checkout sempat terhalang oleh konfigurasi SQLite/PDO pada mesin lokal.
- Akun/credential user untuk browser live tidak tersedia pada saat simulasi.

## 1 Desember 2026

### Voucher, checkout, dan koin

- Voucher dapat dilihat pada profil dan dipakai di checkout.
- Preview dan checkout mengirim voucher serta jumlah koin ke backend.
- Backend memvalidasi period, minimum pembelian, kuota, batas per customer, scope, diskon, dan kombinasi koin.
- Profil customer saat ini menampilkan saldo koin, tetapi belum memiliki katalog reward, penukaran reward, detail saldo, atau riwayat transaksi koin yang terverifikasi.
- Voucher `BELANJA35K` diverifikasi ditolak karena jadwal `start_at` belum dimulai; jadwal voucher tidak diubah.

### PWA driver

- Daftar tugas, detail antaran, riwayat, profil, login kurir, dan preferensi terhubung ke endpoint `/courier/*`.
- Data tugas menampilkan penerima, alamat, waktu, item, COD, jarak, dan aksi sesuai status assignment.
- Riwayat menggabungkan tugas aktif dan riwayat selesai.
- Status online, istirahat 30 menit, dan offline disimpan melalui `/courier/preferences`.
- Google Maps saat itu masih dicatat sebagai `maps/search`; implementasi Directions ditambahkan pada pembaruan 3 Desember.
- Browser E2E nyata dan kamera/GPS pada perangkat fisik belum dilakukan.

## 2 Desember 2026

### Login dan pemisahan sesi

- Login menghormati parameter `redirect` dengan pembatasan origin.
- URL `/driver/...` memakai konteks login kurir.
- Kurir ditolak dari login jika akun tidak memiliki role `courier`.
- Token pelanggan dan kurir disimpan pada API client dan localStorage key yang terpisah.
- Session customer dan driver tidak lagi saling mengganti otomatis.
- Perpindahan aplikasi perlu login ulang untuk token lama pada key historis.

### Tugas dan dispatch

- Pilihan kurir pada tabel pesanan admin sekarang membuka rincian; pilihan kurir tidak langsung membuat assignment.
- Assignment baru hanya dibuat setelah admin menekan **Dispatch & Tugaskan Kurir**.
- Pesanan berstatus `created` diubah ke `processing` saat dispatch.
- Jika assignment aktif sudah ada, pilihan kurir dan dispatch baru dinonaktifkan.
- Assignment lama tidak dibatalkan atau diubah oleh perubahan UI.
- Kartu tugas kurir menggunakan satu tombol utama sesuai status: menerima, mengambil barang, atau melanjutkan pengantaran.

### Profil, suara, dan riwayat kurir

- Profil kurir memiliki ringkasan, status terima order, suara notifikasi, kontak kasir, dan logout.
- Suara mendukung volume, getar, bel/dering/sirine, dan penyimpanan preferensi.
- Riwayat menambahkan alur pesanan selesai beserta bukti foto dan konfirmasi COD.
- Peringatan tugas hanya polling saat aplikasi terbuka; ini bukan push/background notification.
- Auto-online/offline berdasarkan shift belum diterapkan karena belum ada kontrak shift kerja.

### Verifikasi pada 2 Desember

- Frontend customer/driver lint, build, dan `git diff --check`: PASS.
- Frontend admin lint, build, dan `git diff --check`: PASS.
- Backend `AdminOrderTest`, `CourierDeliveryTest`, dan `HelpAndSupportTest`: 21 tes, 172 assertion, PASS.
- PHP runtime yang memenuhi dependency adalah PHP 8.4.12; PHP 8.3.26 tidak memenuhi Composer requirement.
- Browser E2E live belum dilakukan.

## 3 Desember 2026

### Koin customer

- Profil menampilkan saldo koin dan estimasi rupiah.
- Estimasi tersebut belum dijelaskan dengan cukup tegas sebagai potensi diskon, bukan uang tunai.
- Checkout mengirim jumlah koin; backend menjadi satu-satunya sumber validasi dan perhitungan diskon.
- Jumlah koin di atas batas ditolak backend, bukan dipotong otomatis frontend.
- Katalog reward, penukaran, rincian saldo, dan riwayat koin customer belum lengkap.

### Google Maps handoff

- Saat tombol mulai antar ditekan, status tugas diproses API terlebih dahulu.
- Setelah API berhasil, aplikasi membuka URL `maps_url` yang dikirim backend.
- Backend memakai Google Maps Directions dengan koordinat snapshot tujuan dan mode driving.
- Jika API gagal, browser tidak dialihkan.
- Bukti foto dan penyelesaian pesanan tetap dilakukan pada layar Riwayat.
- Pengujian membuka Google Maps pada perangkat fisik belum dilakukan.

### Bukti foto pesanan selesai

- Kurir harus memilih foto JPG/PNG/WEBP maksimal 5 MB sebelum menyelesaikan pesanan.
- Frontend mengirim foto sebagai multipart ke endpoint bukti.
- Backend tetap menjadi validasi akhir.
- Bukti disimpan privat; customer tidak menerima URL bukti. URL signed hanya diberikan admin.
- Konfirmasi COD dilakukan bila status pembayaran belum lunas.
- Upload browser memakai akun kurir live belum dilakukan.

### Akses LAN

- Pengujian melalui HP dapat membutuhkan Vite bind ke alamat jaringan atau `0.0.0.0`.
- Konfigurasi saat ini harus dipastikan kembali saat deploy: bind jaringan hanya aktif selama pengujian LAN, dan tidak boleh dianggap pengaturan produksi.

## 4 Desember 2026

### Pemisahan PWA

- Vite PWA tidak lagi memakai satu manifest umum sebagai satu-satunya identitas aplikasi.
- `public/manifest.webmanifest` untuk pelanggan memakai `id/start_url/scope: /`.
- `public/driver/manifest.webmanifest` untuk kurir memakai `id/start_url/scope: /driver/`.
- `index.html` memilih manifest berdasarkan path `/` atau `/driver/`.
- Kedua PWA masih berbagi satu service worker dan satu bundle/origin.
- Kedua instalasi belum memakai ikon brand terpisah; 512 px dan maskable belum divalidasi sebagai identitas final.

### Pembatasan login berdasarkan role

- Login langsung kurir dari `/masuk` tanpa redirect ke `/beranda`.
- Setelah login, role `courier` diarahkan ke `/driver`; role `customer` diarahkan ke tujuan pelanggan.
- Login kurir menolak akun tanpa role kurir.
- Login pelanggan menolak akun tanpa role customer.
- Profil driver dan profil customer memeriksa ulang role saat sesi tersimpan.

### Pembatasan backend berdasarkan role

- Endpoint cart, alamat, checkout, pesanan, pembayaran, wallet, koin, voucher, dan reward memerlukan role `customer`.
- Endpoint `/courier/*` memerlukan role `courier`.
- Tes role silang menolak kurir pada endpoint cart dan menolak customer pada endpoint tugas kurir.

### Verifikasi pada 4 Desember

- `npm run lint`: PASS.
- `npm run build`: PASS.
- `git diff --check`: PASS.
- PHP lint route dan test yang diubah: PASS.
- Kedua manifest, dua route PWA, dan aset PWA dikembalikan sebagai HTTP 200 pada preview lokal.
- `AuthTest` + `CourierDeliveryTest`: 24 tes, 123 assertion, PASS.
- `AddressTest` + `CheckoutTest` + `AccountLifecycleTest`: 28 tes, 165 assertion, PASS.
- Total pemeriksaan backend yang disebutkan: 52 tes, 288 assertion, PASS.
- Instalasi PWA pada perangkat fisik dan login browser live belum selesai.

## Keadaan Fitur Saat Ini

### Sudah terintegrasi

- Login/register email dan No. HP.
- Profil, alamat, Leaflet/OpenStreetMap, dan koordinat GPS.
- Beranda, katalog, produk, ulasan, promo, voucher, dan notifikasi in-app.
- Cart, checkout preview, checkout, pembayaran QRIS/COD, pesanan, pelacakan, reorder, review, dan struk.
- Pembatasan role dan pemisahan token customer/driver.
- Tugas, status pengantaran, bukti foto, konfirmasi COD, riwayat, preferensi kurir, dan kontak kasir.
- Dispatch kurir admin yang eksplisit.
- Manifest PWA pelanggan dan kurir terpisah pada path yang berbeda.

### Belum lengkap atau belum tervalidasi

- Google OAuth live: backend tersedia, tetapi konfigurasi dan login browser dengan kredensial Google belum divalidasi.
- Reset password melalui email/SMTP/queue live belum divalidasi.
- Midtrans QRIS sandbox/live dan webhook publik belum diuji dengan kredensial nyata.
- Push notification, device token, dan broadcast belum terintegrasi sebagai PWA background notification.
- Shift kerja/auto-online dan auto-offline berdasarkan jadwal belum memiliki kontrak backend.
- Katalog reward, riwayat koin, dan penukaran reward customer belum tersedia lengkap.
- OSRM self-hosted, GPS/camera perangkat fisik, dan browser E2E penuh perlu pengujian HTTPS/perangkat nyata.

## Kontrak dan Batas Desain

- Frontend tidak boleh menjadi sumber kebenaran harga, stok, ongkir, voucher, koin, status pembayaran, atau status pesanan.
- Semua preview dan total checkout berasal dari backend.
- Customer tidak menerima URL bukti pengantaran.
- Tidak ada GPS real-time kurir dalam rancangan saat ini.
- Jadwal pengiriman bukan jadwal shift kerja kurir.
- Jangan menyatakan fitur Google, email, QRIS, push, atau PWA live selesai tanpa pengujian environment aktif.
- `lint` dan production build bukan bukti browser E2E atau transaksi produksi.

## Urutan Pengerjaan Berikutnya

1. Pasang dan uji kedua PWA melalui HTTPS; test satu instalasi pelanggan dan satu instalasi kurir pada perangkat berbeda.
2. Uji login live dengan akun customer dan akun courier.
3. Uji Google OAuth dan reset password dengan provider konfigurasi aktif.
4. Uji QRIS Midtrans sandbox serta webhook publik yang dapat dijangkau.
5. Lengkapi push/subscription dan fallback polling atau putuskan push tidak menjadi kebutuhan tahap ini.
6. Lengkapi halaman reward/koin customer jika fitur tersebut memang diperlukan.
7. Tambahkan model/API shift kerja hanya jika jadwal otomatis benar-benar menjadi kebutuhan operasional.
