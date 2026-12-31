window.FutsalBook = window.FutsalBook || {};

(function (FB) {
  const DATA_KEY = 'futsalbook_v3_db';
  const SESSION_KEY = 'futsalbook_v3_session';

  // Konfigurasi Database Online Supabase (PostgreSQL)
  const SUPABASE_URL = 'https://rdipscexawcrfvmjrurv.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_AIkfeqWZLtxZ1_xG3pEMxw_dEheHsp4';

  const TABLE_META = {
    users: {
      pk: 'id_user',
      cols: ['id_user', 'nama', 'email', 'no_hp', 'password', 'role', 'tim']
    },
    lapangan: {
      pk: 'id_lapangan',
      cols: ['id_lapangan', 'nama_lapangan', 'jenis_lantai', 'ukuran', 'harga_per_jam', 'status', 'foto', 'badge']
    },
    bookings: {
      pk: 'id_booking',
      cols: [
        'id_booking', 'kode_booking', 'id_user', 'nama_pelanggan', 'nama_tim',
        'no_hp', 'id_lapangan', 'tanggal_main', 'jam_mulai', 'durasi_jam',
        'addons', 'biaya_addon', 'voucher_kode', 'diskon', 'tipe_bayar',
        'total_harga', 'nominal_tagihan', 'sisa_bayar', 'status_booking',
        'play_start_at', 'play_end_at', 'created_at'
      ]
    },
    pembayaran: {
      pk: 'id_pembayaran',
      cols: [
        'id_pembayaran', 'id_booking', 'metode_bayar', 'jumlah_bayar',
        'bukti_nama', 'bukti_preview', 'status_bayar', 'verified_by', 'catatan'
      ]
    }
  };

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

  // --- Helper Sinkronisasi REST API Supabase ---
  function sbHeaders(extra) {
    const h = Object.assign({ apikey: SUPABASE_KEY }, extra || {});
    if (SUPABASE_KEY.startsWith('eyJ')) {
      h['Authorization'] = 'Bearer ' + SUPABASE_KEY;
    }
    return h;
  }

  function sbRequestSync(method, path, body, extraHeaders) {
    const xhr = new XMLHttpRequest();
    xhr.open(method, SUPABASE_URL + '/rest/v1/' + path, false);
    const headers = sbHeaders(extraHeaders);
    Object.keys(headers).forEach(k => xhr.setRequestHeader(k, headers[k]));
    xhr.send(body !== undefined ? JSON.stringify(body) : null);
    if (xhr.status >= 200 && xhr.status < 300) {
      return xhr.responseText ? JSON.parse(xhr.responseText) : null;
    }
    throw new Error(`Supabase HTTP ${xhr.status}: ${xhr.responseText}`);
  }

  function toRow(table, item, validUserIds) {
    const meta = TABLE_META[table];
    const row = {};
    const extra = {};
    const colSet = new Set(meta.cols);

    Object.keys(item || {}).forEach(k => {
      if (colSet.has(k)) {
        row[k] = item[k];
      } else {
        extra[k] = item[k];
      }
    });

    if (table === 'bookings') {
      if (!row.id_user || (validUserIds && !validUserIds.has(Number(row.id_user)))) {
        row.id_user = null;
      }
      row.addons = Array.isArray(row.addons) ? row.addons : [];
      row.play_start_at = row.play_start_at ? Number(row.play_start_at) : null;
      row.play_end_at = row.play_end_at ? Number(row.play_end_at) : null;
      row.durasi_jam = Number(row.durasi_jam || 1);
      row.biaya_addon = Number(row.biaya_addon || 0);
      row.diskon = Number(row.diskon || 0);
      row.total_harga = Number(row.total_harga || 0);
      row.nominal_tagihan = Number(row.nominal_tagihan || 0);
      row.sisa_bayar = Number(row.sisa_bayar || 0);
    }

    if (table === 'pembayaran') {
      row.jumlah_bayar = Number(row.jumlah_bayar || 0);
      if (typeof row.bukti_preview === 'string' && row.bukti_preview.length > 1500000) {
        row.bukti_preview = '';
      }
    }

    if (table === 'lapangan') {
      row.harga_per_jam = Number(row.harga_per_jam || 0);
    }

    row.extra = extra;
    return row;
  }

  function fromRow(table, row) {
    const obj = Object.assign({}, row && row.extra ? row.extra : {});
    const cols = TABLE_META[table].cols;
    cols.forEach(c => {
      if (row[c] !== undefined) obj[c] = row[c];
    });
    if (table === 'bookings') {
      if (!Array.isArray(obj.addons)) obj.addons = [];
      if (obj.play_start_at !== null && obj.play_start_at !== undefined) {
        obj.play_start_at = Number(obj.play_start_at);
      }
      if (obj.play_end_at !== null && obj.play_end_at !== undefined) {
        obj.play_end_at = Number(obj.play_end_at);
      }
    }
    return obj;
  }

  let syncedSnapshot = { users: {}, lapangan: {}, bookings: {}, pembayaran: {} };
  let isHydrated = false;

  function updateSnapshot(db) {
    const next = { users: {}, lapangan: {}, bookings: {}, pembayaran: {} };
    ['users', 'lapangan', 'bookings', 'pembayaran'].forEach(t => {
      const pk = TABLE_META[t].pk;
      (db[t] || []).forEach(item => {
        next[t][String(item[pk])] = JSON.stringify(item);
      });
    });
    syncedSnapshot = next;
  }

  function pullFromSupabaseSync() {
    try {
      const users = (sbRequestSync('GET', 'users?select=*&order=id_user.asc') || []).map(r => fromRow('users', r));
      const lapangan = (sbRequestSync('GET', 'lapangan?select=*&order=id_lapangan.asc') || []).map(r => fromRow('lapangan', r));
      const bookings = (sbRequestSync('GET', 'bookings?select=*&order=id_booking.asc') || []).map(r => fromRow('bookings', r));
      const pembayaran = (sbRequestSync('GET', 'pembayaran?select=*&order=id_pembayaran.asc') || []).map(r => fromRow('pembayaran', r));

      let db;
      if (users.length === 0 || lapangan.length === 0) {
        db = createSeed();
        pushAllToSupabaseSync(db, true);
      } else if (bookings.length === 0 && pembayaran.length === 0 && !localStorage.getItem('futsalbook_seeded_once')) {
        const seed = createSeed();
        db = { users, lapangan, bookings: seed.bookings, pembayaran: seed.pembayaran };
        localStorage.setItem('futsalbook_seeded_once', '1');
        pushAllToSupabaseSync(db, false);
      } else {
        db = { users, lapangan, bookings, pembayaran };
      }

      localStorage.setItem(DATA_KEY, JSON.stringify(db));
      updateSnapshot(db);
      isHydrated = true;
      console.info('[FutsalBook] Terhubung ke database Supabase PostgreSQL.');
      return db;
    } catch (err) {
      console.warn('[FutsalBook] Gagal tarik dari Supabase, fallback ke localStorage:', err.message);
      isHydrated = true;
      return null;
    }
  }

  function pushAllToSupabaseSync(db, clearFirst) {
    try {
      if (clearFirst) {
        sbRequestSync('DELETE', 'pembayaran?id_pembayaran=gt.0');
        sbRequestSync('DELETE', 'bookings?id_booking=gt.0');
        sbRequestSync('DELETE', 'lapangan?id_lapangan=gt.0');
        sbRequestSync('DELETE', 'users?id_user=gt.0');
      }
      const validUserIds = new Set((db.users || []).map(u => Number(u.id_user)));
      ['users', 'lapangan', 'bookings', 'pembayaran'].forEach(t => {
        const rows = (db[t] || []).map(item => toRow(t, item, validUserIds));
        if (rows.length > 0) {
          sbRequestSync(
            'POST',
            `${t}?on_conflict=${TABLE_META[t].pk}`,
            rows,
            { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
          );
        }
      });
      updateSnapshot(db);
    } catch (err) {
      console.warn('[FutsalBook] Gagal push penuh ke Supabase:', err.message);
    }
  }

  function pushDiffToSupabaseSync(db) {
    try {
      const validUserIds = new Set((db.users || []).map(u => Number(u.id_user)));

      // 1. Upsert hanya baris baru / berubah (urutan aman FK)
      ['users', 'lapangan', 'bookings', 'pembayaran'].forEach(t => {
        const pk = TABLE_META[t].pk;
        const prevMap = syncedSnapshot[t] || {};
        const changed = (db[t] || []).filter(item => prevMap[String(item[pk])] !== JSON.stringify(item));
        if (changed.length > 0) {
          const rows = changed.map(item => toRow(t, item, validUserIds));
          sbRequestSync(
            'POST',
            `${t}?on_conflict=${pk}`,
            rows,
            { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
          );
        }
      });

      // 2. Hapus baris yang dihapus di UI (urutan terbalik aman FK)
      ['pembayaran', 'bookings', 'lapangan', 'users'].forEach(t => {
        const pk = TABLE_META[t].pk;
        const prevIds = Object.keys(syncedSnapshot[t] || {});
        const currSet = new Set((db[t] || []).map(item => String(item[pk])));
        const removed = prevIds.filter(id => !currSet.has(id));
        if (removed.length > 0) {
          sbRequestSync('DELETE', `${t}?${pk}=in.(${removed.join(',')})`);
        }
      });

      updateSnapshot(db);
    } catch (err) {
      console.warn('[FutsalBook] Gagal sinkron perubahan ke Supabase:', err.message);
    }
  }

  // Polling ringan tiap 6 detik agar perubahan dari HP/device lain otomatis muncul
  async function pullFromSupabaseAsync() {
    try {
      const opts = { headers: sbHeaders() };
      const [uRes, lRes, bRes, pRes] = await Promise.all([
        fetch(SUPABASE_URL + '/rest/v1/users?select=*&order=id_user.asc', opts),
        fetch(SUPABASE_URL + '/rest/v1/lapangan?select=*&order=id_lapangan.asc', opts),
        fetch(SUPABASE_URL + '/rest/v1/bookings?select=*&order=id_booking.asc', opts),
        fetch(SUPABASE_URL + '/rest/v1/pembayaran?select=*&order=id_pembayaran.asc', opts)
      ]);
      if (!uRes.ok || !lRes.ok || !bRes.ok || !pRes.ok) return;

      const db = {
        users: (await uRes.json()).map(r => fromRow('users', r)),
        lapangan: (await lRes.json()).map(r => fromRow('lapangan', r)),
        bookings: (await bRes.json()).map(r => fromRow('bookings', r)),
        pembayaran: (await pRes.json()).map(r => fromRow('pembayaran', r))
      };

      const nextStr = JSON.stringify(db);
      const currStr = localStorage.getItem(DATA_KEY);
      if (nextStr !== currStr) {
        localStorage.setItem(DATA_KEY, nextStr);
        updateSnapshot(db);
        window.dispatchEvent(new StorageEvent('storage', { key: DATA_KEY, newValue: nextStr }));
      }
    } catch (e) {
      // Abaikan jika koneksi sesaat putus
    }
  }

  // Tarik data terbaru dari Supabase saat halaman dibuka
  pullFromSupabaseSync();
  setInterval(pullFromSupabaseAsync, 6000);

  FB.Store = {
    DATA_KEY,
    VOUCHERS,
    ADDONS,
    SUPABASE_URL,
    getTodayISO,
    formatRupiah,
    formatCountdown,
    syncNow: pullFromSupabaseAsync,
    load() {
      if (!isHydrated) {
        const fresh = pullFromSupabaseSync();
        if (fresh) return fresh;
      }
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
      pushDiffToSupabaseSync(db);
    },
    reset() {
      const seed = createSeed();
      localStorage.setItem(DATA_KEY, JSON.stringify(seed));
      pushAllToSupabaseSync(seed, true);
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
