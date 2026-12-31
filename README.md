# FutsalBook — Sistem Informasi Reservasi Arena Futsal Pelita

Aplikasi web reservasi dan pengelolaan operasional lapangan futsal berbasis **Multi-Page Role-Based Architecture** (8 halaman mandiri) dengan **Portal Pembayaran Online**, **Verifikasi/ACC & Penolakan Admin**, serta **Monitor Status Lapangan & Live Countdown Sisa Durasi**.

## Daftar Halaman & Pemisahan Hak Akses
- `index.html` — Beranda publik Arena Futsal Pelita + Monitor Status Lapangan Live (Hijau Tersedia / Merah Booked + Sisa Durasi) + Jadwal Hari Ini.
- `login.html` & `register.html` — Masuk & daftar akun khusus Pelanggan.
- `booking.html` — Portal Booking Pelanggan (pilih lapangan, slot anti-bentrok, add-ons perlengkapan, voucher `PELITA10`/`MALAMSERU`, pilihan Bayar Lunas 100% atau DP 50%). Otomatis mengarahkan ke `pembayaran.html`.
- `pembayaran.html` — **Portal Pembayaran Online** (QRIS, Transfer Bank BCA/Mandiri, E-Wallet DANA/GoPay/OVO; upload foto bukti transfer + preview; batas waktu bayar; instruksi pelunasan sisa DP 50% di kasir).
- `riwayat.html` — Riwayat transaksi pelanggan, status ACC, pembacaan catatan penolakan lengkap dari admin, live timer, cetak E-Ticket Matchday, dan pembatalan.
- `admin-login.html` — Gerbang login khusus Admin/Pengelola Lapangan.
- `admin.html` — Dashboard Admin (Kontrol Lapangan Live & tombol **Konfirmasi Selesai Main** untuk membuka lapangan kembali hijau, Verifikasi & **ACC Pembayaran**, Penolakan booking dengan catatan alasan penolakan (minimal 10 kata, maksimal 300 karakter) yang otomatis mengembalikan lapangan ke hijau, Pelunasan Sisa DP, Matriks Jadwal & Walk-In Kasir, CRUD Lapangan, Ekspor CSV).

## Akun Demo
- **Pelanggan:** `raka@mail.com` | Password: `user123`
- **Admin Pengelola:** `admin@arenafutsalpelita.id` | Password: `admin123`

Status Rilis: v1.1 Final
