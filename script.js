const ADMIN_WA = "6285820001352"; 

/* ================= STORAGE KEYS ================= */
const LS = {
  USERS: "kostapp_users_v2",
  SESSION: "kostapp_session_v2",
  KOSTS: "kostapp_kosts_v2",
  BOOKINGS: "kostapp_bookings_v2"
  TRANSACTIONS: "kostapp_transactions_v1",
  RECEIPTS: "kostapp_receipts_v1"
};

/* ================= UTIL ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function uid(prefix="id"){ return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`; }
function nowISO(){ return new Date().toISOString(); }
function formatIDR(n){ return "Rp " + new Intl.NumberFormat("id-ID").format(Number(n||0)); }
function avatarUrl(name){
  const n = encodeURIComponent(name || "User");
  return `https://ui-avatars.com/api/?name=${n}&background=00875A&color=fff&rounded=true&size=128`;
}
function safeParse(key, fallback){
  try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch{ return fallback; }
}
function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

function toast(msg, ms=2200){
  const el = $("#toast"); if(!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(()=> el.classList.remove("show"), ms);
}
function lockBody(on){ document.body.classList.toggle("modal-open", !!on); }

/* ================= SEED DATA ================= */
const kostSeedData = [
  {
    id: 1, name: "Kost Navi", type: "Putri", loc: "Ketapang", price: 1200000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/WhatsApp-Image-2024-03-13-at-12.38.43-768x513.jpeg",
    fac: ["WiFi 5Ghz", "AC Inverter", "K. Mandi Dalam", "Water Heater"],
    rating: 4.9, reviews: 214, verified: true, promo: true, createdAt: nowISO(), updatedAt: nowISO()
  },
  {
    id: 2, name: "Kost Liquid", type: "Campur", loc: "Kubu Raya", price: 2500000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/WhatsApp-Image-2024-03-13-at-12.38.42-1-768x513.jpeg",
    fac: ["Smart TV", "Kulkas Pribadi", "Parkir Mobil", "Gym"],
    rating: 4.7, reviews: 156, verified: true, promo: false, createdAt: nowISO(), updatedAt: nowISO()
  },
  {
    id: 3, name: "Kost Evos", type: "Putra", loc: "Singkawang", price: 850000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/WhatsApp-Image-2024-03-13-at-12.38.43-1-768x512.jpeg",
    fac: ["WiFi", "Meja Belajar", "Cleaning Service", "Dapur Umum"],
    rating: 4.8, reviews: 89, verified: false, promo: false, createdAt: nowISO(), updatedAt: nowISO()
  },
  {
    id: 4, name: "Kost Alter Ego", type: "Campur", loc: "Sambas", price: 3200000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/15-Rekomendasi-Ide-Desain-Kamar-Tidur-Minimalis-yang-Populer-Ala-Korea.webp",
    fac: ["Full Furnished", "Pool", "Security 24J", "Netflix"],
    rating: 4.9, reviews: 342, verified: true, promo: true, createdAt: nowISO(), updatedAt: nowISO()
  },
  {
    id: 5, name: "Kost Aurora", type: "Putri", loc: "Sintang", price: 1500000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/15-Rekomendasi-Ide-Desain-Kamar-Tidur-Minimalis-yang-Populer-Scandinavian.webp",
    fac: ["View Bagus", "Balkon", "Access Card", "Laundry"],
    rating: 4.6, reviews: 203, verified: true, promo: false, createdAt: nowISO(), updatedAt: nowISO()
  },
  {
    id: 6, name: "Kost Onic", type: "Putra", loc: "Pontianak", price: 950000,
    img: "https://shila.co.id/wp-content/uploads/2024/03/15-Rekomendasi-Ide-Desain-Kamar-Tidur-Minimalis-yang-Populer-Aksen-Kayu.webp",
    fac: ["WiFi Kencang", "Bebas Jam Malam", "Parkir Motor", "Rooftop"],
    rating: 4.8, reviews: 167, verified: false, promo: false, createdAt: nowISO(), updatedAt: nowISO()
  }
];

/* ================= STATE ================= */
let kostData = [];
let currentKostId = null;

/* ================= AUTH ================= */
function getUsers(){ return safeParse(LS.USERS, []); }
function setUsers(users){ save(LS.USERS, users); }

function seedAdminIfNeeded(){
  const users = getUsers();
  if (users.some(u => u.role === "admin")) return;

  users.push({
    id: uid("user"),
    name: "Admin KostApp",
    username: "admin",
    contact: "admin@kostapp.id",
    password: "Admin123!", // demo only
    photo: avatarUrl("Admin KostApp"),
    role: "admin",
    createdAt: nowISO()
  });
  setUsers(users);
}

function setSession(userId, remember){
  save(LS.SESSION, { userId, remember: !!remember, createdAt: nowISO() });
}
function clearSession(){ localStorage.removeItem(LS.SESSION); }
function getSessionUser(){
  const s = safeParse(LS.SESSION, null);
  if (!s?.userId) return null;
  return getUsers().find(u => u.id === s.userId) || null;
}
function isAdmin(){
  const u = getSessionUser();
  return !!u && u.role === "admin";
}
function requireLogin(actionName="melanjutkan"){
  const u = getSessionUser();
  if (u) return u;
  openAuthModal("login");
  toast(`Silakan masuk untuk ${actionName}.`);
  return null;
}

/* ================= DATA: KOSTS ================= */
function loadKosts(){
  const fromLS = safeParse(LS.KOSTS, null);
  if (Array.isArray(fromLS) && fromLS.length) return fromLS;
  save(LS.KOSTS, kostSeedData);
  return kostSeedData;
}
function saveKosts(data){
  kostData = data;
  save(LS.KOSTS, data);
}

/* ================= FAVORITES ================= */
function favKey(userId){ return `kostapp_fav_v2_${userId}`; }
function getFavIds(userId){ return safeParse(favKey(userId), []); }
function setFavIds(userId, ids){ save(favKey(userId), ids); }
function isFav(userId, kostId){ return getFavIds(userId).includes(Number(kostId)); }
function toggleFav(userId, kostId){
  const id = Number(kostId);
  const ids = getFavIds(userId);
  const i = ids.indexOf(id);
  if (i >= 0) ids.splice(i, 1); else ids.push(id);
  setFavIds(userId, ids);
  return ids;
}

/* ================= BOOKINGS ================= */
function getBookings(){ return safeParse(LS.BOOKINGS, []); }
function setBookings(b){ save(LS.BOOKINGS, b); }
function addBooking(b){
  const all = getBookings();
  all.unshift(b);
  setBookings(all);
}

/* ================= MODAL BASE ================= */
function openModal(sel){
  const el = $(sel); if(!el) return;
  el.classList.add("active");
  el.setAttribute("aria-hidden", "false");
  lockBody(true);
}
function closeModal(sel){
  const el = $(sel); if(!el) return;
  el.classList.remove("active");
  el.setAttribute("aria-hidden", "true");
  const anyActive = $$(".modal-overlay.active, .legal-modal-overlay.active").length > 0;
  lockBody(anyActive);
}

/* ================= LEGAL ================= */
function openLegalModal(type){
  const titles = { syarat:"Syarat & Ketentuan", privasi:"Kebijakan Privasi", hakcipta:"Hak Cipta" };
  const contents = {
    syarat: `
      <h3>Syarat & Ketentuan</h3>
      <ul>
        <li>Pengguna wajib mengisi data dengan benar.</li>
        <li>Booking dicatat di aplikasi dan diteruskan ke admin via WhatsApp.</li>
        <li>Promo & ketersediaan tergantung pemilik kost.</li>
      </ul>`,
    privasi: `
      <h3>Kebijakan Privasi</h3>
      <ul>
        <li>Data akun & aktivitas tersimpan di perangkat (localStorage) untuk demo.</li>
        <li>Untuk versi produksi, data disimpan di server dengan keamanan lebih baik.</li>
      </ul>`,
    hakcipta: `
      <h3>Hak Cipta</h3>
      <p><b>© 2026 KostApp</b>. Seluruh hak cipta dilindungi.</p>`
  };

  $("#legalTitle").textContent = titles[type] || "Legal";
  $("#legalContent").innerHTML = contents[type] || "<p>Konten tidak tersedia.</p>";
  const overlay = $("#legalModal");
  overlay.classList.add("active");
  overlay.setAttribute("aria-hidden","false");
  lockBody(true);
}
function closeLegalModal(){
  const overlay = $("#legalModal");
  overlay.classList.remove("active");
  overlay.setAttribute("aria-hidden","true");
  const anyActive = $$(".modal-overlay.active, .legal-modal-overlay.active").length > 0;
  lockBody(anyActive);
}

/* ================= ROUTER ================= */
const routeMap = {
  home: "#/home",
  promo: "#/promo",
  favorit: "#/favorit",
  pesanan: "#/pesanan",
  "pusat-bantuan": "#/pusat-bantuan",
  "tentang-kami": "#/tentang-kami",
  karier: "#/karier",
  blog: "#/blog",
  partner: "#/partner",
  "verifikasi-kost": "#/verifikasi-kost",
  admin: "#/admin",
  "cari-kost": "#/cari-kost"
};

function setActiveRoute(routeName){
  const all = $$(".route");
  all.forEach(r => r.classList.remove("active"));

  // special route: cari-kost = home + scroll
  if (routeName === "cari-kost"){
    $("#route-home")?.classList.add("active");
    setTimeout(()=> $("#searchWidget")?.scrollIntoView({behavior:"smooth"}), 120);
    return;
  }

  const id = `route-${routeName}`;
  const target = document.getElementById(id);
  if (target) {
    target.classList.add("active");
    window.scrollTo({top:0, behavior:"smooth"});
  } else {
    $("#route-home")?.classList.add("active");
  }

  // side effects
  if (routeName === "favorit") renderFavorites();
  if (routeName === "promo") renderPromoPage();
  if (routeName === "pesanan") renderMyBookings();
  if (routeName === "admin") renderAdmin();
}

function parseHashRoute(){
  const h = (location.hash || "#/home").replace("#/","");
  return h || "home";
}

function router(){
  const routeName = parseHashRoute();

  // protect admin
  if (routeName === "admin" && !isAdmin()){
    toast("Akses admin ditolak. Silakan login sebagai admin.");
    location.hash = "#/home";
    return;
  }

  setActiveRoute(routeName);
  $("#navMenu")?.classList.remove("active");
}

/* ================= UI: Reveal ================= */
function initReveal(){
  const reveals = $$(".reveal");
  if (!("IntersectionObserver" in window)){
    reveals.forEach(el => el.classList.add("active"));
    return;
  }
  const ob = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add("active"); });
  }, {threshold:0.12});
  reveals.forEach(el => ob.observe(el));
}

/* ================= GRID RENDER ================= */
function applySort(data, sortKey){
  const arr = [...data];
  if (sortKey === "harga-asc") arr.sort((a,b)=>a.price-b.price);
  else if (sortKey === "harga-desc") arr.sort((a,b)=>b.price-a.price);
  else if (sortKey === "rating-desc") arr.sort((a,b)=>b.rating-a.rating);
  else {
    // rekomendasi: promo+verified+rating
    arr.sort((a,b)=>{
      const score = (k)=> (k.promo?2:0) + (k.verified?1:0) + (k.rating||0);
      return score(b)-score(a);
    });
  }
  return arr;
}

function filteredKost(){
  const loc = $("#sLoc")?.value || "all";
  const type = $("#sType")?.value || "all";
  const price = $("#sPrice")?.value || "all";
  let data = kostData.filter(k=>{
    const locMatch = loc==="all" || k.loc===loc;
    const typeMatch = type==="all" || k.type===type;
    const priceMatch =
      price==="all" ||
      (price==="1" && k.price < 1000000) ||
      (price==="2" && k.price >= 1000000 && k.price <= 2000000) ||
      (price==="3" && k.price > 2000000);
    return locMatch && typeMatch && priceMatch;
  });

  const sortKey = $("#sSort")?.value || "rekom";
  data = applySort(data, sortKey);

  $("#resultCount") && ($("#resultCount").textContent = `Menampilkan ${data.length} kost`);
  return data;
}

function renderGrid(data, targetId="kostGrid"){
  const grid = document.getElementById(targetId);
  if(!grid) return;
  grid.innerHTML = "";

  if (targetId === "kostGrid"){
    $("#emptyState").style.display = data.length ? "none" : "block";
  }

  const user = getSessionUser();

  data.forEach((k, idx)=>{
    const card = document.createElement("div");
    card.className = "kost-card";
    card.addEventListener("click", ()=> openKostModal(k.id));

    const favActive = user ? isFav(user.id, k.id) : false;

    card.innerHTML = `
      <div class="card-image">
        <img src="${k.img}" alt="${k.name}" loading="lazy">
        <div class="card-badge">${k.type}</div>
        ${k.verified ? `<div class="badge-verified"><i class="fa-solid fa-circle-check"></i> Verified</div>` : ``}
        ${k.promo ? `<div class="badge-promo"><i class="fa-solid fa-bolt"></i> Promo</div>` : ``}
        <button class="fav-btn ${favActive ? "active":""}" type="button" aria-label="Favorit">
          <i class="${favActive ? "fa-solid":"fa-regular"} fa-heart"></i>
        </button>
      </div>
      <div class="card-content">
        <div class="card-meta">
          <i class="fa-solid fa-location-dot"></i><span>${k.loc}</span>
          <i class="fa-solid fa-star rating-star"></i><span>${Number(k.rating||0).toFixed(1)}</span>
        </div>
        <h3 class="card-title">${k.name}</h3>
        <div class="card-price">${formatIDR(k.price)} <span>/bln</span></div>
      </div>
    `;

    const favBtn = $(".fav-btn", card);
    favBtn.addEventListener("click",(e)=>{
      e.stopPropagation();
      const u = requireLogin("menyimpan favorit");
      if(!u) return;
      const ids = toggleFav(u.id, k.id);
      const active = ids.includes(k.id);
      favBtn.classList.toggle("active", active);
      $("i", favBtn).className = `${active ? "fa-solid":"fa-regular"} fa-heart`;
      toast(active ? "Ditambahkan ke favorit." : "Dihapus dari favorit.");
      if (currentKostId === k.id) syncModalFav();
    });

    grid.appendChild(card);
    setTimeout(()=> card.classList.add("show"), 80 + idx*60);
  });
}

function handleSearch(){
  const data = filteredKost();
  renderGrid(data, "kostGrid");
  $("#listing")?.scrollIntoView({behavior:"smooth"});
}

/* ================= KOST MODAL + BOOKING ================= */
function openKostModal(id){
  const k = kostData.find(x => x.id === Number(id));
  if(!k) return;
  currentKostId = k.id;

  $("#mImg").src = k.img;
  $("#mBadge").textContent = k.type;
  $("#mName").textContent = k.name;
  $("#mLoc").innerHTML = `<i class="fa-solid fa-location-dot"></i> ${k.loc}`;
  $("#mRating").textContent = Number(k.rating||0).toFixed(1);
  $("#mReviews").textContent = k.reviews || 0;

  // pills
  $("#mVerifiedPill").style.display = k.verified ? "inline-flex" : "none";
  $("#mPromoPill").style.display = k.promo ? "inline-flex" : "none";

  // facilities
  const fac = $("#mFac");
  fac.innerHTML = "";
  (k.fac||[]).forEach(f=>{
    const t = document.createElement("span");
    t.className = "tag";
    t.innerHTML = `<i class="fa-solid fa-check"></i> ${f}`;
    fac.appendChild(t);
  });

  // reset
  $$('input[name="payment"]').forEach(r=> r.checked=false);
  $("#mMonths").value = "1";

  // price
  $("#mPrice").textContent = formatIDR(k.price);
  updateModalPricing();

  // fav
  syncModalFav();

  openModal("#modalKost");
}

function updateModalPricing(){
  const k = kostData.find(x => x.id === Number(currentKostId));
  if(!k) return;

  const months = Number($("#mMonths").value || 1);
  const subtotal = k.price * months;

  // simple promo logic: if promo true => 10% discount for >=3 months
  let discount = 0;
  if (k.promo && months >= 3){
    discount = Math.round(subtotal * 0.10);
  }

  const total = subtotal - discount;

  $("#mSubtotal").textContent = formatIDR(subtotal);
  $("#mDiscount").textContent = "- " + formatIDR(discount);
  $("#mTotal").textContent = formatIDR(total);
}

function closeKostModal(){
  closeModal("#modalKost");
  currentKostId = null;
}

function syncModalFav(){
  const btn = $("#btnFavInModal");
  const u = getSessionUser();
  if(!btn){ return; }
  if(!u || !currentKostId){
    btn.classList.remove("active");
    $("i", btn).className = "fa-regular fa-heart";
    return;
  }
  const active = isFav(u.id, currentKostId);
  btn.classList.toggle("active", active);
  $("i", btn).className = `${active ? "fa-solid":"fa-regular"} fa-heart`;
}

function processBooking(){
  const u = requireLogin("booking");
  if(!u) return;

  const payment = $('input[name="payment"]:checked')?.value;
  if(!payment){ toast("Pilih metode pembayaran dulu."); return; }

  const k = kostData.find(x => x.id === Number(currentKostId));
  if(!k){ toast("Data kost tidak ditemukan."); return; }

  const months = Number($("#mMonths").value || 1);
  const subtotal = k.price * months;
  const discount = (k.promo && months >= 3) ? Math.round(subtotal * 0.10) : 0;
  const total = subtotal - discount;

  const booking = {
    id: uid("booking"),
    createdAt: nowISO(),
    status: "pending",
    userId: u.id,
    userName: u.name,
    username: u.username,
    contact: u.contact,
    kostId: k.id,
    kostName: k.name,
    loc: k.loc,
    type: k.type,
    months,
    payment,
    subtotal,
    discount,
    total
  };
  addBooking(booking);

const tx = transactionService.create({
  bookingId: booking.id,
  userId: u.id,
  amount: total
});

openPaymentScanner(tx);

  const msg =
`Halo Admin! Saya ingin booking:
- Kost: ${k.name} (${k.loc})
- Tipe: ${k.type}
- Durasi: ${months} bulan
- Subtotal: ${formatIDR(subtotal)}
- Diskon: ${formatIDR(discount)}
- Total: ${formatIDR(total)}
- Metode Bayar: ${payment}

Data Pemesan:
- Nama: ${u.name}
- Username: @${u.username}
- Kontak: ${u.contact}`;

  window.open(`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  toast("Booking dicatat & WhatsApp dibuka.");
  closeKostModal();
}

/* ================= AUTH UI ================= */
function renderAuthArea(){
  const area = $("#authArea"); if(!area) return;
  const u = getSessionUser();

  if(!u){
    area.innerHTML = `<button class="btn-nav-primary" id="btnOpenAuth">Masuk / Daftar</button>`;
    $("#btnOpenAuth")?.addEventListener("click", ()=> openAuthModal("login"));
    return;
  }

  area.innerHTML = `
    <div class="user-menu" id="userMenu">
      <button class="user-chip" id="btnUserChip" type="button" aria-label="Menu user">
        <img class="user-avatar" src="${u.photo || avatarUrl(u.name)}" alt="Foto profil">
        <div style="display:flex; flex-direction:column; align-items:flex-start; line-height:1.1;">
          <span class="user-name">${u.name}</span>
          <span class="user-role">@${u.username}${u.role==="admin" ? " • admin" : ""}</span>
        </div>
        <i class="fa-solid fa-chevron-down" style="margin-left:6px; color:#6B778C;"></i>
      </button>

      <div class="user-dropdown" id="userDropdown">
        <a href="#/favorit"><i class="fa-regular fa-heart"></i> Favorit</a>
        <a href="#/pesanan"><i class="fa-solid fa-receipt"></i> Pesanan Saya</a>
        ${u.role==="admin" ? `<a href="#/admin"><i class="fa-solid fa-gauge"></i> Admin Dashboard</a>` : ``}
        <button type="button" id="btnLogout" class="danger"><i class="fa-solid fa-right-from-bracket"></i> Keluar</button>
      </div>
    </div>
  `;

  $("#btnUserChip")?.addEventListener("click",(e)=>{
    e.stopPropagation();
    $("#userDropdown")?.classList.toggle("active");
  });
  $("#btnLogout")?.addEventListener("click", ()=>{
    clearSession();
    renderAuthArea();
    toast("Berhasil logout.");
    location.hash = "#/home";
  });
}

function openAuthModal(tab){
  openModal("#modalAuth");
  setAuthTab(tab);
}
function closeAuthModal(){ closeModal("#modalAuth"); }

function setAuthTab(tab){
  const login = tab === "login";
  $("#tabLogin").classList.toggle("active", login);
  $("#tabRegister").classList.toggle("active", !login);
  $("#loginForm").classList.toggle("hidden", !login);
  $("#registerForm").classList.toggle("hidden", login);
  $("#authTitle").textContent = login ? "Selamat Datang Kembali" : "Buat Akun Baru";
  $("#authSubtitle").textContent = login ? "Masuk untuk booking, favorit, dan pesanan" : "Daftar agar bisa booking & simpan favorit";
}

async function fileToDataUrl(file){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = ()=> resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function initAuth(){
  $("#tabLogin")?.addEventListener("click", ()=> setAuthTab("login"));
  $("#tabRegister")?.addEventListener("click", ()=> setAuthTab("register"));
  $("#btnOpenAuth")?.addEventListener("click", ()=> openAuthModal("login"));
  $("#btnCloseAuth")?.addEventListener("click", closeAuthModal);

  $$(".toggle-password").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const input = btn.closest(".password-wrapper")?.querySelector("input");
      const icon = btn.querySelector("i");
      if(!input) return;
      const toText = input.type === "password";
      input.type = toText ? "text" : "password";
      icon.classList.toggle("fa-eye", !toText);
      icon.classList.toggle("fa-eye-slash", toText);
    });
  });

  $("#forgotLink")?.addEventListener("click",(e)=>{
    e.preventDefault();
    toast("Demo: reset password butuh backend/email.");
  });

  $("#loginForm")?.addEventListener("submit",(e)=>{
    e.preventDefault();
    const identity = $("#loginIdentity").value.trim();
    const pass = $("#loginPassword").value;

    const users = getUsers();
    const user = users.find(u =>
      u.contact.toLowerCase?.() === identity.toLowerCase?.() ||
      u.username.toLowerCase() === identity.toLowerCase()
    ) || users.find(u => u.contact === identity);

    if(!user || user.password !== pass){
      toast("Login gagal. Cek data yang kamu masukkan.");
      return;
    }

    setSession(user.id, $("#rememberMe").checked);
    renderAuthArea();
    closeAuthModal();
    toast(`Selamat datang, ${user.name}!`);
    if (user.role === "admin") location.hash = "#/admin";
  });

  $("#registerForm")?.addEventListener("submit", async (e)=>{
    e.preventDefault();
    const name = $("#regName").value.trim();
    const username = $("#regUsername").value.trim();
    const contact = $("#regContact").value.trim();
    const pass = $("#regPassword").value;
    const url = $("#regPhotoUrl").value.trim();
    const file = $("#regPhotoFile").files?.[0] || null;

    if(username.length < 4 || !/^[a-zA-Z0-9_]+$/.test(username)){
      toast("Username tidak valid (min 4, hanya huruf/angka/_).");
      return;
    }
    if(pass.length < 6){
      toast("Password minimal 6 karakter.");
      return;
    }

    const users = getUsers();
    if(users.some(u => u.username.toLowerCase() === username.toLowerCase())){
      toast("Username sudah dipakai."); return;
    }
    if(users.some(u => u.contact.toLowerCase?.() === contact.toLowerCase?.())){
      toast("Kontak sudah dipakai."); return;
    }

    let photo = url || "";
    if(!photo && file){
      try{ photo = await fileToDataUrl(file); }
      catch{ photo = ""; }
    }
    if(!photo) photo = avatarUrl(name);

    const newUser = {
      id: uid("user"),
      name, username, contact,
      password: pass, // demo only
      photo,
      role: "user",
      createdAt: nowISO()
    };
    users.push(newUser);
    setUsers(users);

    setSession(newUser.id, true);
    renderAuthArea();
    closeAuthModal();
    toast("Akun berhasil dibuat.");
  });
}

/* ================= FAVORIT PAGE ================= */
function renderFavorites(){
  const u = getSessionUser();
  const grid = $("#favGrid");
  const empty = $("#favEmpty");
  const btnClear = $("#btnClearFav");
  if(!grid || !empty || !btnClear) return;

  if(!u){
    grid.innerHTML = "";
    empty.style.display = "block";
    empty.querySelector("h3").textContent = "Masuk untuk melihat favorit";
    empty.querySelector("p").textContent = "Favorit tersimpan per akun.";
    btnClear.disabled = true;
    btnClear.style.opacity = .6;
    return;
  }
  btnClear.disabled = false;
  btnClear.style.opacity = 1;

  const ids = getFavIds(u.id);
  const items = kostData.filter(k => ids.includes(k.id));
  if(!items.length){
    grid.innerHTML = "";
    empty.style.display = "block";
    empty.querySelector("h3").textContent = "Belum ada favorit";
    empty.querySelector("p").textContent = "Tekan ikon hati pada kartu kost untuk menyimpan.";
    return;
  }
  empty.style.display = "none";
  renderGrid(items, "favGrid");
}

/* ================= MY BOOKINGS ================= */
function renderMyBookings(){
  const tbody = $("#myBookingsTbody");
  if(!tbody) return;

  const u = getSessionUser();
  if(!u){
    tbody.innerHTML = `<tr><td colspan="6" class="muted">Silakan login untuk melihat pesanan.</td></tr>`;
    return;
  }

  const my = getBookings().filter(b => b.userId === u.id);
  if(!my.length){
    tbody.innerHTML = `<tr><td colspan="6" class="muted">Belum ada pesanan.</td></tr>`;
    return;
  }

  tbody.innerHTML = "";
  my.forEach(b=>{
    const t = new Date(b.createdAt).toLocaleString("id-ID");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${t}</td>
      <td><b>${b.kostName}</b><br><span class="muted">${b.loc} • ${b.type}</span></td>
      <td>${b.months} bulan</td>
      <td>${b.payment}</td>
      <td><b>${formatIDR(b.total)}</b></td>
      <td><span class="status ${b.status}">${b.status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

/* ================= PROMO PAGE ================= */
function renderPromoPage(){
  const grid = $("#promoGrid"); if(!grid) return;
  const promos = kostData.filter(k => k.promo);
  grid.innerHTML = "";

  if(!promos.length){
    grid.innerHTML = `<div class="card-mini"><div class="title">Belum ada promo aktif</div><div class="meta">Cek lagi nanti ya.</div></div>`;
    return;
  }

  promos.forEach(k=>{
    const el = document.createElement("div");
    el.className = "card-mini";
    el.innerHTML = `
      <div class="title"><i class="fa-solid fa-bolt" style="color:var(--accent)"></i> ${k.name}</div>
      <div class="meta">${k.loc} • ${formatIDR(k.price)}/bln</div>
      <div class="meta">Diskon 10% untuk sewa ≥ 3 bulan</div>
      <div class="cta"><button class="btn-mini" data-open-kost="${k.id}">Lihat</button></div>
    `;
    grid.appendChild(el);
  });
}

/* ================= ADMIN ================= */
function setAdminTab(tab){
  $$(".admin-tabs .tab").forEach(b => b.classList.toggle("active", b.dataset.adminTab === tab));
  $$(".admin-panels .panel").forEach(p => p.classList.toggle("active", p.id === `panel-${tab}`));
}

function renderAdminStats(){
  const el = $("#adminStats"); if(!el) return;
  const users = getUsers();
  const bookings = getBookings();
  const pending = bookings.filter(b => b.status === "pending").length;

  el.innerHTML = `
    <div class="stat"><div class="label">Total Kost</div><div class="value">${kostData.length}</div><div class="hint">Listing aktif</div></div>
    <div class="stat"><div class="label">Total Booking</div><div class="value">${bookings.length}</div><div class="hint">${pending} pending</div></div>
    <div class="stat"><div class="label">Total Users</div><div class="value">${users.length}</div><div class="hint">Termasuk admin</div></div>
    <div class="stat"><div class="label">Promo Aktif</div><div class="value">${kostData.filter(k=>k.promo).length}</div><div class="hint">Kost promo</div></div>
  `;
}

function renderAdminRecent(){
  const tbody = $("#adminRecentTbody"); if(!tbody) return;
  const bookings = getBookings().slice(0, 8);
  if(!bookings.length){
    tbody.innerHTML = `<tr><td colspan="4" class="muted">Belum ada aktivitas.</td></tr>`;
    return;
  }
  tbody.innerHTML = "";
  bookings.forEach(b=>{
    const t = new Date(b.createdAt).toLocaleString("id-ID");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${t}</td>
      <td><b>${b.userName}</b><br><span class="muted">@${b.username}</span></td>
      <td><b>${b.kostName}</b><br><span class="muted">${b.loc}</span></td>
      <td><span class="status ${b.status}">${b.status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

function renderAdminKostTable(){
  const tbody = $("#adminKostTbody"); if(!tbody) return;
  tbody.innerHTML = "";
  kostData.forEach(k=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>${k.name}</b></td>
      <td>${k.loc}</td>
      <td>${k.type}</td>
      <td>${formatIDR(k.price)}</td>
      <td>${k.verified ? "Ya" : "Tidak"}</td>
      <td>${k.promo ? "Ya" : "Tidak"}</td>
      <td>
        <button class="btn-mini" data-kost-action="edit" data-id="${k.id}"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn-mini danger" data-kost-action="del" data-id="${k.id}"><i class="fa-solid fa-trash"></i> Hapus</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function resetKostForm(){
  $("#kostId").value = "";
  $("#kostForm").reset();
  $("#kostImgPreview").style.display = "none";
  $("#kostImgPreview").src = "";
}

function nextKostId(){
  return kostData.reduce((m,k)=>Math.max(m, Number(k.id)), 0) + 1;
}

function adminEditKost(id){
  const k = kostData.find(x=> x.id === Number(id));
  if(!k) return;
  $("#kostId").value = k.id;
  $("#kostName").value = k.name;
  $("#kostType").value = k.type;
  $("#kostLoc").value = k.loc;
  $("#kostPrice").value = k.price;
  $("#kostImg").value = k.img;
  $("#kostFac").value = (k.fac||[]).join(", ");
  $("#kostRating").value = k.rating;
  $("#kostReviews").value = k.reviews;
  $("#kostVerified").value = String(!!k.verified);
  $("#kostPromo").value = String(!!k.promo);

  $("#kostImgPreview").src = k.img;
  $("#kostImgPreview").style.display = "block";

  toast("Mode edit aktif.");
  window.scrollTo({top:0, behavior:"smooth"});
}

function adminDeleteKost(id){
  const k = kostData.find(x=> x.id === Number(id));
  if(!k) return;
  if(!confirm(`Hapus "${k.name}"?`)) return;

  saveKosts(kostData.filter(x=>x.id !== Number(id)));
  toast("Kost dihapus.");

  renderAdmin();
  renderGrid(filteredKost(), "kostGrid");
}

function renderAdminBookings(){
  const tbody = $("#adminBookingTbody"); if(!tbody) return;
  const filter = $("#adminBookingFilter")?.value || "all";
  let bookings = getBookings();
  if (filter !== "all") bookings = bookings.filter(b => b.status === filter);

  if(!bookings.length){
    tbody.innerHTML = `<tr><td colspan="8" class="muted">Tidak ada booking.</td></tr>`;
    return;
  }

  tbody.innerHTML = "";
  bookings.forEach(b=>{
    const t = new Date(b.createdAt).toLocaleString("id-ID");
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${t}</td>
      <td><b>${b.userName}</b><br><span class="muted">@${b.username}</span></td>
      <td><b>${b.kostName}</b><br><span class="muted">${b.loc} • ${b.type}</span></td>
      <td>${b.months} bln</td>
      <td>${b.payment}</td>
      <td><b>${formatIDR(b.total)}</b></td>
      <td><span class="status ${b.status}">${b.status}</span></td>
      <td>
        <button class="btn-mini" data-book-action="approve" data-id="${b.id}">Approve</button>
        <button class="btn-mini" data-book-action="pending" data-id="${b.id}">Pending</button>
        <button class="btn-mini danger" data-book-action="cancel" data-id="${b.id}">Cancel</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderAdminUsers(){
  const tbody = $("#adminUsersTbody"); if(!tbody) return;
  const users = getUsers();
  tbody.innerHTML = "";
  users.forEach(u=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>${u.name}</b></td>
      <td>@${u.username}</td>
      <td>${u.contact}</td>
      <td>${u.role}</td>
      <td>${new Date(u.createdAt).toLocaleDateString("id-ID")}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderAdmin(){
  if(!isAdmin()) return;
  renderAdminStats();
  renderAdminRecent();
  renderAdminKostTable();
  renderAdminBookings();
  renderAdminUsers();
}

/* ================= EVENTS ================= */
function initEvents(){
  // hamburger
  $("#btnHamburger")?.addEventListener("click", ()=> $("#navMenu")?.classList.toggle("active"));

  // search
  $("#btnSearch")?.addEventListener("click", handleSearch);
  $("#sSort")?.addEventListener("change", ()=> renderGrid(filteredKost(), "kostGrid"));
  $("#btnResetFilter")?.addEventListener("click", ()=>{
    $("#sLoc").value = "all"; $("#sType").value = "all"; $("#sPrice").value = "all"; $("#sSort").value = "rekom";
    renderGrid(filteredKost(), "kostGrid");
    toast("Filter direset.");
  });

  $("#btnHeroRekom")?.addEventListener("click", ()=>{
    $("#listing")?.scrollIntoView({behavior:"smooth"});
  });

  // kost modal
  $("#btnCloseKostModal")?.addEventListener("click", closeKostModal);
  $("#btnBooking")?.addEventListener("click", processBooking);
  $("#mMonths")?.addEventListener("change", updateModalPricing);
  $("#btnFavInModal")?.addEventListener("click", ()=>{
    const u = requireLogin("menyimpan favorit"); if(!u || !currentKostId) return;
    toggleFav(u.id, currentKostId);
    syncModalFav();
    toast(isFav(u.id, currentKostId) ? "Ditambahkan ke favorit." : "Dihapus dari favorit.");
    renderGrid(filteredKost(), "kostGrid");
    if (parseHashRoute() === "favorit") renderFavorites();
  });

  // close overlays
  $$(".modal-overlay").forEach(ov=>{
    ov.addEventListener("click",(e)=>{ if(e.target===ov) closeModal("#"+ov.id); });
  });
  $("#legalModal")?.addEventListener("click",(e)=>{ if(e.target.id==="legalModal") closeLegalModal(); });

  // ESC
  document.addEventListener("keydown",(e)=>{
    if(e.key!=="Escape") return;
    if($("#modalKost")?.classList.contains("active")) closeKostModal();
    if($("#modalAuth")?.classList.contains("active")) closeAuthModal();
    if($("#legalModal")?.classList.contains("active")) closeLegalModal();
  });

  // click outside user dropdown
  document.addEventListener("click",(e)=>{
    if(!e.target.closest("#userMenu")) $("#userDropdown")?.classList.remove("active");
  });

  // legal delegation
  document.addEventListener("click",(e)=>{
    const a = e.target.closest("[data-legal]");
    if(!a) return;
    e.preventDefault();
    openLegalModal(a.dataset.legal);
  });
  $("#btnCloseLegal")?.addEventListener("click", closeLegalModal);

  // favorit clear
  $("#btnClearFav")?.addEventListener("click", ()=>{
    const u = getSessionUser();
    if(!u){ openAuthModal("login"); return; }
    if(!confirm("Hapus semua favorit?")) return;
    setFavIds(u.id, []);
    renderFavorites();
    renderGrid(filteredKost(), "kostGrid");
    toast("Favorit dibersihkan.");
  });

  // my bookings clear
  $("#btnClearMyBookings")?.addEventListener("click", ()=>{
    const u = getSessionUser();
    if(!u){ openAuthModal("login"); return; }
    if(!confirm("Bersihkan riwayat pesanan kamu di perangkat ini?")) return;
    const all = getBookings().filter(b => b.userId !== u.id);
    setBookings(all);
    renderMyBookings();
    toast("Riwayat pesanan dibersihkan.");
  });

  // promo page open kost
  document.addEventListener("click",(e)=>{
    const btn = e.target.closest("[data-open-kost]");
    if(!btn) return;
    const id = Number(btn.dataset.openKost);
    openKostModal(id);
  });

  /* ADMIN */
  $$(".admin-tabs .tab").forEach(btn=>{
    btn.addEventListener("click", ()=> setAdminTab(btn.dataset.adminTab));
  });

  $("#btnNewKost")?.addEventListener("click", ()=>{
    resetKostForm();
    toast("Form kost baru siap.");
  });

  $("#btnResetKostForm")?.addEventListener("click", resetKostForm);

  $("#kostImg")?.addEventListener("input", ()=>{
    const url = $("#kostImg").value.trim();
    if(!url){ $("#kostImgPreview").style.display="none"; return; }
    $("#kostImgPreview").src = url;
    $("#kostImgPreview").style.display = "block";
  });

  $("#kostForm")?.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(!isAdmin()){ toast("Akses admin ditolak."); return; }

    const idRaw = $("#kostId").value.trim();
    const isEdit = !!idRaw;

    const fac = $("#kostFac").value.split(",").map(s=>s.trim()).filter(Boolean);
    if(!fac.length){ toast("Fasilitas minimal 1 item."); return; }

    const payload = {
      id: isEdit ? Number(idRaw) : nextKostId(),
      name: $("#kostName").value.trim(),
      type: $("#kostType").value,
      loc: $("#kostLoc").value,
      price: Number($("#kostPrice").value),
      img: $("#kostImg").value.trim(),
      fac,
      rating: Number($("#kostRating").value),
      reviews: Number($("#kostReviews").value),
      verified: $("#kostVerified").value === "true",
      promo: $("#kostPromo").value === "true",
      createdAt: isEdit ? (kostData.find(k=>k.id===Number(idRaw))?.createdAt || nowISO()) : nowISO(),
      updatedAt: nowISO()
    };

    if(payload.rating < 0 || payload.rating > 5){ toast("Rating harus 0 - 5."); return; }

    let updated = [...kostData];
    if(isEdit) updated = updated.map(k => (k.id === payload.id ? payload : k));
    else updated.push(payload);

    saveKosts(updated);
    toast(isEdit ? "Kost diperbarui." : "Kost ditambahkan.");
    resetKostForm();

    renderAdmin();
    renderGrid(filteredKost(), "kostGrid");
    renderPromoPage();
  });

  // admin kost actions
  document.addEventListener("click",(e)=>{
    const btn = e.target.closest("[data-kost-action]");
    if(!btn) return;
    if(!isAdmin()) return;

    const act = btn.dataset.kostAction;
    const id = Number(btn.dataset.id);
    if(act === "edit") adminEditKost(id);
    if(act === "del") adminDeleteKost(id);
  });

  // admin booking filter
  $("#adminBookingFilter")?.addEventListener("change", renderAdminBookings);

  // admin booking actions
  document.addEventListener("click",(e)=>{
    const btn = e.target.closest("[data-book-action]");
    if(!btn) return;
    if(!isAdmin()) return;

    const id = btn.dataset.id;
    const act = btn.dataset.bookAction;
    const all = getBookings();
    const idx = all.findIndex(b => b.id === id);
    if(idx < 0) return;

    if(act === "approve") all[idx].status = "approved";
    if(act === "pending") all[idx].status = "pending";
    if(act === "cancel") all[idx].status = "canceled";

    setBookings(all);
    renderAdmin();
    if (parseHashRoute() === "pesanan") renderMyBookings();
    toast("Status booking diperbarui.");
  });

  // clear bookings
  $("#btnClearBookings")?.addEventListener("click", ()=>{
    if(!isAdmin()) return;
    if(!confirm("Bersihkan SEMUA booking lokal?")) return;
    setBookings([]);
    renderAdmin();
    toast("Booking dibersihkan.");
  });

  // close auth + legal buttons
  $("#btnCloseAuth")?.addEventListener("click", closeAuthModal);

  // hash routing
  window.addEventListener("hashchange", router);
}

/* ================= INIT ================= */
document.addEventListener("DOMContentLoaded", ()=>{
  seedAdminIfNeeded();
  kostData = loadKosts();

  initReveal();
  initAuth();
  initEvents();

  // initial render
  renderAuthArea();
  renderGrid(filteredKost(), "kostGrid");
  renderPromoPage();

  // initial routing
  if(!location.hash) location.hash = "#/home";
  router();
});
/* ================= TRANSACTION SERVICE ================= */
const transactionService = (() => {
  function getAll(){
    return safeParse(LS.TRANSACTIONS, []);
  }

  function saveAll(data){
    save(LS.TRANSACTIONS, data);
  }

  function create({ bookingId, userId, amount }){
    const tx = {
      transactionId: uid("TX"),
      referenceNumber: "REF-" + Math.floor(Math.random()*1e9),
      bookingId,
      userId,
      amount,
      status: "INITIATED",
      createdAt: nowISO(),
      updatedAt: nowISO()
    };
    const all = getAll();
    all.unshift(tx);
    saveAll(all);
    return tx;
  }

  function setStatus(id, status){
    const all = getAll();
    const tx = all.find(t => t.transactionId === id);
    if(!tx) return;
    tx.status = status;
    tx.updatedAt = nowISO();
    saveAll(all);
    return tx;
  }

  return { create, setStatus, getAll };
})();

/* ================= QR SCANNER SERVICE ================= */
const qrScannerService = (() => {
  async function start(videoEl, onSuccess){
    const stream = await navigator.mediaDevices.getUserMedia({ video:true });
    videoEl.srcObject = stream;

    setTimeout(() => {
      onSuccess();
    }, 3000); // simulasi QR terbaca
  }
  return { start };
})();

/* ================= RECEIPT SERVICE ================= */
const receiptService = (() => {
  function create(tx){
    const receipt = {
      id: uid("RCT"),
      transactionId: tx.transactionId,
      time: new Date().toLocaleString("id-ID"),
      total: tx.amount,
      status: "LUNAS"
    };
    const all = safeParse(LS.RECEIPTS, []);
    all.unshift(receipt);
    save(LS.RECEIPTS, all);
    return receipt;
  }

  function show(receipt){
    document.getElementById("receiptContent").innerHTML = `
      <h2>KOSTAPP</h2>
      <p>Status: <b>${receipt.status}</b></p>
      <p>ID Transaksi: ${receipt.transactionId}</p>
      <p>Waktu: ${receipt.time}</p>
      <p>Total: ${formatIDR(receipt.total)}</p>
      <p><i>Struk ini merupakan bukti pembayaran yang sah.</i></p>
    `;
    openModal("#receiptModal");
  }

  function download(){
    window.print();
  }

  return { create, show, download };
})();

/* ================= PAYMENT FLOW ================= */
function openPaymentScanner(tx){
  openModal("#qrPaymentModal");
  transactionService.setStatus(tx.transactionId,"SCANNING");

  qrScannerService.start(
    document.getElementById("qrVideo"),
    () => {
      transactionService.setStatus(tx.transactionId,"COMPLETED");
      closeModal("#qrPaymentModal");

      const receipt = receiptService.create(tx);
      receiptService.show(receipt);
    }
  );
}