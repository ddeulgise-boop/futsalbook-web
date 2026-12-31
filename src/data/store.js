window.FutsalBook = window.FutsalBook || {};

(function (FB) {
  const DATA_KEY = 'futsalbook_v3_db';
  const SESSION_KEY = 'futsalbook_v3_session';

  function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatRupiah(num) {
    return 'Rp' + Number(num || 0).toLocaleString('id-ID');
  }

  function formatCountdown(msRemaining) {
    if (msRemaining <= 0) return '00:00:00';
    const totalSec = Math.floor(msRemaining / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return [hrs, mins, secs].map(v => String(v).padStart(2, '0')).join(':');
  }

  const VOUCHERS = {
    'PELITA10': { type: 'percent', value: 10, label: 'Diskon 10% Member Pelita' },
    'MALAMSERU': { type: 'flat', value: 15000, label: 'Potongan Rp15.000 Main Malam' }
  };

  const ADDONS = [
    { id: 'rompi', nama: 'Sewa Rompi Tim (10 pcs)', harga: 15000 },
    { id: 'bola', nama: 'Bola Futsal Resmi Pro', harga: 10000 },
    { id: 'air', nama: 'Air Mineral 1 Dus (24 gelas)', harga: 25000 }
  ];

  function createSeed() {
    const today = getTodayISO();
    const compact = today.replaceAll('-', '');
    const now = Date.now();
    // Seed 1: Lapangan A sedang aktif dipakai (sisa ~1 jam 45 menit) biar langsung terlihat timer countdown live!
    const lapAStart = now - 15 * 60 * 1000;
    const lapAEnd = lapAStart + 2 * 60 * 60 * 1000;
    return {
      users: [
        { id_user: 1, nama: 'Admin Pelita', email: 'admin@arenafutsalpelita.id', no_hp: '081200001111', password: 'admin123', role: 'admin', tim: 'Manajemen Arena' },
        { id_user: 2, nama: 'Raka Pratama', email: 'raka@mail.com', no_hp: '081234567890', password: 'user123', role: 'pelanggan', tim: 'Pelita United FC' },
        { id_user: 3, nama: 'Dimas Saputra', email: 'dimas@mail.com', no_hp: '085611223344', password: 'user123', role: 'pelanggan', tim: 'Garuda Karawang FC' }
      ],
      lapangan: [
        {
          id_lapangan: 1,
          nama_lapangan: 'Lapangan A - Sintetis FIFA',
          jenis_lantai: 'Rumput Sintetis Monofilament',
          ukuran: '25m × 15m',
          harga_per_jam: 120000,
          status: 'aktif',
          foto: 'assets/img/lapangan-a.jpg',
          badge: 'Terpopuler'
        },
        {
          id_lapangan: 2,
          nama_lapangan: 'Lapangan B - Vinyl Pro',
          jenis_lantai: 'Vinyl Cushion 6mm Anti-Slip',
          ukuran: '25m × 15m',
          harga_per_jam: 100000,
          status: 'aktif',
          foto: 'assets/img/lapangan-b.jpg',
          badge: 'Favorit Turnamen'
        },
        {
          id_lapangan: 3,
          nama_lapangan: 'Lapangan C - Interlock Sport',
          jenis_lantai: 'Interlock Modular Outdoor-Grade',
          ukuran: '26m × 16m',
          harga_per_jam: 110000,
          status: 'aktif',
          foto: 'assets/img/lapangan-c.jpg',
          badge: 'Standar Liga'
        }
      ],
      bookings: [
        {
          id_booking: 1,
          kode_booking: `FB-${compact}-001`,
          id_user: 2,
          nama_pelanggan: 'Raka Pratama',
          nama_tim: 'Pelita United FC',
          no_hp: '081234567890',
          id_lapangan: 1,
          tanggal_main: today,
          jam_mulai: '19:00',
          durasi_jam: 2,
          addons: ['rompi'],
          biaya_addon: 15000,
          voucher_kode: '',
          diskon: 0,
          tipe_bayar: 'lunas',
          total_harga: 255000,
          nominal_tagihan: 255000,
          sisa_bayar: 0,
          status_booking: 'terkonfirmasi',
          play_start_at: lapAStart,
          play_end_at: lapAEnd,
          created_at: new Date(lapAStart).toISOString()
        },
        {
          id_booking: 2,
          kode_booking: `FB-${compact}-002`,
          id_user: 3,
          nama_pelanggan: 'Dimas Saputra',
          nama_tim: 'Garuda Karawang FC',
          no_hp: '085611223344',
          id_lapangan: 2,
          tanggal_main: today,
          jam_mulai: '20:00',
          durasi_jam: 2,
          addons: [],
          biaya_addon: 0,
          voucher_kode: '',
          diskon: 0,
          tipe_bayar: 'dp',
          total_harga: 200000,
          nominal_tagihan: 100000,
          sisa_bayar: 100000,
          status_booking: 'menunggu_bayar',
          play_start_at: null,
          play_end_at: null,
          created_at: new Date(now - 5 * 60 * 1000).toISOString()
        }
      ],
      pembayaran: [
        {
          id_pembayaran: 1,
          id_booking: 1,
          metode_bayar: 'qris',
          jumlah_bayar: 255000,
          bukti_nama: 'bukti_qris_pelita001.jpg',
          bukti_preview: '',
          status_bayar: 'lunas',
          verified_by: 'Admin Pelita',
          catatan: 'Lunas terverifikasi'
        },
        {
          id_pembayaran: 2,
          id_booking: 2,
          metode_bayar: 'transfer_bank',
          jumlah_bayar: 100000,
          bukti_nama: 'bukti_dp_bca_dimas002.jpg',
          bukti_preview: '',
          status_bayar: 'menunggu_verifikasi',
          verified_by: null,
          catatan: 'DP 50% via Transfer BCA'
        }
      ]
    };
  }

  FB.Store = {
    DATA_KEY,
    VOUCHERS,
    ADDONS,
    getTodayISO,
    formatRupiah,
    formatCountdown,
    load() {
      try {
        const raw = localStorage.getItem(DATA_KEY);
        if (!raw) {
          const seed = createSeed();
          this.save(seed);
          return seed;
        }
        return JSON.parse(raw);
      } catch (e) {
        return createSeed();
      }
    },
    save(db) {
      localStorage.setItem(DATA_KEY, JSON.stringify(db));
    },
    reset() {
      const seed = createSeed();
      this.save(seed);
      return seed;
    },
    getSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    setSession(user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    },
    clearSession() {
      localStorage.removeItem(SESSION_KEY);
    }
  };
})(window.FutsalBook);
