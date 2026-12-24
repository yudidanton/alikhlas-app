/* Loket penerimaan zakat: catat dan cetak di perangkat dulu, kirim ke Sheet saat tersambung. Pasangan backend: Zakat.gs.
   Aturan: catatan yang belum terkirim tidak pernah dihapus otomatis. Yang sudah terkirim disimpan sampai hari berganti (untuk cetak ulang). */
(function(){
"use strict";
var API=(window.APP_CONFIG||{}).api||"",K_DATA="loket_data",K_SESI="loket_sesi",K_ATUR="loket_cetak";
var DANA={fitrah:"Zakat fitrah",mal:"Zakat mal",penghasilan:"Zakat penghasilan",fidyah:"Fidyah"},METODE={langsung:"Diterima langsung",transfer:"Transfer",qris:"QRIS"},KERTAS={"58":"Struk termal 58 mm","80":"Struk termal 80 mm",lembar:"Kertas A4 / A5"};
var sibuk=false,pesanSambung="";
var $=function(id){return document.getElementById(id)};
function x(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function rp(n){return "Rp"+(Number(n)||0).toLocaleString("id-ID")}
function desimal(n){return (Number(n)||0).toLocaleString("id-ID",{maximumFractionDigits:2})}
function hariIni(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}
function jam(iso){return new Date(iso).toLocaleString("id-ID",{timeZone:"Asia/Jakarta",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})+" WIB"}
function acak(n){var a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",u=new Uint8Array(n),s="",i;crypto.getRandomValues(u);for(i=0;i<n;i++)s+=a[u[i]%a.length];return s}

/* ---------- penyimpanan ---------- */
function muatJson(k,def){try{var v=JSON.parse(localStorage.getItem(k));return v&&typeof v==="object"?v:def}catch(e){return def}}
/* selalu baca ulang sebelum mengubah, supaya dua tab tidak saling menimpa */
function data(){var d=muatJson(K_DATA,null);if(!d||!Array.isArray(d.items))d={dev:acak(4),seq:0,periode:null,items:[]};return d}
function simpan(d){try{localStorage.setItem(K_DATA,JSON.stringify(d));return true}catch(e){return false}}
function ubahItem(id,isi){var d=data();d.items.forEach(function(i){if(i.id_klien===id)Object.assign(i,isi)});simpan(d)}
function sesi(){return muatJson(K_SESI,null)}
function setSesi(s){try{if(s)localStorage.setItem(K_SESI,JSON.stringify(s));else localStorage.removeItem(K_SESI)}catch(e){}}
function atur(){return Object.assign({kertas:"80",otomatis:true},muatJson(K_ATUR,{}))}
function bersihkanLama(){var d=data(),h=hariIni(),n=d.items.length;d.items=d.items.filter(function(i){return i.status!=="terkirim"||i.tanggal===h});if(d.items.length!==n)simpan(d)}

/* ---------- server ---------- */
function api(aksi,isi,token){
  var c=new AbortController(),to=setTimeout(function(){c.abort()},30000);
  return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({aksi:aksi,token:token},isi||{})),signal:c.signal})
    .then(function(r){return r.text()})
    .catch(function(){throw{kode:"jaringan",pesan:"Tidak bisa terhubung ke server."}})
    .then(function(t){clearTimeout(to);var j;try{j=JSON.parse(t)}catch(e){throw{kode:"server",pesan:"Jawaban server tidak dikenal."}}
      if(!j||j.ok!==true)throw{kode:(j&&j.kode)||"server",pesan:(j&&j.pesan)||"Jawaban server tidak dikenal."};return j})}

function segarPeriode(){var s=sesi();if(!s||!s.tok)return Promise.resolve();
  return api("zkRingkas",{},s.tok).then(function(j){var d=data();d.periode=j.periode||null;d.infaq=!!j.fiturInfaq;simpan(d);pesanSambung=""})
    .catch(function(e){if(e.kode==="belum_masuk")tokenHabis();else if(e.kode!=="jaringan")pesanSambung=e.pesan})}
function tokenHabis(){var s=sesi();if(s){s.tok=null;setSesi(s)}}

/* kirim antrean milik petugas yang sedang masuk, satu per satu; id_klien membuat kirim ulang tidak dobel */
function kirim(){
  var s=sesi();if(sibuk||!s||!s.tok)return Promise.resolve();
  var i=data().items.filter(function(i){return i.status==="antre"&&i.u===s.u})[0];
  if(!i)return Promise.resolve();
  sibuk=true;gambarDaftar();
  return api("zkTerima",Object.assign({id_klien:i.id_klien,periode:i.periode,satuan_beras:i.satuan,tanggal:i.tanggal,bukti:i.kode},i.isi),s.tok)
    .then(function(j){ubahItem(i.id_klien,{status:"terkirim",nomor:j.nomor,pesan:""});pesanSambung="";return true})
    .catch(function(e){
      if(e.kode==="belum_masuk"){tokenHabis();return false}
      if(e.kode==="jaringan"||e.kode==="server"){pesanSambung=e.pesan;return false}   /* dicoba lagi nanti */
      ubahItem(i.id_klien,{status:"gagal",pesan:e.pesan});return true})
    .then(function(lanjut){sibuk=false;gambarDaftar();gambarPita();if(lanjut)return kirim()})}

/* ---------- niat ---------- */
var UNTUK={diri:"Diri sendiri",keluarga:"Diri sendiri dan keluarga",istri:"Istri",anakl:"Anak laki-laki",anakp:"Anak perempuan",lain:"Orang lain (diwakilkan)"},
    SEBAB={sakit:"Sakit berat atau lanjut usia",qadha:"Terlambat qadha puasa",lain:"Sebab lain"};
var AWAL="نَوَيْتُ أَنْ أُخْرِجَ ",AKHIR=" فَرْضًا لِلّٰهِ تَعَالَى",FITRAH=AWAL+"زَكَاةَ الْفِطْرِ ",L="Nawaitu an ukhrija zakātal fithri ",R=" fardhan lillāhi ta‘ālā",A="Aku niat mengeluarkan zakat fitrah ",K=", fardu karena Allah Ta‘ala.";
/* lafal fitrah dan fidyah mengikuti NU Online / yang lazim dipakai; "…" diganti nama bila diisi */
function niat(dana,untuk,sebab,nama){
  var n=nama||"…",ns=nama?" "+nama:" (sebut nama)";
  if(dana==="fitrah")return {
    diri:[FITRAH+"عَنْ نَفْسِيْ"+AKHIR,L+"‘an nafsī"+R,A+"untuk diriku sendiri"+K],
    keluarga:[FITRAH+"عَنِّيْ وَعَنْ جَمِيْعِ مَا يَلْزَمُنِيْ نَفَقَاتُهُمْ شَرْعًا"+AKHIR,L+"‘annī wa ‘an jamī‘i mā yalzamunī nafaqātuhum syar‘an"+R,A+"untuk diriku dan semua orang yang nafkahnya menjadi tanggunganku"+K],
    istri:[FITRAH+"عَنْ زَوْجَتِيْ"+AKHIR,L+"‘an zaujatī"+R,A+"untuk istriku"+ns+K],
    anakl:[FITRAH+"عَنْ وَلَدِيْ "+n+AKHIR,L+"‘an waladī"+ns+R,A+"untuk anak laki-lakiku"+ns+K],
    anakp:[FITRAH+"عَنْ بِنْتِيْ "+n+AKHIR,L+"‘an bintī"+ns+R,A+"untuk anak perempuanku"+ns+K],
    lain:[FITRAH+"عَنْ "+n+AKHIR,L+"‘an"+ns+R,A+"untuk"+ns+K]}[untuk];
  if(dana==="mal"&&untuk==="diri")return [AWAL+"زَكَاةَ مَالِيْ"+AKHIR,"Nawaitu an ukhrija zakāta mālī"+R,"Aku niat mengeluarkan zakat hartaku"+K];
  if(dana==="fidyah"&&untuk==="diri"&&sebab==="sakit")return [AWAL+"هٰذِهِ الْفِدْيَةَ لِإِفْطَارِ صَوْمِ رَمَضَانَ"+AKHIR,"Nawaitu an ukhrija hādzihil fidyata li ifthāri shaumi Ramadhāna"+R,"Aku niat mengeluarkan fidyah ini karena tidak berpuasa Ramadhan"+K];
  if(dana==="fidyah"&&untuk==="diri"&&sebab==="qadha")return [AWAL+"هٰذِهِ الْفِدْيَةَ عَنْ تَأْخِيْرِ قَضَاءِ صَوْمِ رَمَضَانَ"+AKHIR,"Nawaitu an ukhrija hādzihil fidyata ‘an ta’khīri qadhā’i shaumi Ramadhāna"+R,"Aku niat mengeluarkan fidyah ini karena terlambat mengqadha puasa Ramadhan"+K];
  /* selain itu tidak menampilkan lafal Arab yang belum diperiksa */
  return ["","","Niatkan dalam hati: "+(dana==="mal"?"mengeluarkan zakat harta":dana==="penghasilan"?"mengeluarkan zakat penghasilan":"membayar fidyah")+(untuk==="diri"?"":" untuk "+(nama||UNTUK[untuk].toLowerCase()))+", karena Allah Ta‘ala."]}
function tampilNiat(){
  var dana=$("f-dana").value,untuk=$("f-untuk").value,nama=$("k-nama").hidden?"":$("f-nama_niat").value.trim(),t=niat(dana,untuk,$("f-sebab").value,nama);
  var w=document.createElement("div");w.id="niat";w.setAttribute("role","dialog");w.setAttribute("aria-modal","true");w.setAttribute("aria-label","Niat");
  w.innerHTML='<div><h2>Niat '+x(DANA[dana].toLowerCase())+'</h2><p>'+x(UNTUK[untuk])+'</p>'+(t[0]?'<p class="arab" lang="ar" dir="rtl">'+x(t[0])+'</p><p class="latin">'+x(t[1])+'</p>':"")+'<p class="arti">'+x(t[2])+'</p>'+
    (untuk==="lain"||untuk==="anakl"||untuk==="anakp"?'<p class="kecil">Untuk anak yang sudah balig atau orang lain, pastikan sudah ada izinnya.</p>':"")+'<button type="button" class="utama">Selesai membaca</button></div>';
  var asal=document.activeElement,tutup=function(){w.remove();document.removeEventListener("keydown",esc);document.body.style.overflow="";if(asal)asal.focus()},esc=function(e){if(e.key==="Escape")tutup()};
  w.querySelector("button").onclick=tutup;document.addEventListener("keydown",esc);document.body.appendChild(w);document.body.style.overflow="hidden";w.querySelector("button").focus({preventScroll:true})}

/* ---------- stempel: disimpan hanya di perangkat ini, tidak ikut di repo ---------- */
function stempel(){try{var s=localStorage.getItem("loket_stempel")||"";return s.indexOf("data:image/")===0?s:""}catch(e){return ""}}
function pilihStempel(ev){
  var f=ev.target.files[0];if(!f)return;var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){var k=Math.min(1,400/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    try{localStorage.setItem("loket_stempel",c.toDataURL("image/png"));gambarStempel()}catch(e){alert("Gambar stempel tidak bisa disimpan di perangkat ini.")}};
  im.onerror=function(){URL.revokeObjectURL(u);alert("Berkas itu bukan gambar yang bisa dibaca.")};im.src=u}
function gambarStempel(){var el=$("cap");if(!el)return;var s=stempel();
  el.innerHTML=s?'<img src="'+x(s)+'" alt="Stempel DKM terpasang"> <button type="button" id="cap-hapus">Hapus stempel</button>':'<span class="kecil">Belum ada. Kuitansi dicetak dengan kotak kosong untuk dicap manual.</span>';
  if(s)$("cap-hapus").onclick=function(){try{localStorage.removeItem("loket_stempel")}catch(e){}$("a-cap").value="";gambarStempel()}}

/* ---------- cetak ---------- */
function slip(i,salinan){
  var v=i.isi,b=[["Kode kuitansi",i.kode],["Nomor resmi",i.nomor||"menyusul"],["Waktu",jam(i.dibuat)],["Jenis",DANA[v.dana]+" "+i.tahun_h+" H"],["Nama muzaki",v.nama_muzaki||"-"]];
  if(v.untuk)b.push(["Untuk",UNTUK[v.untuk]]);
  if(v.dana==="fitrah")b.push(["Jumlah jiwa",v.jiwa]);
  if(v.uang)b.push(["Uang zakat",rp(angka(v.uang))]);
  if(angka(v.infaq))b.push(["Infaq",rp(angka(v.infaq))]);
  if(angka(v.infaq)&&v.uang)b.push(["Total uang",rp(angka(v.uang)+angka(v.infaq))]);
  if(v.beras)b.push(["Beras",v.beras.replace(".",",")+" "+i.satuan]);
  if(v.barang)b.push(["Barang",v.barang]);
  b.push(["Cara",METODE[v.metode]]);if(v.keterangan)b.push(["Keterangan",v.keterangan]);
  return '<div class="slip"><img class="logo" src="icon-192.png" alt=""><h3>KUITANSI ZAKAT</h3><p class="tengah">Masjid Jami\' Al-Ikhlas, Serua</p><p class="tengah"><b>'+salinan+'</b></p><table>'+
    b.map(function(r){return "<tr><td>"+x(r[0])+"</td><td>"+x(r[1])+"</td></tr>"}).join("")+
    '</table><div class="ttd">'+(stempel()?'<img src="'+x(stempel())+'" alt="">':"")+'<div>Penerima,<br><br><br><br>'+x(i.petugas)+"</div></div>"+(/muzaki/.test(salinan)?'<p class="tengah makasih">Terima kasih. Semoga Allah menerima ibadah Anda dan melimpahkan keberkahan.</p>':"")+"</div>"}
function cetak(i){
  var k=atur().kertas,lebar=k==="58"?"50mm":k==="80"?"72mm":"";
  $("gaya-cetak").textContent=lebar?"@media print{@page{margin:0}#kertas{width:"+lebar+";margin:0 2mm;font-size:"+(k==="58"?"9pt":"10pt")+"}.slip+.slip{break-before:page}}"
    :"@media print{@page{margin:10mm}#kertas{font-size:10.5pt}.slip+.slip{border-top:1px dashed #000;margin-top:5mm;padding-top:5mm}}";
  $("kertas").innerHTML=slip(i,"Salinan untuk muzaki")+slip(i,"Salinan untuk pengurus");
  Promise.all(Array.prototype.map.call($("kertas").querySelectorAll("img"),function(m){return m.decode().catch(function(){})})).then(function(){window.print()})}

/* ---------- catat ---------- */
function angka(s){return +String(s||"").replace(/\./g,"")||0}
function periksa(v){
  if(v.infaq&&!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(v.infaq))return "Infaq harus Rupiah bulat, mis. 20.000";
  if(!angka(v.infaq))v.infaq="";
  if(v.uang&&!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(v.uang))return "Uang harus Rupiah bulat, mis. 45.000";
  if(v.uang&&+v.uang.replace(/\./g,"")===0)v.uang="";
  if(v.beras&&!/^\d{1,6}([.,]\d{1,2})?$/.test(v.beras))return "Beras harus angka, mis. 3,5";
  if(v.beras&&+v.beras.replace(",",".")===0)v.beras="";
  if(v.dana==="fitrah"&&!(/^\d{1,4}$/.test(v.jiwa)&&+v.jiwa>=1&&+v.jiwa<=1000))return "Isi jumlah jiwa dengan angka bulat";
  if(!v.uang&&!v.beras&&!v.barang)return "Isi uang, beras, atau barang";
  return ""}
function catat(ev){
  ev.preventDefault();
  var s=sesi(),d=data(),p=d.periode;if(!s||!p||p.status!=="terbuka")return;
  var v={};["dana","untuk","jiwa","nama_muzaki","metode","uang","beras","infaq","barang","keterangan"].forEach(function(n){var e=$("f-"+n);v[n]=e?e.value.trim():""});
  if(v.dana!=="fitrah")v.jiwa="";if(v.dana==="mal"||v.dana==="penghasilan")v.beras="";
  var salah=periksa(v);if(salah){alert(salah);return}
  var ringkas=DANA[v.dana]+(v.jiwa?", "+v.jiwa+" jiwa":"")+(v.uang?"\nUang: Rp "+v.uang:"")+(v.beras?"\nBeras: "+v.beras+" "+p.satuan_beras:"")+(v.barang?"\nBarang: "+v.barang:"")+(v.infaq?"\nInfaq: Rp "+v.infaq:"")+"\nUntuk: "+UNTUK[v.untuk]+"\nNama: "+(v.nama_muzaki||"-");
  if(!confirm("Simpan dan buat kuitansi?\n\n"+ringkas))return;
  d=data();d.seq++;
  var item={id_klien:crypto.randomUUID?crypto.randomUUID():"loket-"+Date.now()+"-"+acak(8),kode:"KW-"+d.dev+"-"+("000"+d.seq).slice(-4),u:s.u,petugas:s.nama,dibuat:new Date().toISOString(),tanggal:hariIni(),periode:p.id,tahun_h:p.tahun_h,satuan:p.satuan_beras,isi:v,status:"antre",nomor:"",pesan:""};
  d.items.push(item);
  if(!simpan(d)){alert("GAGAL menyimpan di perangkat ini (penyimpanan penuh atau diblokir). Jangan cetak; catat di kertas.");return}
  $("f-form").reset();segarSaran();$("f-"+(v.dana==="fitrah"?"jiwa":"uang")).focus();
  gambarDaftar();
  if(atur().otomatis)cetak(item);
  kirim()}

/* ---------- tampilan ---------- */
function gambar(){
  var s=sesi();bersihkanLama();
  $("h-kanan").innerHTML=s?'<span>'+x(s.nama)+'</span><button type="button" id="keluar">Ganti</button>':"";
  var m=$("isi");
  if(!s){m.className="";
    m.innerHTML='<form class="kartu" id="masuk" style="max-width:420px;margin:0 auto;width:100%"><h2>Masuk petugas</h2><p class="kecil">Masuk memerlukan internet. Setelah masuk, pencatatan dan cetak bisa dilakukan tanpa internet.</p><label for="m-u">Nama pengguna</label><input id="m-u" autocomplete="username" autocapitalize="none" maxlength="40" required><label for="m-p">Kata sandi</label><input id="m-p" type="password" autocomplete="current-password" maxlength="100" required><button class="utama">Masuk</button></form>';
    $("masuk").onsubmit=masuk;return}
  var p=data().periode,bisa=p&&p.status==="terbuka",a=atur();
  m.className="dua";
  m.innerHTML='<div id="pita" class="pita"></div><section class="kartu"><h2>Penerimaan baru</h2>'+(!bisa?'<p>Belum ada periode terbuka yang dikenal perangkat ini. Sambungkan internet lalu muat ulang, atau minta pengelola membuka periode di Panel pengurus.</p>':
    '<form id="f-form" autocomplete="off"><div class="dwi"><div><label for="f-dana">Jenis dana</label><select id="f-dana">'+opsi(DANA,"fitrah")+'</select></div><div><label for="f-untuk">Zakat untuk</label><select id="f-untuk">'+opsi(UNTUK,"diri")+'</select></div></div><div id="k-sebab"><label for="f-sebab">Sebab fidyah</label><select id="f-sebab">'+opsi(SEBAB,"sakit")+'</select></div><div id="k-nama"><label for="f-nama_niat">Nama yang dizakati (hanya untuk teks niat, tidak disimpan)</label><input id="f-nama_niat" maxlength="60"></div><div class="dwi"><div id="k-jiwa"><label for="f-jiwa">Jumlah jiwa</label><input id="f-jiwa" inputmode="numeric" maxlength="4"></div></div><p class="kecil" id="saran"></p>'+
    '<label for="f-nama_muzaki">Nama muzaki (boleh kosong)</label><input id="f-nama_muzaki" maxlength="80"><div class="dwi"><div><label for="f-uang">Uang (Rp)</label><input id="f-uang" inputmode="numeric" maxlength="15"></div><div id="k-beras"><label for="f-beras">Beras ('+x(p.satuan_beras)+')</label><input id="f-beras" inputmode="decimal" maxlength="9"></div></div>'+
    (data().infaq?'<label for="f-infaq">Infaq tambahan (Rp, boleh kosong)</label><input id="f-infaq" inputmode="numeric" maxlength="15">':"")+
    '<label for="f-metode">Cara penerimaan</label><select id="f-metode">'+opsi(METODE,"langsung")+'</select><details><summary>Barang lain dan keterangan</summary><label for="f-barang">Barang lain (boleh kosong)</label><input id="f-barang" maxlength="200"><label for="f-keterangan">Keterangan (boleh kosong)</label><input id="f-keterangan" maxlength="300"></details><button type="button" id="b-niat">Tampilkan niat untuk muzaki</button><button class="utama">Simpan dan buat kuitansi</button></form>')+
    '<details><summary>Pengaturan cetak dan stempel</summary><div class="dwi"><div><label for="a-kertas">Ukuran kertas</label><select id="a-kertas">'+opsi(KERTAS,a.kertas)+'</select></div><div><label style="margin-top:36px"><input type="checkbox" id="a-oto"'+(a.otomatis?" checked":"")+'>Buka cetak setelah simpan</label></div></div><label for="a-cap">Stempel DKM (gambar, sebaiknya PNG tanpa latar)</label><input type="file" id="a-cap" accept="image/*"><div id="cap" class="baris-tombol"></div></details></section>'+
    '<section class="kartu" id="daftar"></section>';
  if(bisa){$("f-form").onsubmit=catat;["f-dana","f-untuk","f-jiwa"].forEach(function(id){$(id).addEventListener("input",segarSaran)});$("b-niat").onclick=tampilNiat;segarSaran()}
  $("a-cap").onchange=pilihStempel;gambarStempel();
  var ubah=function(){try{localStorage.setItem(K_ATUR,JSON.stringify({kertas:$("a-kertas").value,otomatis:$("a-oto").checked}))}catch(e){}};
  $("a-kertas").onchange=ubah;$("a-oto").onchange=ubah;
  $("keluar").onclick=keluar;gambarPita();gambarDaftar()}
function opsi(o,v){return Object.keys(o).map(function(k){return '<option value="'+k+'"'+(k===v?" selected":"")+">"+x(o[k])+"</option>"}).join("")}
function segarSaran(){if(!$("f-dana"))return;var p=data().periode,dn=$("f-dana").value,n=+$("f-jiwa").value,s=[];
  $("k-jiwa").hidden=dn!=="fitrah";$("k-beras").hidden=dn==="mal"||dn==="penghasilan";$("k-sebab").hidden=dn!=="fidyah";$("k-nama").hidden=["istri","anakl","anakp","lain"].indexOf($("f-untuk").value)<0;
  if(dn==="fitrah"&&n>0&&p.uang_per_jiwa)s.push(rp(n*p.uang_per_jiwa));if(dn==="fitrah"&&n>0&&p.beras_per_jiwa)s.push(desimal(n*p.beras_per_jiwa)+" "+p.satuan_beras);
  $("saran").textContent=s.length?"Besaran untuk "+n+" jiwa: "+s.join(" atau "):""}
function gambarPita(){
  var el=$("pita"),s=sesi();if(!el||!s)return;
  var semua=data().items.filter(function(i){return i.status!=="terkirim"}),lain=semua.filter(function(i){return i.u!==s.u});
  var t=[navigator.onLine?"Tersambung internet.":"Tanpa internet: catatan tersimpan di perangkat ini.",semua.length?semua.length+" belum terkirim.":"Semua sudah terkirim."];
  if(!s.tok)t.push("Sesi berakhir: ganti petugas lalu masuk lagi untuk mengirim.");
  if(lain.length)t.push(lain.length+" milik "+lain.map(function(i){return i.petugas}).filter(function(v,n,a){return a.indexOf(v)===n}).join(", ")+", terkirim setelah petugas itu masuk.");
  if(pesanSambung)t.push(pesanSambung);
  el.textContent=t.join(" ");el.className="pita"+(!semua.length&&s.tok&&!pesanSambung&&navigator.onLine?" baik":"")}
function gambarDaftar(){
  var el=$("daftar");if(!el)return;
  var items=data().items.slice().reverse(),h=hariIni(),uang=0,infaq=0,beras={},n=0,jiwa=0;
  items.forEach(function(i){if(i.tanggal!==h)return;n++;uang+=+(i.isi.uang||"").replace(/\./g,"")||0;jiwa+=+i.isi.jiwa||0;infaq+=angka(i.isi.infaq);if(i.isi.beras)beras[i.satuan]=(beras[i.satuan]||0)+(+i.isi.beras.replace(",","."))});
  el.innerHTML="<h2>Dicatat di perangkat ini hari ini</h2>"+'<div class="angka"><span>Kuitansi</span><b>'+n+'</b></div><div class="angka"><span>Jiwa</span><b>'+jiwa+'</b></div><div class="angka"><span>Uang zakat</span><b>'+rp(uang)+'</b></div><div class="angka"><span>Infaq</span><b>'+rp(infaq)+'</b></div><div class="angka"><span>Beras</span><b>'+(Object.keys(beras).map(function(k){return desimal(beras[k])+" "+x(k)}).join(", ")||"0")+'</b></div><p class="kecil">Untuk mencocokkan kas loket. Koreksi yang dilakukan lewat Panel pengurus tidak ikut terhitung di sini.</p>'+
    '<div class="baris-tombol"><button type="button" id="b-kirim"'+(sibuk?" disabled":"")+">"+(sibuk?"Mengirim…":"Kirim sekarang")+'</button><button type="button" id="b-unduh">Unduh cadangan</button></div>'+
    items.map(function(i){var v=i.isi,isi=[];if(v.uang)isi.push(rp(v.uang.replace(/\./g,"")));if(v.beras)isi.push(x(v.beras)+" "+x(i.satuan));if(v.barang)isi.push(x(v.barang));if(angka(v.infaq))isi.push("infaq "+rp(angka(v.infaq)));
      var st=i.status==="terkirim"?"Terkirim "+x(i.nomor):i.status==="gagal"?"Ditolak server: "+x(i.pesan):"Belum terkirim";
      return '<div class="it"><div><b>'+isi.join(" + ")+'</b><span class="kecil">'+x(i.kode)+" · "+x(DANA[v.dana])+" · "+x(v.nama_muzaki||"tanpa nama")+" · "+x(i.petugas)+'</span><br><span class="kecil st '+i.status+'">'+st+'</span></div><div class="baris-tombol" style="margin:0"><button type="button" data-cetak="'+x(i.id_klien)+'">Cetak</button>'+(i.status==="gagal"?'<button type="button" data-ulang="'+x(i.id_klien)+'">Kirim ulang</button>':"")+"</div></div>"}).join("");
  $("b-kirim").onclick=function(){if(!navigator.onLine){alert("Belum ada internet.");return}segarPeriode().then(kirim).then(function(){gambarPita()})};
  $("b-unduh").onclick=unduh;
  el.querySelectorAll("[data-cetak]").forEach(function(b){b.onclick=function(){var i=data().items.filter(function(i){return i.id_klien===b.dataset.cetak})[0];if(i)cetak(i)}});
  el.querySelectorAll("[data-ulang]").forEach(function(b){b.onclick=function(){ubahItem(b.dataset.ulang,{status:"antre",pesan:""});gambarDaftar();kirim()}})}
function unduh(){
  var kol=["kode","nomor","status","dibuat","petugas","dana","jiwa","nama_muzaki","uang","beras","satuan","barang","infaq","untuk","metode","keterangan"];
  var sel=function(v){v=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  var csv="﻿"+[kol.join(",")].concat(data().items.map(function(i){return kol.map(function(k){return sel(k in i?i[k]:i.isi[k])}).join(",")})).join("\r\n");
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="cadangan-loket-"+hariIni()+".csv";a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},1000)}

/* ---------- masuk dan keluar ---------- */
function masuk(ev){
  ev.preventDefault();
  var u=$("m-u").value.trim(),p=$("m-p").value,b=ev.target.querySelector("button");b.disabled=true;b.textContent="Memeriksa…";
  api("masuk",{u:u,p:p}).then(function(j){
    var per=Array.isArray(j.peran)?j.peran:[];
    if(!["super","zk_terima","zk_kelola"].some(function(r){return per.indexOf(r)>=0})){api("keluar",{},j.token).catch(function(){});throw{pesan:"Akun ini tidak punya peran penerimaan zakat."}}
    setSesi({tok:j.token,u:u.toLowerCase(),nama:j.nama});pesanSambung="";
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
    return segarPeriode().then(function(){gambar();kirim()})
  }).catch(function(e){alert(e.pesan||"Gagal masuk");b.disabled=false;b.textContent="Masuk"})}
function keluar(){
  var s=sesi();
  kirim().then(function(){
    var sisa=data().items.filter(function(i){return i.u===s.u&&i.status!=="terkirim"}).length;
    if(sisa&&!confirm(sisa+" catatan Anda belum terkirim. Catatan tetap tersimpan di perangkat ini dan baru terkirim setelah Anda masuk lagi. Tetap keluar?"))return;
    if(s.tok)api("keluar",{},s.tok).catch(function(){});
    setSesi(null);gambar()})}

/* ---------- mulai ---------- */
function sambung(){segarPeriode().then(function(){var f=$("f-form");if(!f||!adaIsian())gambar();return kirim()}).then(gambarPita)}
/* jangan gambar ulang formulir yang sedang diisi */
function adaIsian(){return ["jiwa","nama_muzaki","nama_niat","uang","beras","infaq","barang","keterangan"].some(function(n){var e=$("f-"+n);return e&&e.value})}
addEventListener("online",sambung);
addEventListener("offline",function(){gambarPita()});
addEventListener("storage",function(){gambarDaftar();gambarPita()});
setInterval(function(){if(navigator.onLine)kirim()},30000);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(function(){});
gambar();sambung();
})();
