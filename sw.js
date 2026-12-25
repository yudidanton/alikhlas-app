/* Service worker salinan UJI COBA Masjid Jami' Al-Ikhlas (turunan MT. Al-Istiqomah).
   Awalan cache diganti menjadi "uji-" agar tidak bertabrakan dengan aplikasi asli bila keduanya
   berada di alamat dasar github.io yang sama.
   - Halaman & berkas aplikasi: coba jaringan dulu, jatuh ke salinan tersimpan saat offline.
   - Cache disimpan per alamat tanpa parameter (?v=, ?dev=, ?buka=), jadi tidak menumpuk.
   - API (jadwal shalat, Apps Script) dan situs lain: tidak disentuh, aplikasi punya cache sendiri.
   Naikkan VERSI bila mengubah daftar INTI. */
const VERSI = "v22";
const GAMBAR = ["infaq", "zakat", "qurban", "layanan", "donasi", "donatur", "mitra"].map(n => "kepala-" + n + ".webp");
const NAMA = "uji-" + VERSI;
const INTI = [
  "./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-192.png", "icon-maskable-512.png", "apple-touch-icon.png",
  "fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  "fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2",
  "data/tahlil.js", "data/doa.js", "zakat.js", "loket.html", "loket.js", "config.js", "loket-bayar.js", "qrisbcas.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(NAMA).then(c => c.addAll(INTI).then(() => Promise.all(GAMBAR.map(g => c.add(g).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith("uji-") && k !== NAMA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;

  const kunci = u.origin + u.pathname; /* tanpa query */

  e.respondWith(
    fetch(r, { cache: "no-cache" }).then(res => /* selalu periksa versi terbaru ke server */ {
      if (res.ok) {
        const salin = res.clone();
        caches.open(NAMA).then(c => c.put(kunci, salin));
      }
      return res;
    }).catch(() => caches.match(kunci).then(hit => hit || caches.match("./")))
  );
});
