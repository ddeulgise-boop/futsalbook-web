-- =====================================================================
-- SKRIP SQL DATABASE FUTSALBOOK (3NF)
-- Studi Kasus : Arena Futsal Pelita
-- Mata Kuliah : Proyek Sistem Informasi (TIF708) - Sesi #6
-- =====================================================================

CREATE DATABASE IF NOT EXISTS db_futsalbook;
USE db_futsalbook;

-- 1. Tabel Users (Pelanggan & Admin)
CREATE TABLE users (
    id_user INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    no_hp VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('pelanggan', 'admin') NOT NULL DEFAULT 'pelanggan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Lapangan
CREATE TABLE lapangan (
    id_lapangan INT AUTO_INCREMENT PRIMARY KEY,
    nama_lapangan VARCHAR(80) NOT NULL,
    jenis_lantai VARCHAR(50) NOT NULL,
    harga_per_jam DECIMAL(10,2) NOT NULL CHECK (harga_per_jam > 0),
    status ENUM('aktif', 'perawatan') NOT NULL DEFAULT 'aktif'
);

-- 3. Tabel Booking
CREATE TABLE booking (
    id_booking INT AUTO_INCREMENT PRIMARY KEY,
    kode_booking VARCHAR(20) NOT NULL UNIQUE,
    id_user INT NOT NULL,
    id_lapangan INT NOT NULL,
    tanggal_main DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    durasi_jam TINYINT NOT NULL CHECK (durasi_jam BETWEEN 1 AND 6),
    total_harga DECIMAL(10,2) NOT NULL,
    status_booking ENUM('menunggu_bayar', 'terkonfirmasi', 'dibatalkan', 'selesai') NOT NULL DEFAULT 'menunggu_bayar',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_booking_user FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE RESTRICT,
    CONSTRAINT fk_booking_lapangan FOREIGN KEY (id_lapangan) REFERENCES lapangan(id_lapangan) ON DELETE RESTRICT,
    CONSTRAINT uq_slot_lapangan UNIQUE (id_lapangan, tanggal_main, jam_mulai)
);

-- 4. Tabel Pembayaran
CREATE TABLE pembayaran (
    id_pembayaran INT AUTO_INCREMENT PRIMARY KEY,
    id_booking INT NOT NULL UNIQUE,
    metode_bayar ENUM('transfer_bank', 'qris', 'tunai') NOT NULL,
    jumlah_bayar DECIMAL(10,2) NOT NULL,
    bukti_bayar_url VARCHAR(255) NULL,
    status_bayar ENUM('menunggu_verifikasi', 'lunas', 'ditolak') NOT NULL DEFAULT 'menunggu_verifikasi',
    verified_by INT NULL,
    tanggal_bayar TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pembayaran_booking FOREIGN KEY (id_booking) REFERENCES booking(id_booking) ON DELETE CASCADE,
    CONSTRAINT fk_pembayaran_admin FOREIGN KEY (verified_by) REFERENCES users(id_user) ON DELETE SET NULL
);

-- =====================================================================
-- DATA CONTOH (SEEDING)
-- =====================================================================
INSERT INTO users (nama, email, no_hp, password_hash, role) VALUES
('Admin Pelita', 'admin@arenafutsalpelita.id', '081200001111', '$2y$10$hashadminexample001', 'admin'),
('Raka Pratama', 'raka@mail.com', '081234567890', '$2y$10$hashuserexample002', 'pelanggan'),
('Dimas Saputra', 'dimas@mail.com', '085611223344', '$2y$10$hashuserexample003', 'pelanggan');

INSERT INTO lapangan (nama_lapangan, jenis_lantai, harga_per_jam, status) VALUES
('Lapangan A - Sintetis', 'Rumput Sintetis', 120000.00, 'aktif'),
('Lapangan B - Vinyl', 'Vinyl Premium', 100000.00, 'aktif'),
('Lapangan C - Interlock', 'Interlock Sport', 110000.00, 'aktif');

INSERT INTO booking (kode_booking, id_user, id_lapangan, tanggal_main, jam_mulai, durasi_jam, total_harga, status_booking) VALUES
('FB-20261231-001', 2, 1, '2026-12-31', '19:00:00', 2, 240000.00, 'terkonfirmasi'),
('FB-20261231-002', 3, 2, '2026-12-31', '20:00:00', 1, 100000.00, 'menunggu_bayar');

INSERT INTO pembayaran (id_booking, metode_bayar, jumlah_bayar, bukti_bayar_url, status_bayar, verified_by) VALUES
(1, 'qris', 240000.00, '/uploads/bukti_001.jpg', 'lunas', 1),
(2, 'transfer_bank', 100000.00, '/uploads/bukti_002.jpg', 'menunggu_verifikasi', NULL);

-- =====================================================================
-- TIGA CONTOH QUERY UTAMA
-- =====================================================================

-- QUERY 1: Menampilkan daftar jadwal booking beserta nama pelanggan, lapangan, dan status bayar (JOIN 4 Tabel)
SELECT
    b.kode_booking,
    u.nama AS nama_pelanggan,
    l.nama_lapangan,
    b.tanggal_main,
    b.jam_mulai,
    b.durasi_jam,
    b.total_harga,
    b.status_booking,
    COALESCE(p.status_bayar, 'belum_bayar') AS status_bayar
FROM booking b
INNER JOIN users u ON b.id_user = u.id_user
INNER JOIN lapangan l ON b.id_lapangan = l.id_lapangan
LEFT JOIN pembayaran p ON b.id_booking = p.id_booking
WHERE b.tanggal_main = '2026-12-31'
ORDER BY b.jam_mulai ASC;

-- QUERY 2: Rekap total transaksi & pendapatan lunas per lapangan (GROUP BY & AGGREGATE)
SELECT
    l.nama_lapangan,
    COUNT(b.id_booking) AS total_booking_lunas,
    SUM(b.durasi_jam) AS total_jam_terpakai,
    SUM(p.jumlah_bayar) AS total_pendapatan
FROM lapangan l
LEFT JOIN booking b ON l.id_lapangan = b.id_lapangan AND b.status_booking IN ('terkonfirmasi', 'selesai')
LEFT JOIN pembayaran p ON b.id_booking = p.id_booking AND p.status_bayar = 'lunas'
GROUP BY l.id_lapangan, l.nama_lapangan
ORDER BY total_pendapatan DESC;

-- QUERY 3: Verifikasi pembayaran oleh Admin (UPDATE status pembayaran & konfirmasi booking)
UPDATE pembayaran
SET status_bayar = 'lunas', verified_by = 1
WHERE id_booking = 2;

UPDATE booking
SET status_booking = 'terkonfirmasi'
WHERE id_booking = 2;
