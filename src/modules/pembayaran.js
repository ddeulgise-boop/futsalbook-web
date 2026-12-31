window.FutsalBook = window.FutsalBook || {};

(function (FB) {
  function countWords(text) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function getByBooking(db, idBooking) {
    return db.pembayaran.find(p => p.id_booking === Number(idBooking)) || null;
  }

  function kirimBukti({ idBooking, metodeBayar, buktiNama, buktiPreview }) {
    const db = FB.Store.load();
    const b = db.bookings.find(x => x.id_booking === Number(idBooking));
    if (!b) return { ok: false, message: 'Transaksi booking tidak ditemukan.' };
    if (b.status_booking === 'ditolak' || b.status_booking === 'dibatalkan') {
      return { ok: false, message: 'Booking ini sudah ditolak/dibatalkan. Silakan buat booking baru di halaman Booking Lapangan.' };
    }
    if (!buktiNama || !buktiNama.trim()) {
      return { ok: false, message: 'Harap unggah foto bukti transfer atau klik tombol Gunakan Bukti Simulasi.' };
    }

    const existing = getByBooking(db, idBooking);
    const labelSkema = b.tipe_bayar === 'dp' ? 'DP 50%' : 'Lunas 100%';
    if (existing) {
      existing.metode_bayar = metodeBayar;
      existing.jumlah_bayar = b.nominal_tagihan || b.total_harga;
      existing.bukti_nama = buktiNama.trim();
      existing.bukti_preview = buktiPreview || existing.bukti_preview || '';
      existing.status_bayar = 'menunggu_verifikasi';
      existing.catatan = `Bukti ${labelSkema} dikirim oleh pelanggan`;
    } else {
      const newId = db.pembayaran.length ? Math.max(...db.pembayaran.map(p => p.id_pembayaran)) + 1 : 1;
      db.pembayaran.unshift({
        id_pembayaran: newId,
        id_booking: b.id_booking,
        metode_bayar: metodeBayar,
        jumlah_bayar: b.nominal_tagihan || b.total_harga,
        bukti_nama: buktiNama.trim(),
        bukti_preview: buktiPreview || '',
        status_bayar: 'menunggu_verifikasi',
        verified_by: null,
        catatan: `Pembayaran ${labelSkema} via ${metodeBayar.toUpperCase()}`
      });
    }
    FB.Store.save(db);
    return {
      ok: true,
      booking: b,
      message: b.tipe_bayar === 'dp'
        ? `Bukti pembayaran DP 50% (${FB.Store.formatRupiah(b.nominal_tagihan)}) untuk ${b.kode_booking} berhasil dikirim! Jangan lupa lakukan pelunasan sisa ${FB.Store.formatRupiah(b.sisa_bayar)} di Kasir Arena Futsal Pelita sebelum mulai bermain.`
        : `Bukti pembayaran Lunas 100% untuk ${b.kode_booking} berhasil dikirim dan menunggu ACC Admin.`
    };
  }

  function verifikasiAdmin(idBooking, keputusan, alasan) {
    const db = FB.Store.load();
    const b = db.bookings.find(x => x.id_booking === Number(idBooking));
    if (!b) return { ok: false, message: 'Data booking tidak ditemukan.' };

    let p = getByBooking(db, idBooking);

    if (keputusan === 'acc') {
      if (!p) {
        const newId = db.pembayaran.length ? Math.max(...db.pembayaran.map(x => x.id_pembayaran)) + 1 : 1;
        p = {
          id_pembayaran: newId,
          id_booking: b.id_booking,
          metode_bayar: 'tunai',
          jumlah_bayar: b.nominal_tagihan || b.total_harga,
          bukti_nama: 'Konfirmasi_Kasir_Langsung',
          bukti_preview: '',
          status_bayar: 'menunggu_verifikasi',
          verified_by: null,
          catatan: ''
        };
        db.pembayaran.unshift(p);
      }
      const isDp = b.tipe_bayar === 'dp' && Number(b.sisa_bayar || 0) > 0;
      p.status_bayar = isDp ? 'dp_terverifikasi' : 'lunas';
      p.verified_by = 'Admin Pelita';
      p.catatan = isDp
        ? `DP 50% di-ACC Admin (Sisa ${FB.Store.formatRupiah(b.sisa_bayar)} wajib dibayar di kasir)`
        : 'Pembayaran Lunas di-ACC Admin';
      b.status_booking = 'terkonfirmasi';
      const now = Date.now();
      b.play_start_at = now;
      b.play_end_at = now + Number(b.durasi_jam) * 3600 * 1000;
    } else {
      // PENOLAKAN: Wajib minimal 10 kata, maksimal 300 karakter & lapangan langsung kembali HIJAU!
      const noteText = String(alasan || '').trim();
      const words = countWords(noteText);
      if (words < 10) {
        return {
          ok: false,
          message: `Catatan penolakan untuk pelanggan wajib minimal 10 kata agar alasan jelas (saat ini baru ${words} kata).`
        };
      }
      if (noteText.length > 300) {
        return {
          ok: false,
          message: `Catatan penolakan maksimal 300 karakter agar ringkas dibaca pelanggan (saat ini ${noteText.length} karakter).`
        };
      }
      b.status_booking = 'ditolak';
      b.reject_note = noteText;
      b.rejected_at = new Date().toISOString();
      b.play_start_at = null;
      b.play_end_at = null;

      if (p) {
        p.status_bayar = 'ditolak';
        p.verified_by = 'Admin Pelita';
        p.catatan = noteText;
      } else {
        const newId = db.pembayaran.length ? Math.max(...db.pembayaran.map(x => x.id_pembayaran)) + 1 : 1;
        p = {
          id_pembayaran: newId,
          id_booking: b.id_booking,
          metode_bayar: '-',
          jumlah_bayar: 0,
          bukti_nama: '-',
          bukti_preview: '',
          status_bayar: 'ditolak',
          verified_by: 'Admin Pelita',
          catatan: noteText
        };
        db.pembayaran.unshift(p);
      }
    }

    FB.Store.save(db);
    return { ok: true, booking: b, pembayaran: p };
  }

  function lunasiSisaDp(idBooking) {
    const db = FB.Store.load();
    const b = db.bookings.find(x => x.id_booking === Number(idBooking));
    const p = getByBooking(db, idBooking);
    if (!b || !p) return { ok: false, message: 'Transaksi tidak ditemukan.' };
    p.jumlah_bayar = b.total_harga;
    p.status_bayar = 'lunas';
    p.catatan = 'DP 50% + Pelunasan sisa 50% LUNAS di kasir';
    b.sisa_bayar = 0;
    b.nominal_tagihan = b.total_harga;
    FB.Store.save(db);
    return { ok: true, booking: b };
  }

  function simpanLapangan({ id_lapangan, nama_lapangan, jenis_lantai, ukuran, harga_per_jam, status }) {
    const db = FB.Store.load();
    if (!nama_lapangan.trim()) return { ok: false, message: 'Nama lapangan tidak boleh kosong.' };
    if (Number(harga_per_jam) <= 0) return { ok: false, message: 'Tarif per jam harus lebih dari Rp0.' };

    if (id_lapangan) {
      const lap = db.lapangan.find(l => l.id_lapangan === Number(id_lapangan));
      if (!lap) return { ok: false, message: 'Lapangan tidak ditemukan.' };
      lap.nama_lapangan = nama_lapangan.trim();
      lap.jenis_lantai = jenis_lantai.trim();
      lap.ukuran = ukuran.trim() || lap.ukuran;
      lap.harga_per_jam = Number(harga_per_jam);
      lap.status = status;
    } else {
      const newId = db.lapangan.length ? Math.max(...db.lapangan.map(l => l.id_lapangan)) + 1 : 1;
      db.lapangan.push({
        id_lapangan: newId,
        nama_lapangan: nama_lapangan.trim(),
        jenis_lantai: jenis_lantai.trim() || 'Rumput Sintetis',
        ukuran: ukuran.trim() || '25m × 15m',
        harga_per_jam: Number(harga_per_jam),
        status: status || 'aktif',
        foto: 'assets/img/lapangan-a.jpg',
        badge: 'Baru'
      });
    }
    FB.Store.save(db);
    return { ok: true };
  }

  function exportCSV() {
    const db = FB.Store.load();
    const header = ['Kode Booking','Tanggal Main','Jam','Durasi (Jam)','Lapangan','Pelanggan','Tim','Skema Bayar','Total Harga','Sudah Dibayar','Sisa Bayar','Status Booking','Status Bayar','Metode'];
    const rows = db.bookings.map(b => {
      const lap = db.lapangan.find(l => l.id_lapangan === b.id_lapangan);
      const pay = getByBooking(db, b.id_booking);
      return [
        b.kode_booking, b.tanggal_main, b.jam_mulai, b.durasi_jam,
        lap ? lap.nama_lapangan : '-', b.nama_pelanggan, b.nama_tim || '-',
        b.tipe_bayar === 'dp' ? 'DP 50%' : 'Lunas 100%',
        b.total_harga, pay ? pay.jumlah_bayar : 0, b.sisa_bayar || 0,
        b.status_booking, pay ? pay.status_bayar : 'belum_bayar', pay ? pay.metode_bayar : '-'
      ].map(v => `"${String(v).replaceAll('"', '""')}"`).join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_FutsalBook_${FB.Store.getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  FB.PembayaranModule = { countWords, getByBooking, kirimBukti, verifikasiAdmin, lunasiSisaDp, simpanLapangan, exportCSV };
})(window.FutsalBook);
