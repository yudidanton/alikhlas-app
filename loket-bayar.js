/* Tambahan loket: QRIS, nominal/beras otomatis per jiwa, tombol infaq. Dimuat sesudah loket.js. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id)},QRIS="qrisbcas.png";
var css=document.createElement("style");
css.textContent="#p-hasilan input[type=checkbox]{width:auto;margin-right:8px}.qris{display:block;width:100%;max-width:320px;margin:10px auto 0;border-radius:10px;background:#fff}#b-infaq{width:100%;margin-top:14px}#b-bentuk{display:grid;grid-template-columns:1fr 1fr 1.5fr;margin-top:12px;border:1px solid #0f4a2e;border-radius:10px;overflow:hidden}#b-bentuk button{border:0;border-radius:0;background:#fffdf6;padding:8px 4px}#b-bentuk button+button{border-left:1px solid #0f4a2e}#b-bentuk button[aria-pressed=true]{background:#0f4a2e;color:#fff}#b-bentuk button:focus-visible{outline-offset:-4px}#b-ubah{margin-top:8px}#p-infaq{border:1px solid #ded6bd;border-radius:10px;padding:2px 12px 12px;margin-top:8px}";
document.head.appendChild(css);

function periode(){try{return JSON.parse(localStorage.getItem("loket_data")).periode||{}}catch(e){return {}}}
function el(html){var t=document.createElement("template");t.innerHTML=html;return t.content.firstElementChild}
function pilih(id,label,opsi){return el('<div><label for="'+id+'">'+label+'</label><select id="'+id+'">'+opsi.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>'}).join("")+'</select></div>')}
/* QRIS mengikuti pengaturan Infaq; gambar bawaan hanya dipakai bila pengurus belum mengisi tautan */
function simpanan(k){try{return localStorage.getItem(k)||""}catch(e){return ""}}
function urlQris(){var u=simpanan("loket_qris"),m=u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/);return m?"https://lh3.googleusercontent.com/d/"+m[1]+"=w1200":/^https:\/\/[^\s"<>]+$/.test(u)?u:QRIS}
function gambarQris(teks){return '<img class="qris" src="'+urlQris()+'" alt="QRIS masjid tidak termuat: pakai QRIS cetak"><p class="kecil">'+teks+' Pastikan dana sudah masuk sebelum menyimpan.</p>'}

/* zakat penghasilan: nisab dan kadar dari isian pengurus (data publik), disimpan agar tetap jalan tanpa internet */
function acuan(){try{return JSON.parse(localStorage.getItem("loket_nisab"))||{}}catch(e){return {}}}
function ambilAcuan(){
  var api=(window.APP_CONFIG||{}).api;if(!api)return;
  fetch(api).then(function(r){return r.json()}).then(function(j){
    if(!j||j.ok!==true)return;
    try{localStorage.setItem("loket_nisab",JSON.stringify((j.zakat&&j.zakat.penghasilan)||{}));
      localStorage.setItem("loket_fidyah",String((j.zakat&&j.zakat.fidyah&&j.zakat.fidyah.perHari)||""));
      localStorage.setItem("loket_qris",(j.infaq&&j.infaq.qris)||"")}catch(e){}
    document.querySelectorAll(".qris").forEach(function(g){g.src=urlQris()});
    var f=$("f-form");if(f)f.dispatchEvent(new Event("input"))}).catch(function(){})}
function nisabRp(v){var t=String(v==null?"":v).trim().replace(/^rp\.?\s*/i,"").replace(/,(00|-)$/,"");return /^(\d{1,3}(\.\d{3})+|\d+)$/.test(t)?+t.replace(/\./g,""):0}
function kadarDes(v){var n=parseFloat(String(v||"").replace(",","."));if(n>=1||/%/.test(String(v)))n=n/100;return n>0&&n<=0.2?n:0}
function rupiah(n){return "Rp"+Number(n).toLocaleString("id-ID")}

function pasang(){
  var f=$("f-form");if(!f||f.dataset.bayar)return;f.dataset.bayar="1";
  var uang=$("f-uang"),beras=$("f-beras"),metode=$("f-metode"),baris=uang.closest(".dwi");

  /* tiga tombol bentuk zakat di bawah nama muzaki; cara penerimaan di bawah jumlah */
  var pilihan="uang",manual=false;
  var bentuk=el('<div id="b-bentuk" role="group" aria-label="Bentuk zakat"><button type="button" data-b="uang">Uang</button><button type="button" data-b="beras">Beras</button><button type="button" data-b="dua">Beras &amp; uang</button></div>');
  var jb=el('<div><label for="b-jb">Berapa jiwa bayar beras</label><input id="b-jb" inputmode="numeric" maxlength="4"></div>'),
      ubah=el('<button type="button" id="b-ubah">Ubah jumlah</button>'),
      qz=el('<div>'+gambarQris("Scan untuk membayar.")+'</div>');
  baris.before(bentuk,jb);
  var ph=el('<div id="p-hasilan" hidden><label for="b-gaji">Gaji atau penghasilan bruto per bulan (Rp, tidak disimpan)</label><input id="b-gaji" inputmode="numeric" maxlength="15"><label for="b-lain">Penghasilan lain (opsional)</label><input id="b-lain" inputmode="numeric" maxlength="15"><label><input type="checkbox" id="b-potong" checked> Potong kebutuhan pokok dan utang jatuh tempo</label><div id="b-pot"><label for="b-pokok">Kebutuhan pokok per bulan (Rp)</label><input id="b-pokok" inputmode="numeric" maxlength="15"><label for="b-utang">Utang jatuh tempo bulan ini (Rp)</label><input id="b-utang" inputmode="numeric" maxlength="15"></div><label for="b-karat">Acuan nisab (pilihan muzaki)</label><select id="b-karat"><option value="24" selected>Emas 24 karat</option><option value="14">Emas 14 karat (BAZNAS)</option></select><p id="b-status" role="status"></p><details><summary>Penjelasan dua acuan nisab</summary><p class="kecil">Nisab zakat penghasilan senilai 85 gram emas. Fatwa MUI No. 3 Tahun 2003 tidak menyebut kadar karatnya.</p><p class="kecil"><b>24 karat (emas murni):</b> acuan yang lazim dipakai sebelumnya, nisabnya lebih tinggi.</p><p class="kecil"><b>14 karat (58,33% sampai 62,49%):</b> ditetapkan BAZNAS untuk 2026 (SK Ketua No. 15 Tahun 2026), nisabnya lebih rendah.</p><p class="kecil">Komisi Fatwa MUI pada Maret 2026 menyatakan masih mengkaji. Muzaki dipersilakan mengikuti pendapat yang diyakininya.</p></details></div>');
  baris.before(ph);
  var fd=el('<div id="p-fidyah" hidden><label for="b-hari">Jumlah hari tidak puasa</label><input id="b-hari" inputmode="numeric" maxlength="3"><p class="kecil" id="b-tarif"></p></div>');
  baris.before(fd);
  function hitung(){
    var a=acuan(),k=$("b-karat").value,n=nisabRp(k==="14"?a.nisab14:a.nisab),kd=kadarDes(a.kadar),n14=nisabRp(a.nisab14),t,z=0,potong=$("b-potong").checked,salah=false;
    var baca=function(id){var v=$(id).value.trim(),x=nisabRp(v);if(v&&!x&&v!=="0")salah=true;return x};
    var bruto=baca("b-gaji")+baca("b-lain"),kurang=potong?baca("b-pokok")+baca("b-utang"):0,g=Math.max(0,bruto-kurang);
    $("b-pot").hidden=!potong;
    if(!n||!kd)t="Nisab "+k+" karat atau kadar belum tersedia. Isi nominal zakat secara manual.";
    else if(!salah&&!bruto)t="Nisab "+rupiah(n)+" per bulan, kadar "+a.kadar+".";
    else if(salah)t="Isi dengan angka saja, mis. 10.000.000.";
    else if(g<n)t="Di bawah nisab "+rupiah(n)+". Menurut Fatwa MUI, penghasilan dikumpulkan setahun lalu dizakati bila mencapai nisab."+(k==="24"&&n14&&g>=n14?" Dengan acuan 14 karat (BAZNAS) sudah mencapai nisab.":"");
    else{z=Math.round(g*kd);t="Mencapai nisab "+rupiah(n)+". Zakat "+rupiah(z)+"."}
    if(!salah&&bruto&&kurang)t="Dasar zakat "+rupiah(g)+". "+t;
    $("b-status").textContent=t;return z}
  baris.after(ubah,f.querySelector('label[for="f-metode"]'),metode,qz);
  bentuk.onclick=function(e){var b=e.target.dataset.b;if(!b||e.target.disabled)return;pilihan=b;manual=false;segar()};
  ubah.onclick=function(){manual=!manual;segar();if(manual)(pilihan==="beras"?beras:uang).focus()};

  /* judul bagian formulir */
  function judul(t){return el('<p class="bagian">'+t+'</p>')}
  $("f-dana").closest(".dwi").before(judul("Jenis zakat"));
  f.querySelector('label[for="f-nama_muzaki"]').before(judul("Muzaki dan besaran"));
  f.querySelector('label[for="f-metode"]').before(judul("Pembayaran"));

  /* keterangan di atas tombol infaq; isian barang lain disembunyikan */
  var ket=$("f-keterangan"),lKet=f.querySelector('label[for="f-keterangan"]'),lain=ket.closest("details"),niat=$("b-niat");
  niat.before(lKet,ket);lain.hidden=true;

  var infaq=$("f-infaq"),panel,tombol,cara;
  if(infaq){ /* hanya ada bila server mengaktifkan fitur infaq */
    var lInfaq=f.querySelector('label[for="f-infaq"]');
    lInfaq.textContent="Nominal infaq (Rp)";
    tombol=el('<button type="button" id="b-infaq" aria-expanded="false">Tambah infaq</button>');
    panel=el('<div id="p-infaq" hidden>'+gambarQris("Untuk infaq lewat QRIS.")+'</div>');
    cara=pilih("b-cara","Infaq dibayar",[["tunai","Tunai"],["qris","QRIS / transfer"]]);
    panel.prepend(cara);panel.append(lInfaq,infaq);
    niat.before(tombol,panel);
    tombol.onclick=function(){
      panel.hidden=!panel.hidden;
      tombol.textContent=panel.hidden?"Tambah infaq":"Batalkan infaq";
      tombol.setAttribute("aria-expanded",String(!panel.hidden));
      if(panel.hidden)infaq.value="";
      else{$("b-cara").value=metode.value==="langsung"?"tunai":"qris";segar();infaq.focus()}};
  }

  var saja=false;
  function isi(input,nilai,oto){
    input.readOnly=oto;
    if(oto){input.value=nilai>0?String(Math.round(nilai*100)/100):"";input.dataset.oto="1"}
    else if(input.dataset.oto){if(!manual)input.value="";delete input.dataset.oto}
  }
  function segar(){
    var p=periode(),dana=$("f-dana").value,fitrah=dana==="fitrah",nonTunai=metode.value!=="langsung",jiwa=+$("f-jiwa").value||0;
    var hanya=dana==="infaq",tanpaBeras=dana==="mal"||dana==="penghasilan";
    var hasilan=dana==="penghasilan",zp=hasilan?hitung():0;ph.hidden=!hasilan;
    if(nonTunai||tanpaBeras)pilihan="uang";
    var fidyah=dana==="fidyah",tarif=+simpanan("loket_fidyah")||0,hari=+$("b-hari").value||0;
    fd.hidden=!fidyah||!tarif;$("b-tarif").textContent=tarif?"Fidyah "+rupiah(tarif)+" per hari.":"";
    bentuk.hidden=tanpaBeras||hanya;
    $("f-untuk").parentNode.hidden=niat.hidden=hanya;
    if(hanya)$("k-nama").hidden=true;
    if(panel&&hanya!==saja){saja=hanya;panel.hidden=!hanya;tombol.hidden=hanya;cara.hidden=hanya;infaq.value="";tombol.textContent="Tambah infaq";tombol.setAttribute("aria-expanded","false")}
    bentuk.querySelectorAll("button").forEach(function(t){t.disabled=nonTunai&&t.dataset.b!=="uang";t.setAttribute("aria-pressed",String(t.dataset.b===pilihan))});
    var pakaiUang=!hanya&&pilihan!=="beras",pakaiBeras=!hanya&&pilihan!=="uang",campur=pilihan==="dua";
    /* otomatis hanya bila fitrah dan besaran periode sudah diisi */
    var bisa=hasilan?zp>0:fidyah?pilihan==="uang"&&tarif>0&&hari>0:fitrah&&(!pakaiUang||p.uang_per_jiwa>0)&&(!pakaiBeras||p.beras_per_jiwa>0),oto=bisa&&!manual;
    ubah.hidden=!bisa;ubah.textContent=manual?"Hitung otomatis":"Ubah jumlah";
    jb.hidden=!(campur&&oto);
    var nb=Math.min(+$("b-jb").value||0,jiwa),ju=campur?(nb>0?jiwa-nb:0):jiwa,jr=campur?nb:jiwa;
    uang.parentNode.hidden=!pakaiUang;$("k-beras").hidden=!pakaiBeras;
    if(pakaiUang)isi(uang,hasilan?zp:fidyah?hari*tarif:ju*p.uang_per_jiwa,oto);else uang.value="";
    if(pakaiBeras)isi(beras,jr*p.beras_per_jiwa,oto);else beras.value="";
    qz.hidden=!nonTunai;
    if(panel)panel.querySelectorAll(".qris,p").forEach(function(n){n.hidden=hanya||$("b-cara").value!=="qris"});
  }
  f.addEventListener("input",segar);
  f.addEventListener("change",segar);
  f.addEventListener("reset",function(){setTimeout(function(){
    if(panel){saja=false;tombol.hidden=cara.hidden=false;panel.hidden=true;tombol.textContent="Tambah infaq";tombol.setAttribute("aria-expanded","false")}
    delete uang.dataset.oto;delete beras.dataset.oto;pilihan="uang";manual=false;segar()})});
  /* sebelum disimpan: segarkan besaran dan catat bila infaq lewat QRIS */
  f.querySelector("button.utama").addEventListener("click",function(){
    segar();
    var tanda="Infaq via QRIS/transfer",isi=ket.value.split(" | ").filter(function(s){return s&&s!==tanda});
    if(!saja&&infaq&&infaq.value&&$("b-cara").value==="qris")isi.unshift(tanda);
    ket.value=isi.join(" | ").slice(0,300)});
  segar();
}

addEventListener("online",ambilAcuan);
ambilAcuan();
new MutationObserver(pasang).observe($("isi"),{childList:true});
pasang();
})();
