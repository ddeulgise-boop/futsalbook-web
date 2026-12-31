window.FutsalBook = window.FutsalBook || {};

(function (FB) {
  const HOURS = [
    '08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00',
    '16:00','17:00','18:00','19:00','20:00','21:00','22:00'
  ];

  function toHourInt(hhmm) { return parseInt(hhmm.split(':')[0], 10); }

  function formatRangeJam(jamMulai, durasiJam) {
    const start = toHourInt(jamMulai);
    const end = start + Number(durasiJam);
    return `${jamMulai} – ${String(end).padStart(2, '0')}:00 WIB`;
  }

  // Slot yang 'dibatalkan' ATAU 'selesai' otomatis terbuka kembali menjadi hijau/kosong!
  function getOccupiedMap(db, idLapangan, tanggal) {
    const map = {};
    db.bookings
      .filter(b =>
        b.id_lapangan === Number(idLapangan) &&
        b.tanggal_main === tanggal &&
        b.status_booking !== 'dibatalkan' &&
        b.status_booking !== 'selesai' &&
        b.status_booking !== 'ditolak'
      )
      .forEach(b => {
        const start = toHourInt(b.jam_mulai);
        for (let i = 0; i < Number(b.durasi_jam); i++) {
          const key = String(start + i).padStart(2, '0') + ':00';
          map[key] = {
            id_booking: b.id_booking,
            status: b.status_booking,
            kode: b.kode_booking,
            tim: b.nama_tim || b.nama_pelanggan
          };
        }
      });
    return map;
  }

  // Status Live Kartu Lapangan (Hijau Tersedia / Kuning Pending ACC / Merah Booked & Countdown)
  function getLiveCourtStatus(db, lapangan) {
    if (lapangan.status !== 'aktif') {
      return { state: 'maintenance', label: 'Dalam Perawatan', booking: null };
    }
    // Prioritas 1: Booking yang sudah terkonfirmasi/ACC (sedang bermain / booked aktif)
    const activeConfirmed = db.bookings.find(
      b => b.id_lapangan === lapangan.id_lapangan && b.status_booking === 'terkonfirmasi'
    );
    if (activeConfirmed) {
      return {
        state: 'booked',
        label: 'BOOKED / SEDANG MAIN',
        booking: activeConfirmed
      };
    }
    // Prioritas 2: Booking yang menunggu pembayaran / menunggu ACC admin
    const activePending = db.bookings.find(
      b => b.id_lapangan === lapangan.id_lapangan && b.status_booking === 'menunggu_bayar'
    );
    if (activePending) {
      return {
        state: 'pending',
        label: 'BOOKED (MENUNGGU ACC)',
        booking: activePending
      };
    }
    // Jika tidak ada booking aktif (atau sudah diselesaikan Admin) -> HIJAU TERSEDIA!
    return {
      state: 'available',
      label: 'TERSEDIA — SIAP DIBOOKING',
      booking: null
    };
  }

  function renderCourtLiveBadgeHtml(statusObj) {
    if (statusObj.state === 'maintenance') {
      return `<div class="live-court-box red"><strong>🚧 Sedang Perawatan</strong><br><small>Lapangan sementara tidak dapat dipesan.</small></div>`;
    }
    if (statusObj.state === 'booked') {
      const b = statusObj.booking;
      const now = Date.now();
      const endAt = b.play_end_at || (now + Number(b.durasi_jam) * 3600 * 1000);
      const rem = endAt - now;
      const isExpired = rem <= 0;
      return `
        <div class="live-court-box red">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>🔴 BOOKED • ${b.nama_tim || b.nama_pelanggan}</strong>
            <span style="font-size:11px;font-weight:700;">${b.durasi_jam} Jam (${formatRangeJam(b.jam_mulai, b.durasi_jam)})</span>
          </div>
          <div class="countdown-pill ${isExpired ? 'expired' : ''}" data-countdown-end="${endAt}">
            ${isExpired ? '⏰ Waktu Habis — Menunggu Konfirmasi Selesai Admin' : '⏱ Sisa Durasi: ' + FB.Store.formatCountdown(rem)}
          </div>
        </div>`;
    }
    if (statusObj.state === 'pending') {
      const b = statusObj.booking;
      return `
        <div class="live-court-box amber">
          <strong>🟡 BOOKED (Menunggu ACC / Bayar)</strong>
          <div style="font-size:12px;margin-top:3px;">Tim: <strong>${b.nama_tim || b.nama_pelanggan}</strong> • ${b.tanggal_main} (${formatRangeJam(b.jam_mulai, b.durasi_jam)})</div>
        </div>`;
    }
    return `
      <div class="live-court-box green">
        <strong>🟢 TERSEDIA — Dapat Dibooking Sekarang</strong>
        <div style="font-size:12px;margin-top:2px;">Lapangan kosong &amp; siap digunakan untuk kick-off.</div>
      </div>`;
  }

  function startCountdownTicker() {
    if (window.__fbTickerStarted) return;
    window.__fbTickerStarted = true;
    setInterval(() => {
      document.querySelectorAll('[data-countdown-end]').forEach(el => {
        const endAt = Number(el.dataset.countdownEnd);
        const rem = endAt - Date.now();
        if (rem <= 0) {
          el.classList.add('expired');
          el.textContent = '⏰ Waktu Habis — Menunggu Konfirmasi Selesai Admin';
        } else {
          el.classList.remove('expired');
          el.textContent = '⏱ Sisa Durasi: ' + FB.Store.formatCountdown(rem);
        }
      });
    }, 1000);
  }

  function cekKetersediaan(db, idLapangan, tanggal, jamMulai, durasiJam) {
    const occ = getOccupiedMap(db, idLapangan, tanggal);
    const start = toHourInt(jamMulai);
    const bentrok = [];
    for (let i = 0; i < Number(durasiJam); i++) {
      const h = start + i;
      if (h > 22) return { ok: false, message: 'Durasi melebihi jam tutup Arena Futsal Pelita (23:00 WIB).' };
      const slot = String(h).padStart(2, '0') + ':00';
      if (occ[slot]) bentrok.push(slot);
    }
    if (bentrok.length) {
      return { ok: false, message: `Jadwal bentrok! Slot jam ${bentrok.join(', ')} sudah dipesan tim lain.` };
    }
    return { ok: true, message: 'Slot tersedia' };
  }

  function hitungRincian(lapangan, durasi, addonIds, voucherKode, tipeBayar) {
    const subtotalLapangan = lapangan.harga_per_jam * Number(durasi);
    const biayaAddon = (addonIds || []).reduce((sum, id) => {
      const item = FB.Store.ADDONS.find(a => a.id === id);
      return sum + (item ? item.harga : 0);
    }, 0);
    const gross = subtotalLapangan + biayaAddon;

    let diskon = 0;
    let voucherValid = null;
    const code = (voucherKode || '').trim().toUpperCase();
    if (code && FB.Store.VOUCHERS[code]) {
      voucherValid = FB.Store.VOUCHERS[code];
      diskon = voucherValid.type === 'percent' ? Math.round(gross * voucherValid.value / 100) : voucherValid.value;
    }

    const totalHarga = Math.max(0, gross - diskon);
    const nominalTagihan = tipeBayar === 'dp' ? Math.round(totalHarga * 0.5) : totalHarga;
    const sisaBayar = Math.max(0, totalHarga - nominalTagihan);
    return { subtotalLapangan, biayaAddon, diskon, totalHarga, nominalTagihan, sisaBayar, voucherValid, code };
  }

  function buatBooking(payload) {
    const db = FB.Store.load();
    const lap = db.lapangan.find(l => l.id_lapangan === Number(payload.id_lapangan));
    if (!lap) return { ok: false, message: 'Lapangan tidak ditemukan.' };
    if (lap.status !== 'aktif') return { ok: false, message: `${lap.nama_lapangan} sedang dalam perawatan.` };
    if (!payload.tanggal_main || !payload.jam_mulai) return { ok: false, message: 'Silakan pilih tanggal main dan jam mulai terlebih dahulu.' };
    if (!payload.nama_pelanggan.trim() || !payload.no_hp.trim()) return { ok: false, message: 'Nama pemesan dan nomor WhatsApp wajib diisi.' };

    const cek = cekKetersediaan(db, lap.id_lapangan, payload.tanggal_main, payload.jam_mulai, payload.durasi_jam);
    if (!cek.ok) return cek;

    const rincian = hitungRincian(lap, payload.durasi_jam, payload.addons, payload.voucher_kode, payload.tipe_bayar);
    const newId = db.bookings.length ? Math.max(...db.bookings.map(b => b.id_booking)) + 1 : 1;
    const seq = String(newId).padStart(3, '0');
    const kode = `FB-${payload.tanggal_main.replaceAll('-', '')}-${seq}`;
    const now = Date.now();

    const bookingBaru = {
      id_booking: newId,
      kode_booking: kode,
      id_user: payload.id_user,
      nama_pelanggan: payload.nama_pelanggan.trim(),
      nama_tim: (payload.nama_tim || payload.nama_pelanggan).trim(),
      no_hp: payload.no_hp.trim(),
      id_lapangan: lap.id_lapangan,
      tanggal_main: payload.tanggal_main,
      jam_mulai: payload.jam_mulai,
      durasi_jam: Number(payload.durasi_jam),
      addons: payload.addons || [],
      biaya_addon: rincian.biayaAddon,
      voucher_kode: rincian.voucherValid ? rincian.code : '',
      diskon: rincian.diskon,
      tipe_bayar: payload.tipe_bayar || 'lunas',
      total_harga: rincian.totalHarga,
      nominal_tagihan: rincian.nominalTagihan,
      sisa_bayar: payload.isWalkIn ? 0 : rincian.sisaBayar,
      status_booking: payload.isWalkIn ? 'terkonfirmasi' : 'menunggu_bayar',
      play_start_at: payload.isWalkIn ? now : null,
      play_end_at: payload.isWalkIn ? now + Number(payload.durasi_jam) * 3600 * 1000 : null,
      created_at: new Date(now).toISOString()
    };

    db.bookings.unshift(bookingBaru);

    if (payload.isWalkIn) {
      const payId = db.pembayaran.length ? Math.max(...db.pembayaran.map(p => p.id_pembayaran)) + 1 : 1;
      db.pembayaran.unshift({
        id_pembayaran: payId,
        id_booking: newId,
        metode_bayar: 'tunai',
        jumlah_bayar: rincian.totalHarga,
        bukti_nama: 'Kasir_WalkIn_Tunai',
        bukti_preview: '',
        status_bayar: 'lunas',
        verified_by: 'Admin Pelita',
        catatan: 'Booking walk-in tunai lunas di kasir'
      });
    }

    FB.Store.save(db);
    return { ok: true, data: bookingBaru, lapangan: lap };
  }

  function batalkanBooking(idBooking) {
    const db = FB.Store.load();
    const b = db.bookings.find(x => x.id_booking === Number(idBooking));
    if (!b) return { ok: false, message: 'Booking tidak ditemukan.' };
    b.status_booking = 'dibatalkan';
    b.play_end_at = null;
    FB.Store.save(db);
    return { ok: true, data: b };
  }

  function selesaikanBooking(idBooking) {
    const db = FB.Store.load();
    const b = db.bookings.find(x => x.id_booking === Number(idBooking));
    if (!b) return { ok: false, message: 'Booking tidak ditemukan.' };
    b.status_booking = 'selesai';
    b.finished_at = new Date().toISOString();
    b.play_end_at = null;
    FB.Store.save(db);
    return { ok: true, data: b };
  }

  FB.BookingModule = {
    HOURS,
    formatRangeJam,
    getOccupiedMap,
    getLiveCourtStatus,
    renderCourtLiveBadgeHtml,
    startCountdownTicker,
    cekKetersediaan,
    hitungRincian,
    buatBooking,
    batalkanBooking,
    selesaikanBooking
  };
})(window.FutsalBook);
