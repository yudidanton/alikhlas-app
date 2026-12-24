/* Pencatatan zakat untuk petugas (Panel pengurus). Pasangan backend: Zakat.gs.
   Data transaksi hanya ada di memori halaman: tidak disimpan di perangkat dan hilang saat keluar. Server tetap memeriksa peran. */
(function(){
"use strict";
var DANA={fitrah:"Zakat fitrah",mal:"Zakat mal",penghasilan:"Zakat penghasilan",fidyah:"Fidyah"},
    ASNAF={fakir:"Fakir",miskin:"Miskin",amil:"Amil",muallaf:"Muallaf",riqab:"Riqab",gharim:"Gharim",fisabilillah:"Fisabilillah",ibnusabil:"Ibnu sabil"},
    METODE={langsung:"Diterima langsung",transfer:"Transfer",qris:"QRIS"},
    JENIS={terima:"Penerimaan",salur:"Penyaluran",sesuai:"Konversi/penyesuaian"};
var Z;
function kosongkan(){Z={v:"beranda",ringkas:null,draf:{},jenis:"terima",daftar:null,koreksi:null,urut:0}}
kosongkan();

/* ---------- peran ---------- */
function punya(){var p=ADM.peran,a=arguments;if(!Array.isArray(p)||p.indexOf("super")>=0)return true;for(var i=0;i<a.length;i++)if(p.indexOf(a[i])>=0)return true;return false}
function petugas(){return punya("zk_terima","zk_salur","zk_kelola","zk_sah")}

/* ---------- bantuan tampilan ---------- */
function x(v){return esc(v==null?"":v)}
function angka(n){return (Number(n)||0).toLocaleString("id-ID",{maximumFractionDigits:2})}
function uang(n){n=Number(n)||0;return (n<0?"-":"")+rp(Math.abs(n))}
function tanpaBeras(d){return d==="mal"||d==="penghasilan"}
function satuan(){return (Z.ringkas&&Z.ringkas.periode&&Z.ringkas.periode.satuan_beras)||""}
function terbuka(){var p=Z.ringkas&&Z.ringkas.periode;return !!p&&p.status==="terbuka"}
function idBaru(){try{return crypto.randomUUID()}catch(e){return "zk-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12)}}
function baris(l,v){return '<div class="bs-wl"><span>'+l+'</span><b>'+v+'</b></div>'}
function tombol(id,teks,kelas){return '<button type="button" class="btn2 '+(kelas||"sec")+'" id="'+id+'" style="width:100%;margin-top:10px">'+teks+'</button>'}
function isian(id,label,val,attr){return '<label class="lb" for="'+id+'" style="margin-top:14px">'+label+'</label><input class="fld" id="'+id+'" value="'+x(val)+'" '+(attr||'maxlength="80"')+'>'}
function pilih(id,label,val,opsi){return '<label class="lb" for="'+id+'" style="margin-top:14px">'+label+'</label><select class="fld" id="'+id+'">'+Object.keys(opsi).map(function(k){return '<option value="'+x(k)+'"'+(k===val?" selected":"")+'>'+x(opsi[k])+'</option>'}).join("")+'</select>'}
var UANG='inputmode="numeric" maxlength="15" placeholder="0"',DES='inputmode="decimal" maxlength="9" placeholder="0"',BULAT='inputmode="numeric" maxlength="6"',TGL='type="date"';

/* ---------- kerangka halaman ---------- */
function layar(b,isi){b.innerHTML=(Z.v==="beranda"?admAtas("menu","Panel pengurus"):'<button type="button" class="adm-top" id="zk-balik">'+I(IC.kiri)+'Pencatatan zakat</button>')+isi;
  admIkat(b);var k=$("zk-balik");if(k)k.onclick=function(){buka("beranda")}}
function buka(v){Z.v=v;$("pg-login").scrollTop=0;admRender()}
function galat(e){if(e&&e.kode==="belum_masuk"){say("Sesi berakhir. Silakan masuk lagi.");admRender();return}say((e&&e.pesan)||"Terjadi kesalahan")}
/* ambil data dari server; jawaban yang datang setelah petugas pindah halaman diabaikan */
function muat(b,aksi,data,lanjut){var u=++Z.urut;layar(b,KOSONG("Memuat data…"));
  api(aksi,data).then(function(j){if(u===Z.urut&&ADM.view==="zk")lanjut(j)}).catch(function(e){if(u!==Z.urut||ADM.view!=="zk")return;galat(e);
    if(ADM.tok){layar(b,KOSONG(x((e&&e.pesan)||"Gagal memuat."))+tombol("zk-ulang","Coba lagi"));$("zk-ulang").onclick=function(){admRender()}}})}

/* ---------- beranda ---------- */
function beranda(b){muat(b,"zkRingkas",{},function(j){Z.ringkas=j;var p=j.periode,isi="";
  if(!p)isi='<div class="pc"><h3>Belum ada periode zakat</h3><p class="note2" style="text-align:left">Pengelola perlu membuka periode sebelum transaksi bisa dicatat.</p></div>';
  else{isi='<div class="pc">'+baris("Periode",x(p.tahun_h)+" H / "+x(p.tahun_m)+" M")+baris("Status",p.status==="terbuka"?"Terbuka":"Ditutup")+baris("Satuan beras",x(p.satuan_beras))+'</div>';
    if(j.dana)Object.keys(DANA).forEach(function(d){var s=j.dana[d];if(!s)return;
      isi+='<div class="pc" style="margin-top:12px"><h3>'+DANA[d]+'</h3>'+baris("Saldo uang",uang(s.saldo.uang))+(tanpaBeras(d)?"":baris("Saldo beras",angka(s.saldo.beras)+" "+x(p.satuan_beras)))+'</div>'})}
  if(terbuka()&&punya("zk_terima","zk_kelola"))isi+=tombol("zk-terima","Catat penerimaan","pri");
  if(punya("zk_terima","zk_kelola"))isi+='<a class="btn2 sec" href="loket.html" style="width:100%;margin-top:10px">Buka loket (cetak kuitansi)</a>';
  if(terbuka()&&punya("zk_salur","zk_kelola"))isi+=tombol("zk-salur","Catat penyaluran","pri");
  if(p)isi+=tombol("zk-riwayat","Riwayat transaksi");
  if(terbuka()&&punya("zk_kelola"))isi+=tombol("zk-sesuai","Konversi beras / penyesuaian saldo");
  if(j.dana&&p)isi+=tombol("zk-maklumat","Maklumat Idulfitri");
  if(punya("zk_kelola"))isi+=tombol("zk-atur","Pengaturan zakat")+tombol("zk-periode",terbuka()?"Tutup periode":"Buka periode baru");
  layar(b,isi);
  ["terima","salur","riwayat","sesuai","maklumat","atur","periode"].forEach(function(v){var k=$("zk-"+v);if(k)k.onclick=function(){if(v==="riwayat")Z.daftar=null;buka(v)}})})}

/* ---------- formulir transaksi (dipakai juga untuk pengganti saat koreksi) ---------- */
function medan(jenis,f){
  var fitrahDulu=f.dana||"fitrah",h=pilih("zf-dana","Jenis dana",fitrahDulu,DANA);
  if(jenis==="terima")h+='<div id="zf-jiwaBox">'+isian("zf-jiwa","Jumlah jiwa",f.jiwa,BULAT)+'<p class="note2" id="zf-saran" style="text-align:left"></p></div>'+isian("zf-nama_muzaki","Nama muzaki (boleh kosong)",f.nama_muzaki)+pilih("zf-metode","Cara penerimaan",f.metode||"langsung",METODE)+(Z.ringkas.fiturInfaq?isian("zf-infaq","Infaq tambahan (Rp, boleh kosong)",f.infaq||"",UANG):"");
  if(jenis==="salur")h+=pilih("zf-asnaf","Golongan asnaf",f.asnaf||"",Object.assign({"":"Pilih asnaf"},ASNAF))+isian("zf-jumlah_penerima","Jumlah penerima",f.jumlah_penerima,BULAT)+'<p class="note2" id="zf-saldo" style="text-align:left"></p>';
  h+=isian("zf-uang","Uang (Rp)",f.uang||"",UANG)+'<div id="zf-berasBox">'+isian("zf-beras","Beras ("+x(satuan())+")",f.beras||"",DES)+'</div>';
  h+=isian("zf-barang","Barang lain (boleh kosong)",f.barang,'maxlength="200"')+isian("zf-bukti","Nomor bukti atau kuitansi (boleh kosong)",f.bukti)+isian("zf-keterangan","Keterangan (boleh kosong)",f.keterangan,'maxlength="300"')+isian("zf-tanggal","Tanggal (kosong = hari ini)",f.tanggal,TGL);
  return h}
function baca(f){Array.prototype.forEach.call($("pb-login").querySelectorAll("[id^='zf-']"),function(e){if(/^(INPUT|SELECT)$/.test(e.tagName))f[e.id.slice(3)]=e.value.trim()})}
function ikatMedan(jenis,f){
  function segar(){baca(f);
    var bb=$("zf-berasBox");if(bb)bb.hidden=tanpaBeras(f.dana);
    var jb=$("zf-jiwaBox");if(jb){jb.hidden=f.dana!=="fitrah";var p=Z.ringkas.periode,n=+f.jiwa,s=[];
      if(n>0&&p.uang_per_jiwa)s.push(rp(n*p.uang_per_jiwa));if(n>0&&p.beras_per_jiwa)s.push(angka(n*p.beras_per_jiwa)+" "+satuan());
      $("zf-saran").textContent=s.length?"Besaran untuk "+n+" jiwa: "+s.join(" atau "):""}
    var sd=$("zf-saldo");if(sd){var d=Z.ringkas.dana&&Z.ringkas.dana[f.dana];sd.textContent=d?"Saldo "+DANA[f.dana].toLowerCase()+": "+uang(d.saldo.uang)+(tanpaBeras(f.dana)?"":" dan "+angka(d.saldo.beras)+" "+satuan()):""}}
  Array.prototype.forEach.call($("pb-login").querySelectorAll("[id^='zf-']"),function(e){e.addEventListener("input",segar)});segar()}
function kirimIsi(f){var o=Object.assign({},f);o.satuan_beras=satuan();if(tanpaBeras(o.dana))o.beras="";return o}
function ringkasIsi(jenis,f){var s=[DANA[f.dana]];
  if(f.uang)s.push("Uang: Rp "+f.uang);if(f.beras&&!tanpaBeras(f.dana))s.push("Beras: "+f.beras+" "+satuan());if(f.barang)s.push("Barang: "+f.barang);if(jenis==="terima"&&f.infaq)s.push("Infaq: Rp "+f.infaq);
  if(jenis==="terima"&&f.dana==="fitrah")s.push("Jiwa: "+(f.jiwa||"-"));if(jenis==="salur")s.push("Asnaf: "+(ASNAF[f.asnaf]||"-")+", penerima: "+(f.jumlah_penerima||"-"));
  return s.join("\n")}

function formCatat(b,jenis){
  if(!Z.ringkas||!terbuka()){Z.v="beranda";beranda(b);return}
  var f=Z.draf[jenis]||(Z.draf[jenis]={id_klien:idBaru()});
  layar(b,'<div class="pc"><h3>Catat '+JENIS[jenis].toLowerCase()+'</h3>'+medan(jenis,f)+'</div>'+tombol("zk-simpan","Simpan","pri"));
  ikatMedan(jenis,f);
  $("zk-simpan").onclick=function(){baca(f);
    if(!confirm("Simpan "+JENIS[jenis].toLowerCase()+" ini?\n\n"+ringkasIsi(jenis,f)))return;
    admJalan($("zk-simpan"),"Menyimpan…",async function(){try{
      var j=await api(jenis==="terima"?"zkTerima":"zkSalur",kirimIsi(f));
      delete Z.draf[jenis];
      if(j.duplikat)alert("Isian ini sudah tercatat sebelumnya sebagai "+j.nomor+". Periksa Riwayat. Bila isinya berbeda dengan yang dimaksud, minta pengelola mengoreksinya.");
      else alert("Tercatat dengan nomor "+j.nomor);
      if(jenis==="salur")buka("beranda");else admRender()   /* penerimaan: langsung siap untuk muzaki berikutnya */
    }catch(e){galat(e);if(e.kode==="jaringan")alert("Sambungan terputus. Jangan isi ulang dari awal. Tekan Simpan lagi; transaksi tidak akan tercatat dua kali.")}})}}

/* ---------- riwayat dan koreksi ---------- */
function riwayat(b){muat(b,"zkRiwayat",{jenis:Z.jenis},function(j){Z.daftar=j.daftar;
  var h='<div class="mm-sub" role="group" aria-label="Jenis transaksi">'+Object.keys(JENIS).map(function(k){return '<button type="button" data-zj="'+k+'" aria-selected="'+(Z.jenis===k)+'">'+(k==="sesuai"?"Penyesuaian":JENIS[k])+'</button>'}).join("")+'</div>';
  h+=j.daftar.length?j.daftar.map(function(r,i){var isi=[];
    if(Number(r.uang))isi.push(uang(r.uang));if(Number(r.beras))isi.push(angka(r.beras)+" "+x(satuan())+" beras");if(r.barang)isi.push(x(r.barang));if(Number(r.infaq))isi.push("infaq "+uang(r.infaq));
    var ket=[DANA[r.dana]||x(r.dana),x(r.tanggal)];
    if(r.jiwa)ket.push(x(r.jiwa)+" jiwa");if(r.nama_muzaki)ket.push(x(r.nama_muzaki));if(r.asnaf)ket.push((ASNAF[r.asnaf]||x(r.asnaf))+", "+x(r.jumlah_penerima)+" penerima");
    if(r.jenis)ket.push(x(r.jenis)+": "+x(r.alasan));if(r.ganti_dari)ket.push("pengganti "+x(r.ganti_dari));if(r.bukti)ket.push("bukti "+x(r.bukti));ket.push("oleh "+x(r.petugas));
    return '<div class="pc adm-it" style="margin-top:10px'+(r.status==="batal"?";opacity:.55":"")+'"><div class="at"><small>'+x(r.nomor)+(r.status==="batal"?" · DIBATALKAN":"")+'</small><b>'+isi.join(" + ")+'</b><small>'+ket.join(" · ")+'</small></div>'+
      (r.status!=="batal"&&terbuka()&&punya("zk_kelola")?'<div class="adm-act"><button type="button" class="dng" data-zkor="'+i+'">Koreksi</button></div>':'')+'</div>'}).join(""):KOSONG("Belum ada transaksi.");
  if(!punya("zk_kelola","zk_sah"))h+='<p class="note2">Hanya transaksi yang Anda catat sendiri.</p>';
  layar(b,h);
  b.querySelectorAll("[data-zj]").forEach(function(k){k.onclick=function(){Z.jenis=k.dataset.zj;admRender()}});
  b.querySelectorAll("[data-zkor]").forEach(function(k){k.onclick=function(){var r=Z.daftar[+k.dataset.zkor],f={};
    ["dana","uang","beras","barang","bukti","keterangan","tanggal","jiwa","nama_muzaki","metode","infaq","asnaf","jumlah_penerima"].forEach(function(n){if(r[n]!==undefined&&r[n]!=="")f[n]=String(r[n])});
    Z.koreksi={nomor:r.nomor,jenis:Z.jenis,f:f,alasan:""};buka("koreksi")}})})}
function koreksi(b){var k=Z.koreksi;if(!k){Z.v="beranda";beranda(b);return}
  var bisaGanti=k.jenis!=="sesuai";
  layar(b,'<div class="pc"><h3>Koreksi '+x(k.nomor)+'</h3><p class="note2" style="text-align:left">Catatan lama tidak dihapus, hanya ditandai batal.</p>'+isian("zk-alasan","Alasan koreksi (wajib)",k.alasan,'maxlength="300"')+'</div>'+
    (bisaGanti?'<div class="pc" style="margin-top:12px"><h3>Data yang benar</h3>'+medan(k.jenis,k.f)+'</div>'+tombol("zk-ganti","Batalkan yang lama dan simpan yang benar","pri"):'')+
    tombol("zk-batal","Batalkan saja, tanpa pengganti"));
  if(bisaGanti)ikatMedan(k.jenis,k.f);
  function kirim(btn,pengganti){k.alasan=$("zk-alasan").value.trim();if(!k.alasan){say("Isi alasan koreksi");return}
    if(!confirm(pengganti?"Ganti "+k.nomor+" dengan:\n\n"+ringkasIsi(k.jenis,k.f):"Batalkan "+k.nomor+" tanpa pengganti?"))return;
    var d={nomor:k.nomor,alasan:k.alasan};if(pengganti)d.pengganti=kirimIsi(k.f);
    admJalan(btn,"Menyimpan…",async function(){try{var j=await api("zkKoreksi",d);Z.koreksi=null;say(j.pengganti?"Diganti dengan "+j.pengganti:"Dibatalkan");buka("riwayat")}
      catch(e){galat(e);if(e.kode==="jaringan"||e.kode==="usang")alert("Periksa Riwayat dulu untuk memastikan koreksi sudah masuk atau belum, sebelum mengulang.")}})}
  if(bisaGanti)$("zk-ganti").onclick=function(){baca(k.f);kirim($("zk-ganti"),true)};
  $("zk-batal").onclick=function(){kirim($("zk-batal"),false)}}

/* ---------- konversi dan penyesuaian ---------- */
function sesuai(b){if(!Z.ringkas||!terbuka()){Z.v="beranda";beranda(b);return}
  var f=Z.draf.sesuai||(Z.draf.sesuai={id_klien:idBaru()});
  layar(b,'<div class="pc"><h3>Konversi atau penyesuaian</h3>'+pilih("zf-jenis","Jenis",f.jenis||"konversi",{konversi:"Uang dibelikan beras",penyesuaian:"Penyesuaian saldo"})+pilih("zf-dana","Jenis dana",f.dana||"fitrah",DANA)+
    '<div id="zf-arahBox">'+pilih("zf-arah","Arah",f.arah||"kurang",{kurang:"Kurangi saldo",tambah:"Tambah saldo"})+'</div>'+isian("zf-uang","Uang (Rp)",f.uang,UANG)+'<div id="zf-berasBox">'+isian("zf-beras","Beras ("+x(satuan())+")",f.beras,DES)+'</div>'+
    isian("zf-alasan","Alasan (wajib)",f.alasan,'maxlength="300"')+isian("zf-bukti","Nomor bukti",f.bukti)+isian("zf-tanggal","Tanggal (kosong = hari ini)",f.tanggal,TGL)+'</div>'+tombol("zk-simpan","Simpan","pri"));
  function segar(){baca(f);$("zf-arahBox").hidden=f.jenis==="konversi";$("zf-berasBox").hidden=tanpaBeras(f.dana)}
  b.querySelectorAll("[id^='zf-']").forEach(function(e){e.addEventListener("input",segar)});segar();
  $("zk-simpan").onclick=function(){baca(f);
    if(!confirm((f.jenis==="konversi"?"Catat pembelian beras":"Catat penyesuaian ("+(f.arah==="kurang"?"kurangi":"tambah")+")")+"?\n\n"+DANA[f.dana]+"\nUang: Rp "+(f.uang||0)+"\nBeras: "+(tanpaBeras(f.dana)?0:f.beras||0)+" "+satuan()))return;
    admJalan($("zk-simpan"),"Menyimpan…",async function(){try{var j=await api("zkSesuaikan",kirimIsi(f));delete Z.draf.sesuai;say("Tercatat "+j.nomor);buka("beranda")}catch(e){galat(e)}})}}

/* ---------- periode ---------- */
function periode(b){var p=Z.ringkas&&Z.ringkas.periode;
  if(terbuka()){
    layar(b,'<div class="pc"><h3>Tutup periode '+x(p.tahun_h)+' H</h3><p class="note2" style="text-align:left">Setelah ditutup, transaksi periode ini tidak bisa ditambah atau dikoreksi. Aplikasi belum bisa membukanya kembali.</p>'+tombol("zk-tutup","Tutup periode")+'</div>');
    $("zk-tutup").onclick=function(){if(!confirm("Tutup periode "+p.tahun_h+" H? Tindakan ini tidak bisa dibatalkan dari aplikasi."))return;
      admJalan($("zk-tutup"),"Menutup…",async function(){try{await api("zkPeriodeTutup");say("Periode ditutup");buka("beranda")}catch(e){galat(e)}})};
    return}
  var th=new Date().getFullYear(),lalu=Z.ringkas&&Z.ringkas.dana,
   awal=function(d,k,l){return isian("zk-awal_"+d+"_"+k,l,lalu&&lalu[d]&&lalu[d].saldo[k]?String(lalu[d].saldo[k]):"",k==="uang"?UANG:DES)};
  layar(b,'<div class="pc"><h3>Buka periode baru</h3>'+isian("zk-tahun_h","Tahun hijriah","",BULAT+' placeholder="1448"')+isian("zk-tahun_m","Tahun masehi",th,BULAT)+isian("zk-mulai","Tanggal mulai","",TGL)+isian("zk-selesai","Tanggal selesai (boleh kosong)","",TGL)+
    pilih("zk-satuan_beras","Satuan beras","liter",{liter:"Liter",kg:"Kilogram (kg)"})+isian("zk-beras_per_jiwa","Beras per jiwa (boleh diisi nanti)","",DES.replace('placeholder="0"','placeholder="mis. 3,5 liter"'))+isian("zk-uang_per_jiwa","Uang per jiwa, Rp (boleh diisi nanti)","",UANG)+'</div>'+
    '<div class="pc" style="margin-top:12px"><h3>Saldo awal</h3>'+(lalu?'<p class="note2" style="text-align:left">Terisi dari sisa periode sebelumnya. Periksa sesuai keputusan DKM.</p>':'')+awal("fitrah","uang","Fitrah, uang (Rp)")+awal("fitrah","beras","Fitrah, beras")+awal("mal","uang","Mal, uang (Rp)")+awal("penghasilan","uang","Penghasilan, uang (Rp)")+awal("fidyah","uang","Fidyah, uang (Rp)")+awal("fidyah","beras","Fidyah, beras")+'</div>'+tombol("zk-buka","Buka periode","pri"));
  $("zk-buka").onclick=function(){var d={};b.querySelectorAll("input[id^='zk-'],select[id^='zk-']").forEach(function(e){d[e.id.slice(3)]=e.value.trim()});
    if(!d.tahun_h||!d.mulai||!d.satuan_beras){say("Isi tahun hijriah, tanggal mulai, dan satuan beras");return}
    if(!confirm("Buka periode "+d.tahun_h+" H dengan satuan "+d.satuan_beras+"? Satuan tidak bisa diubah setelahnya."))return;
    admJalan($("zk-buka"),"Membuka…",async function(){try{await api("zkPeriodeBuka",d);say("Periode dibuka");buka("beranda")}catch(e){galat(e)}})}}

/* ---------- pengaturan: satu layar untuk besaran, nisab, kadar, dan dokumen ---------- */
function atur(b){muat(b,"zkRingkas",{},function(j){Z.ringkas=j;
  if(!j.pengaturan){layar(b,KOSONG("Server belum diperbarui atau akun ini bukan pengelola zakat."));return}
  var s=j.pengaturan,f=s.fitrah||{},m=s.mal||{},g=s.penghasilan||{},d=s.fidyah||{},p=j.periode,
   RP='inputmode="numeric" maxlength="15"',LINK='type="url" maxlength="300" placeholder="https://"',
   kartu=function(judul,isi){return '<div class="pc" style="margin-top:12px"><h3>'+judul+'</h3>'+isi+'</div>'},
   dok=function(k,o){return isian("za-"+k+"_dokumen","Tautan dokumen PDF (boleh kosong)",o.dokumen,LINK)};
  layar(b,
    kartu("Zakat fitrah",(terbuka()?isian("zk-bj","Beras per jiwa ("+x(p.satuan_beras)+")",p.beras_per_jiwa,DES)+isian("zk-uj","Uang per jiwa (Rp)",p.uang_per_jiwa,UANG)
      :'<p class="note2" style="text-align:left">Besaran per jiwa diisi saat membuka periode baru.</p>')+isian("za-fitrah_batas","Batas waktu",f.batas,TGL)+dok("fitrah",f))+
    kartu("Zakat mal",isian("za-mal_nisab","Nisab (Rp)",m.nisab,RP)+isian("za-mal_kadar","Kadar, mis. 2,5%",m.kadar,'maxlength="20"')+dok("mal",m))+
    kartu("Zakat penghasilan",isian("za-penghasilan_nisab","Nisab per bulan, emas 24 karat (Rp)",g.nisab,RP)+isian("za-penghasilan_nisab14","Nisab per bulan, emas 14 karat (Rp)",g.nisab14,RP)+isian("za-penghasilan_kadar","Kadar, mis. 2,5%",g.kadar,'maxlength="20"')+dok("penghasilan",g))+
    kartu("Fidyah",isian("za-fidyah_perHari","Besaran per hari (Rp)",d.perHari||"",RP)+dok("fidyah",d))+
    '<p class="note2">Angka di sini dipakai halaman jamaah dan loket. Jumlah muzaki dan zakat terkumpul dihitung otomatis.</p>'+tombol("zk-simpan","Simpan","pri"));
  $("zk-simpan").onclick=function(){var kirim={},salah="";
    b.querySelectorAll("input[id^='za-']").forEach(function(e){var k=e.id.slice(3),v=e.value.trim();
      if(v&&/nisab|perHari/.test(k)&&!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(v))salah="Nisab dan fidyah diisi angka Rupiah saja, mis. 7.640.144";
      kirim[k]=v});
    if(salah){say(salah);return}
    var besaran=terbuka()?{beras_per_jiwa:$("zk-bj").value.trim(),uang_per_jiwa:$("zk-uj").value.trim()}:null;
    admJalan($("zk-simpan"),"Menyimpan…",async function(){try{if(besaran)await api("zkPeriodeUbah",besaran);await api("zkPengaturanUbah",kirim);say("Tersimpan");buka("beranda")}catch(e){galat(e)}})}})}

/* ---------- maklumat Idulfitri ---------- */
function teksMaklumat(j){var p=j.periode,s=p.satuan_beras,w=new Date(),
  kini=w.toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta",day:"numeric",month:"long",year:"numeric"})+" pukul "+w.toLocaleTimeString("id-ID",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit"})+" WIB";
  function blok(d,judul){var h=j.dana[d],beras=!tanpaBeras(d),b=[judul];
    function duo(o){return uang(o.uang)+(beras?" dan "+angka(o.beras)+" "+s+" beras":"")}
    if(h.awal.uang||h.awal.beras)b.push("Saldo awal: "+duo(h.awal));
    if(d==="fitrah")b.push("Jumlah pembayaran (muzaki): "+angka(h.transaksi),"Jumlah jiwa: "+angka(h.jiwa));else b.push("Jumlah pembayaran: "+angka(h.transaksi));
    b.push("Diterima: "+duo(h.terima));
    var ub=[];if(h.sesuai.uang)ub.push("uang "+(h.sesuai.uang<0?"berkurang ":"bertambah ")+uang(Math.abs(h.sesuai.uang)));if(h.sesuai.beras)ub.push("beras "+(h.sesuai.beras<0?"berkurang ":"bertambah ")+angka(Math.abs(h.sesuai.beras))+" "+s);
    if(ub.length)b.push("Konversi dan penyesuaian: "+ub.join(", "));
    b.push("Jumlah penerima (dihitung tiap penyaluran): "+angka(h.penerima),"Disalurkan: "+duo(h.salur),"Sisa: "+duo(h.saldo));
    return b.join("\n")}
  var t=["MAKLUMAT ZAKAT "+p.tahun_h+" H","Masjid Jami' Al-Ikhlas, Serua","Data per "+kini+(p.status==="terbuka"?" (pencatatan masih berjalan)":""),"",blok("fitrah","ZAKAT FITRAH"),"",blok("mal","ZAKAT MAL")];
  var g=j.dana.penghasilan;if(g&&(g.transaksi||g.penerima||g.saldo.uang))t.push("",blok("penghasilan","ZAKAT PENGHASILAN"));
  var f=j.dana.fidyah;if(f.transaksi||f.penerima||f.saldo.uang||f.saldo.beras)t.push("",blok("fidyah","FIDYAH"));
  var inf=Object.keys(DANA).reduce(function(a,d){return a+(Number(j.dana[d]&&j.dana[d].infaq)||0)},0);
  if(inf)t.push("","Infaq yang dititipkan bersama zakat (di luar saldo zakat): "+uang(inf));
  t.push("","Barang selain uang dan beras tidak masuk hitungan di atas.");
  return t.join("\n")}
function maklumat(b){muat(b,"zkRingkas",{},function(j){Z.ringkas=j;
  if(!j.periode||!j.dana){layar(b,KOSONG("Belum ada data untuk maklumat."));return}
  var t=teksMaklumat(j);
  layar(b,'<div class="pc"><p id="zk-teks" style="white-space:pre-wrap">'+x(t)+'</p></div>'+tombol("zk-salin","Salin teks","pri")+tombol("zk-cetak","Cetak huruf besar")+'<p class="note2">Cocokkan dengan uang dan beras yang ada sebelum diumumkan.</p>');
  $("zk-salin").onclick=function(){navigator.clipboard.writeText(t).then(function(){say("Teks disalin")}).catch(function(){say("Tidak bisa menyalin. Blok teksnya lalu salin manual.")})};
  $("zk-cetak").onclick=function(){var c=document.createElement("div"),g=document.createElement("style");c.id="zk-kertas";c.textContent=t;
    g.textContent="#zk-kertas{display:none}@media print{html,body{height:auto!important;overflow:visible!important;background:#fff!important}body>*{display:none!important}body>#zk-kertas{display:block!important;white-space:pre-wrap;color:#000;font-size:18pt;line-height:1.5}}";
    document.body.appendChild(g);document.body.appendChild(c);
    addEventListener("afterprint",function(){c.remove();g.remove()},{once:true});window.print()}})}

/* ---------- sambungan ke Panel pengurus ---------- */
var HAL={beranda:beranda,terima:function(b){formCatat(b,"terima")},salur:function(b){formCatat(b,"salur")},riwayat:riwayat,koreksi:koreksi,sesuai:sesuai,periode:periode,atur:atur,maklumat:maklumat};
var renderAsli=admRender;
admRender=function(){
  if(ADM.tok&&ADM.view==="zk"){$("pt-login").textContent="Pencatatan zakat";Z.urut++;HAL[Z.v]($("pb-login"));return}
  Z.v="beranda";Z.urut++;renderAsli()};
var menuAsli=admMenu;
admMenu=function(b,t){menuAsli(b,t);
  if(window.__unitOn&&!document.documentElement.classList.contains("mm"))return;
  if(!petugas())return;
  var ls=b.querySelector(".adm-list");if(!ls)return;
  ls.insertAdjacentHTML("afterbegin",'<button type="button" class="lnk" data-adm="zk"><span class="adm-mi">'+I(IC.dompet)+'Zakat</span>'+I(IC.chev)+'</button>');
  b.querySelectorAll(".note2").forEach(function(n){if(/belum memiliki peran/.test(n.textContent))n.remove()})};
var keluarAsli=admKeluarLokal;
admKeluarLokal=function(){kosongkan();keluarAsli()};
var balikAsli=SUBBACK["pg-login"];
SUBBACK["pg-login"]=function(){if(ADM.tok&&ADM.view==="zk"&&Z.v!=="beranda"){buka("beranda");return true}return balikAsli()};
})();
