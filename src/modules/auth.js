window.FutsalBook = window.FutsalBook || {};

(function (FB) {
  FB.Auth = {
    login(email, password, requiredRole) {
      const db = FB.Store.load();
      const user = db.users.find(
        u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
      );
      if (!user) {
        return { ok: false, message: 'Email atau password salah. Periksa kembali kredensial Anda.' };
      }
      if (requiredRole && user.role !== requiredRole) {
        if (requiredRole === 'admin') {
          return { ok: false, message: 'Akses ditolak! Akun ini bukan akun Admin/Pengelola Lapangan.' };
        }
        return { ok: false, message: 'Akun Admin harap masuk melalui Portal Pengelola di halaman login admin.' };
      }
      FB.Store.setSession(user);
      return { ok: true, user };
    },

    register({ nama, tim, email, no_hp, password }) {
      const db = FB.Store.load();
      if (!nama.trim() || !email.trim() || !no_hp.trim() || !password) {
        return { ok: false, message: 'Semua kolom wajib diisi.' };
      }
      if (password.length < 6) {
        return { ok: false, message: 'Password minimal terdiri dari 6 karakter.' };
      }
      const exists = db.users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        return { ok: false, message: 'Email tersebut sudah terdaftar. Silakan login.' };
      }
      const newId = db.users.length ? Math.max(...db.users.map(u => u.id_user)) + 1 : 1;
      const newUser = {
        id_user: newId,
        nama: nama.trim(),
        tim: tim.trim() || 'Tim Pribadi',
        email: email.trim().toLowerCase(),
        no_hp: no_hp.trim(),
        password,
        role: 'pelanggan'
      };
      db.users.push(newUser);
      FB.Store.save(db);
      FB.Store.setSession(newUser);
      return { ok: true, user: newUser };
    },

    logout(redirectUrl = 'index.html') {
      FB.Store.clearSession();
      window.location.href = redirectUrl;
    },

    requireRole(role, redirectUrl) {
      const user = FB.Store.getSession();
      if (!user || user.role !== role) {
        window.location.href = redirectUrl;
        return null;
      }
      return user;
    }
  };
})(window.FutsalBook);
