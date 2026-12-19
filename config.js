/* Salinan UJI COBA yang tersambung ke deployment Apps Script versi 1 (19 Des 2026).
   PENTING: pastikan deployment ini milik SALINAN Sheet, bukan Sheet jamaah yang asli.
   Bila tersambung ke Sheet asli, login pengurus dan tombol Simpan di aplikasi uji akan mengubah data asli.
   unitMasjid:true menyalakan layar pilihan unit dan tombol Ganti unit. */
window.APP_CONFIG = {
  api: "https://script.google.com/macros/s/AKfycbyY0xUHatogws6wfCLnSz-7Oo3dERYv73fA6hnszUka9L43_kLx7ZOowwtYGp57J5IakQ/exec",
  unitMasjid: true,
  /* Isi sisi Masjid. Yang dikosongkan tidak ditampilkan.
     kontak: daftar yang muncul di Hubungi pengurus, mis. {j:"Ketua DKM", n:"Nama", hp:"08xx-xxxx-xxxx", u:"Keperluan"}.
     Bila kontak kosong, tombol Hubungi pengurus memakai nomor WhatsApp infaq masjid (Panel pengurus > Infaq masjid). */
  masjid: {
    nama: "Masjid Jami' Al-Ikhlas",
    alamat: "Jl. Serua Raya No. 101 RT 004/002, Kel. Serua, Kec. Bojongsari, Kota Depok 16517",
    pengurus: [
      { j: "Ketua DKM", n: "Syarif Hidayatullah, SE" }
    ],
    kontak: [],
    sejarah: [],
    kegiatan: []
  }
};
