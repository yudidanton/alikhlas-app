/* Panel unit Masjid: profil, petugas Jumat, laporan keuangan. Data disimpan di tab majelis (kunci ms_*). */
(function(){
MAS.kontak.forEach(function(k){k.n=String(k.n).replace("Hidayatullah","Hidayatulloh")});
var bidangTeks=function(a){return a.map(function(x){return x[0]+": "+x[1].join("; ")}).join("\n")};
var D={periode:DKM_PERIODE,pembina:DKM_PEMBINA.join("\n"),harian:DKM_HARIAN.map(function(x){return x.join(" | ")}).join("\n"),bidang:bidangTeks(DKM_BIDANG),
 nama:MAS.nama,alamat:MAS.alamat,sejarah:MAS.sejarah.join("\n\n"),kegiatan:MAS.kegiatan.join("\n"),
 kontak:MAS.kontak.map(function(k){return [k.j,k.n,k.hp,k.u].join(" | ")}).join("\n")};
var F={
 msProfil:["ms_profil","Profil masjid",[["nama","Nama masjid"],["alamat","Alamat"],["sejarah","Sejarah (pisahkan paragraf dengan baris kosong)",1],["visi","Visi",1],["misi","Misi (satu per baris)",1],["kegiatan","Kegiatan (satu per baris)",1],["periode","Masa khidmat DKM"],["pembina","Pembina dan penasihat (satu per baris)",1],["harian","Pengurus harian (Jabatan | Nama | tautan foto)",1],["bidang","Bidang (Nama bidang: anggota; anggota)",1],["kontak","Kontak (Jabatan | Nama | Nomor HP | Keperluan)",1]]],
 msJumat:["ms_jumat","Petugas Jumat",[["jadwal","Satu Jumat per baris: Tanggal | Khatib | Imam | Muadzin",1]]],
 msKeu:["ms_keuangan","Laporan keuangan masjid",[["per","Data per tanggal"],["masuk","Pemasukan"],["keluar","Pengeluaran"],["saldo","Saldo"],["dokumen","Tautan dokumen rincian (https)"]]]};
ADM_PERLU.layanan="dkm";ADM_PERLU.msProfil="dkm";ADM_PERLU.msJumat="dkm";ADM_PERLU.msKeu="masjid";
ADM_MASJID.push("artikel","kiriman","msProfil","msJumat","msKeu");ADM_KEUANGAN.push("msProfil","msJumat","msKeu");
var render=admRender;
admRender=function(){
 var f=F[ADM.view];if(!ADM.tok||!f)return render();
 var b=$("pb-login");$("pt-login").textContent=f[1];
 if(!admBoleh(ADM_PERLU[ADM.view])){ADM.view="menu";return render()}
 if(!ADM.data){b.innerHTML=KOSONG("Memuat data…");admMuat().then(admRender).catch(function(e){admGalat(e,true)});return}
 var v=(ADM.data.mm||{})[f[0]]||{};
 b.innerHTML=admAtas("menu","Panel pengurus")+'<div class="pc">'+f[2].map(function(x){var id="ms-"+x[0],s=esc(v[x[0]]||(f[0]==="ms_profil"&&D[x[0]])||"");
  return '<label class="lb" for="'+id+'" style="margin-top:14px">'+x[1]+'</label>'+(x[2]?'<textarea class="fld" id="'+id+'" style="min-height:110px">'+s+'</textarea>':'<input class="fld" id="'+id+'" value="'+s+'">')}).join("")+'</div><button type="button" class="btn2 pri" id="ms-simpan" style="width:100%;margin-top:14px">Simpan</button>';
 $("ms-simpan").onclick=function(){admJalan($("ms-simpan"),"Menyimpan…",async function(){try{var n={};f[2].forEach(function(x){n[x[0]]=$("ms-"+x[0]).value});await api("simpanMasjid",{kunci:f[0],nilai:n});await admSegar();say("Tersimpan")}catch(e){admGalat(e)}})};
 admIkat(b)};
var baris=function(t){return String(t||"").split("\n").map(function(x){return x.trim()}).filter(Boolean)};
var kolom=function(t){return baris(t).map(function(x){return x.split("|").map(function(y){return y.trim()})})};
var data=function(k){return (DATA&&DATA.majelis&&DATA.majelis[k])||{}};
function terap(){var p=data("ms_profil");
 MAS.nama=p.nama||D.nama;MAS.alamat=p.alamat||D.alamat;
 MAS.sejarah=(p.sejarah||D.sejarah).split(/\n\s*\n/).filter(Boolean);MAS.kegiatan=baris(p.kegiatan||D.kegiatan);
 DKM_PERIODE=esc(p.periode||D.periode);DKM_PEMBINA=baris(p.pembina||D.pembina);
 DKM_HARIAN=kolom(p.harian||D.harian).map(function(x){return [esc(x[0]),x[1]||"",x[2]||""]});
 DKM_BIDANG=baris(p.bidang||D.bidang).map(function(x){var i=x.indexOf(":");return [esc(i<0?x:x.slice(0,i)),i<0?[]:x.slice(i+1).split(";").map(function(y){return y.trim()}).filter(Boolean)]});
 if(p.kontak){MAS.turun=false;MAS.kontak=kolom(p.kontak).map(function(x){return {j:x[0],n:x[1]||"",hp:x[2]||"",u:x[3]||""}})}
 tukarUnit(mm())}
var mj=mjTerap;mjTerap=function(){mj();terap()};
var tm=tmRender;
tmRender=function(pb){tm(pb);
 var kartu=function(j,isi){pb.insertAdjacentHTML("beforeend",'<div class="pc"><h3>'+j+'</h3>'+isi+'</div>')};
 var row=function(a,c){return '<div class="vrow"><span>'+esc(a)+'</span><b>'+esc(c)+'</b></div>'};
 if(tmTab==="pengurus"){var foto=DKM_HARIAN.filter(function(x){return /^https:\/\//.test(x[2])});
  if(foto.length)kartu("Foto pengurus",foto.map(function(x){return '<p><img src="'+esc(gbrUrl(x[2],400))+'" alt="'+esc(x[1])+'" referrerpolicy="no-referrer" style="max-width:120px;border-radius:12px"><br>'+esc(x[1])+'</p>'}).join(""));return}
 var p=data("ms_profil"),j=kolom(data("ms_jumat").jadwal),k=data("ms_keuangan");
 if(p.visi)kartu("Visi","<p>"+esc(p.visi)+"</p>");
 if(p.misi)kartu("Misi",'<ul class="kb-tips">'+baris(p.misi).map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+"</ul>");
 if(j.length)kartu("Petugas Jumat",j.map(function(x){return row(x[0],"Khatib: "+(x[1]||"-")+" · Imam: "+(x[2]||"-")+" · Muadzin: "+(x[3]||"-"))}).join(""));
 if(k.saldo||k.masuk)kartu("Keuangan masjid",row("Data per",k.per||"-")+row("Pemasukan",k.masuk||"-")+row("Pengeluaran",k.keluar||"-")+row("Saldo",k.saldo||"-")+(/^https:\/\//.test(k.dokumen||"")?'<a class="lnk" href="'+esc(k.dokumen)+'" target="_blank" rel="noopener">Lihat rincian</a>':""))};
mjTerap();
})();
