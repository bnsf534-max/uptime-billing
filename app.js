const STORAGE_KEY = 'bharatkarte_mtc_v1';
const DEFAULT_PIN = '117511';

const INITIAL_PRODUCTS = [
  { id: 'p1', name: 'Apex Wireless ANC Headphones', category: 'Electronics', price: 2499, stock: 14, desc: '40h battery, low latency mode, Type-C fast charge.' },
  { id: 'p2', name: 'MechPro 75% Hot-Swap Keyboard', category: 'Gaming', price: 3899, stock: 9, desc: 'RGB backlight, tactile switches, detachable USB-C cable.' },
  { id: 'p3', name: 'SmartFit AMOLED Band', category: 'Lifestyle', price: 1799, stock: 22, desc: 'Heart rate, SpO2, 100+ sports modes, 5ATM water resistant.' },
  { id: 'p4', name: 'GaN 65W 3-Port Fast Charger', category: 'Electronics', price: 1499, stock: 30, desc: 'Laptop + phone + earbuds simultaneous fast charging.' },
  { id: 'p5', name: 'Precision RGB Gaming Mouse', category: 'Gaming', price: 1299, stock: 18, desc: '16000 DPI sensor, lightweight honeycomb shell.' },
  { id: 'p6', name: 'Insulated Steel Flask 1L', category: 'Lifestyle', price: 699, stock: 25, desc: '24h hot/cold retention, leakproof matte finish.' }
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    adminPin: DEFAULT_PIN,
    adminUnlocked: false,
    maintenanceMode: false,
    announcement: {
      tag: 'Offer',
      title: 'MTC Bonus Active!',
      message: 'Code MTC100 claim karke 100 free credits lein ya store se products kharidein.'
    },
    users: [
      { id: 'u1', name: 'Aarav Sharma', email: 'aarav@demo.in', password: '123', credits: 2500, banned: false },
      { id: 'u2', name: 'Riya Verma', email: 'riya@demo.in', password: '123', credits: 1200, banned: false }
    ],
    currentUserId: null,
    products: INITIAL_PRODUCTS,
    cart: [],
    guestCart: [],
    orders: [],
    redeemCodes: [
      { code: 'MTC100', credits: 100, usedBy: [] },
      { code: 'WELCOME50', credits: 50, usedBy: [] }
    ]
  };
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toast(msg, type = 'info') {
  const colors = {
    info: 'bg-slate-800 border-slate-700 text-slate-100',
    success: 'bg-emerald-950 border-emerald-700 text-emerald-200',
    error: 'bg-rose-950 border-rose-700 text-rose-200'
  };
  const el = document.createElement('div');
  el.className = `px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium shadow-lg ${colors[type] || colors.info}`;
  el.textContent = msg;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function getCurrentUser() {
  return state.users.find(u => u.id === state.currentUserId) || null;
}

function getActiveCart() {
  const user = getCurrentUser();
  return user ? user.cart || (user.cart = []) : state.guestCart;
}

function formatINR(amt) {
  return '₹' + Number(amt).toLocaleString('en-IN');
}

function openModal(html) {
  const backdrop = document.getElementById('modalBackdrop');
  const card = document.getElementById('modalCard');
  card.innerHTML = html;
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };
}

function closeModal() {
  const backdrop = document.getElementById('modalBackdrop');
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
}

function renderAll() {
  document.getElementById('annBadge').textContent = state.announcement.tag;
  document.getElementById('annText').textContent = `${state.announcement.title}: ${state.announcement.message}`;
  document.getElementById('maintenanceBanner').classList.toggle('hidden', !state.maintenanceMode);
  document.getElementById('toggleMaintBtn').textContent = `Maintenance: ${state.maintenanceMode ? 'ON' : 'OFF'}`;

  const user = getCurrentUser();
  const chip = document.getElementById('userChip');
  const authBtn = document.getElementById('authBtn');
  const ordersBtn = document.getElementById('ordersBtn');
  if (user) {
    chip.classList.remove('hidden');
    chip.classList.add('sm:flex');
    document.getElementById('userChipName').textContent = user.name;
    document.getElementById('userChipCredits').textContent = `${user.credits} Cr`;
    authBtn.textContent = 'Logout';
    ordersBtn.classList.remove('hidden');
  } else {
    chip.classList.add('hidden');
    chip.classList.remove('sm:flex');
    authBtn.textContent = 'Login / Register';
    ordersBtn.classList.add('hidden');
  }

  renderProducts();
  renderCart();
  if (state.adminUnlocked && !document.getElementById('adminView').classList.contains('hidden')) {
    renderAdmin();
  }
  saveState();
}

function renderProducts() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const cat = document.getElementById('categorySelect').value;
  const grid = document.getElementById('productsGrid');

  const filtered = state.products.filter(p => {
    const matchCat = cat === 'All' || p.category === cat;
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  grid.innerHTML = filtered.map(p => `
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div>
        <div class="flex items-center justify-between text-xs text-slate-400 mb-2">
          <span class="px-2.5 py-0.5 rounded-full bg-slate-800 text-indigo-300 font-medium">${p.category}</span>
          <span>Stock: ${p.stock}</span>
        </div>
        <h3 class="font-bold text-base">${p.name}</h3>
        <p class="text-xs text-slate-400 mt-1">${p.desc}</p>
      </div>
      <div class="flex items-center justify-between pt-3 border-t border-slate-800">
        <span class="text-lg font-bold font-mono text-emerald-400">${formatINR(p.price)}</span>
        <button onclick="addToCart('${p.id}')" ${p.stock <= 0 ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-xs font-semibold transition">
          ${p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </div>
  `).join('');
}

window.addToCart = function(productId) {
  const prod = state.products.find(p => p.id === productId);
  if (!prod || prod.stock <= 0) return toast('Product stock me nahi hai', 'error');
  const cart = getActiveCart();
  const existing = cart.find(i => i.productId === productId);
  if (existing) {
    if (existing.qty >= prod.stock) return toast('Max stock limit reached', 'error');
    existing.qty += 1;
  } else {
    cart.push({ productId, qty: 1 });
  }
  toast(`${prod.name} cart me add ho gaya`, 'success');
  renderAll();
};

function renderCart() {
  const cart = getActiveCart();
  const count = cart.reduce((acc, i) => acc + i.qty, 0);
  document.getElementById('cartCount').textContent = count;

  const container = document.getElementById('cartItems');
  let subtotal = 0;

  if (!cart.length) {
    container.innerHTML = '<p class="text-sm text-slate-400 text-center py-8">Aapka cart khali hai.</p>';
    document.getElementById('cartSubtotal').textContent = formatINR(0);
    return;
  }

  container.innerHTML = cart.map(item => {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) return '';
    const lineTotal = p.price * item.qty;
    subtotal += lineTotal;
    return `
      <div class="flex items-center justify-between gap-3 bg-slate-800/70 p-3 rounded-xl border border-slate-700/60">
        <div class="min-w-0">
          <p class="text-sm font-semibold truncate">${p.name}</p>
          <p class="text-xs text-slate-400 font-mono">${formatINR(p.price)} × ${item.qty} = ${formatINR(lineTotal)}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button onclick="updateQty('${p.id}', -1)" class="w-7 h-7 rounded-lg bg-slate-700 text-xs font-bold">-</button>
          <span class="text-xs font-mono px-1">${item.qty}</span>
          <button onclick="updateQty('${p.id}', 1)" class="w-7 h-7 rounded-lg bg-slate-700 text-xs font-bold">+</button>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('cartSubtotal').textContent = formatINR(subtotal);
}

window.updateQty = function(productId, delta) {
  const cart = getActiveCart();
  const idx = cart.findIndex(i => i.productId === productId);
  if (idx === -1) return;
  const prod = state.products.find(p => p.id === productId);
  const nextQty = cart[idx].qty + delta;
  if (nextQty <= 0) cart.splice(idx, 1);
  else if (prod && nextQty <= prod.stock) cart[idx].qty = nextQty;
  else return toast('Stock limit exceeded', 'error');
  renderAll();
};

function openAuthModal() {
  if (getCurrentUser()) {
    state.currentUserId = null;
    toast('Logged out', 'info');
    renderAll();
    return;
  }
  openModal(`
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-lg">Login / Register</h3>
      <button onclick="closeModal()" class="text-xs px-2.5 py-1 rounded-lg bg-slate-800">Close</button>
    </div>
    <form id="loginForm" class="space-y-3">
      <input id="authEmail" type="email" required placeholder="Email (aarav@demo.in)" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <input id="authPass" type="password" required placeholder="Password (123)" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <button type="submit" class="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold">Login</button>
    </form>
    <hr class="border-slate-800" />
    <form id="regForm" class="space-y-3">
      <p class="text-xs font-semibold text-slate-400">Naya Account Banayein (500 Free Credits)</p>
      <input id="regName" type="text" required placeholder="Full Name" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <input id="regEmail" type="email" required placeholder="Email" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <input id="regPass" type="password" required placeholder="Password" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <button type="submit" class="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold">Register</button>
    </form>
  `);

  document.getElementById('loginForm').onsubmit = (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim().toLowerCase();
    const pass = document.getElementById('authPass').value;
    const u = state.users.find(x => x.email.toLowerCase() === email && x.password === pass);
    if (!u) return toast('Invalid credentials', 'error');
    if (u.banned) return toast('Aapka account suspended hai', 'error');
    u.cart = u.cart || [];
    state.guestCart.forEach(g => {
      const existing = u.cart.find(c => c.productId === g.productId);
      if (existing) existing.qty += g.qty;
      else u.cart.push({ ...g });
    });
    state.guestCart = [];
    state.currentUserId = u.id;
    closeModal();
    toast(`Welcome back, ${u.name}!`, 'success');
    renderAll();
  };

  document.getElementById('regForm').onsubmit = (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPass').value;
    if (state.users.some(x => x.email.toLowerCase() === email)) {
      return toast('Ye email pehle se registered hai', 'error');
    }
    const newUser = { id: 'u_' + Date.now(), name, email, password, credits: 500, banned: false, cart: [...state.guestCart] };
    state.guestCart = [];
    state.users.push(newUser);
    state.currentUserId = newUser.id;
    closeModal();
    toast('Account created! 500 bonus credits mile', 'success');
    renderAll();
  };
}

function openCheckoutModal() {
  if (state.maintenanceMode) return toast('Maintenance mode active hai', 'error');
  const cart = getActiveCart();
  if (!cart.length) return toast('Cart khali hai', 'error');

  let total = 0;
  cart.forEach(i => {
    const p = state.products.find(x => x.id === i.productId);
    if (p) total += p.price * i.qty;
  });

  const user = getCurrentUser();
  openModal(`
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-lg">Checkout &amp; Payment</h3>
      <button onclick="closeModal()" class="text-xs px-2.5 py-1 rounded-lg bg-slate-800">Close</button>
    </div>
    <form id="checkoutForm" class="space-y-3">
      <input id="shipName" required value="${user ? user.name : ''}" placeholder="Customer Name" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <input id="shipAddr" required placeholder="Full Shipping Address, City, Pincode" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none" />
      <select id="payMethod" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none">
        <option value="UPI">Razorpay UPI (GPay / PhonePe / Paytm)</option>
        <option value="CARD">Debit / Credit Card</option>
        <option value="CREDITS">MTC Wallet Credits (${user ? user.credits : 0} available)</option>
      </select>
      <div class="p-3 rounded-xl bg-slate-800/80 flex justify-between text-sm font-bold">
        <span>Total Payable</span>
        <span class="text-emerald-400 font-mono">${formatINR(total)}</span>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold">Pay &amp; Place Order</button>
    </form>
  `);

  document.getElementById('checkoutForm').onsubmit = (e) => {
    e.preventDefault();
    const method = document.getElementById('payMethod').value;
    if (method === 'CREDITS') {
      if (!user) return toast('Credits se pay karne ke liye login karein', 'error');
      if (user.credits < total) return toast('Insufficient credits', 'error');
      user.credits -= total;
    }
    cart.forEach(item => {
      const prod = state.products.find(p => p.id === item.productId);
      if (prod) prod.stock = Math.max(0, prod.stock - item.qty);
    });
    const order = {
      id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
      customer: document.getElementById('shipName').value.trim(),
      address: document.getElementById('shipAddr').value.trim(),
      method,
      total,
      status: 'PAID',
      date: new Date().toLocaleString('en-IN')
    };
    state.orders.unshift(order);
    if (user) user.cart = [];
    else state.guestCart = [];
    document.getElementById('cartDrawer').classList.add('hidden');
    document.getElementById('cartDrawer').classList.remove('flex');
    closeModal();
    toast(`Order ${order.id} placed successfully!`, 'success');
    renderAll();
  };
}

function openOrdersModal() {
  openModal(`
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-lg">Orders History</h3>
      <button onclick="closeModal()" class="text-xs px-2.5 py-1 rounded-lg bg-slate-800">Close</button>
    </div>
    <div class="space-y-2.5 max-h-80 overflow-y-auto">
      ${state.orders.length ? state.orders.map(o => `
        <div class="p-3 rounded-xl bg-slate-800/70 border border-slate-700 text-xs space-y-1">
          <div class="flex justify-between font-semibold">
            <span>${o.id}</span>
            <span class="text-emerald-400">${o.status} • ${formatINR(o.total)}</span>
          </div>
          <p class="text-slate-400">${o.customer} — ${o.address}</p>
          <p class="text-slate-500">${o.method} • ${o.date}</p>
        </div>
      `).join('') : '<p class="text-sm text-slate-400">Abhi tak koi order nahi hai.</p>'}
    </div>
  `);
}

function promptAdminPin() {
  if (state.adminUnlocked) {
    showAdminScreen();
    return;
  }
  openModal(`
    <div class="flex items-center justify-between">
      <h3 class="font-bold text-lg">MTC Admin PIN Unlock</h3>
      <button onclick="closeModal()" class="text-xs px-2.5 py-1 rounded-lg bg-slate-800">Close</button>
    </div>
    <p class="text-xs text-slate-400">Default PIN: <span class="font-mono text-indigo-300">${state.adminPin}</span></p>
    <form id="pinForm" class="space-y-3">
      <input id="pinInput" type="password" inputmode="numeric" required placeholder="Enter Admin PIN" class="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-mono outline-none" />
      <button type="submit" class="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold">Unlock Admin</button>
    </form>
  `);
  document.getElementById('pinForm').onsubmit = (e) => {
    e.preventDefault();
    if (document.getElementById('pinInput').value === state.adminPin) {
      state.adminUnlocked = true;
      closeModal();
      showAdminScreen();
      toast('MTC Admin unlocked', 'success');
      renderAll();
    } else {
      toast('Galat PIN', 'error');
    }
  };
}

function showAdminScreen() {
  document.getElementById('storefrontView').classList.add('hidden');
  document.getElementById('adminView').classList.remove('hidden');
  renderAdmin();
}

function showStoreScreen() {
  document.getElementById('adminView').classList.add('hidden');
  document.getElementById('storefrontView').classList.remove('hidden');
  renderAll();
}

function renderAdmin() {
  const totalCredits = state.users.reduce((s, u) => s + Number(u.credits || 0), 0);
  document.getElementById('kpiUsers').textContent = state.users.length;
  document.getElementById('kpiCredits').textContent = totalCredits;
  document.getElementById('kpiCodes').textContent = state.redeemCodes.length;
  document.getElementById('kpiOrders').textContent = state.orders.length;

  document.getElementById('codesList').innerHTML = state.redeemCodes.map(c => `
    <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800 text-xs">
      <span class="font-mono font-bold text-indigo-300">${c.code}</span>
      <span class="text-emerald-400">+${c.credits} Cr</span>
    </div>
  `).join('');

  document.getElementById('adminUsersBody').innerHTML = state.users.map(u => `
    <tr>
      <td class="py-2.5 pr-3 font-medium">${u.name}</td>
      <td class="py-2.5 px-3 text-slate-400">${u.email}</td>
      <td class="py-2.5 px-3 font-mono text-emerald-400">${u.credits}</td>
      <td class="py-2.5 px-3">
        <span class="px-2 py-0.5 rounded-full text-xs ${u.banned ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}">
          ${u.banned ? 'Suspended' : 'Active'}
        </span>
      </td>
      <td class="py-2.5 pl-3 text-right space-x-1.5">
        <button onclick="adjustCredits('${u.id}', 100)" class="px-2 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 text-xs font-semibold">+100</button>
        <button onclick="toggleBan('${u.id}')" class="px-2 py-1 rounded-lg bg-slate-800 text-xs font-semibold">${u.banned ? 'Unban' : 'Ban'}</button>
      </td>
    </tr>
  `).join('');
}

window.adjustCredits = function(userId, amt) {
  const u = state.users.find(x => x.id === userId);
  if (!u) return;
  u.credits = Math.max(0, Number(u.credits || 0) + amt);
  toast(`${u.name} ke credits update ho gaye`, 'success');
  renderAll();
};

window.toggleBan = function(userId) {
  const u = state.users.find(x => x.id === userId);
  if (!u) return;
  u.banned = !u.banned;
  toast(`${u.name} status updated`, 'info');
  renderAll();
};

document.getElementById('searchInput').oninput = renderProducts;
document.getElementById('categorySelect').onchange = renderProducts;
document.getElementById('authBtn').onclick = openAuthModal;
document.getElementById('ordersBtn').onclick = openOrdersModal;
document.getElementById('cartBtn').onclick = () => {
  const d = document.getElementById('cartDrawer');
  d.classList.remove('hidden');
  d.classList.add('flex');
};
document.getElementById('closeCartBtn').onclick = () => {
  const d = document.getElementById('cartDrawer');
  d.classList.add('hidden');
  d.classList.remove('flex');
};
document.getElementById('checkoutOpenBtn').onclick = openCheckoutModal;

document.getElementById('claimRedeemBtn').onclick = () => {
  const user = getCurrentUser();
  if (!user) return toast('Redeem code claim karne ke liye login karein', 'error');
  const codeVal = document.getElementById('redeemInput').value.trim().toUpperCase();
  const found = state.redeemCodes.find(c => c.code === codeVal);
  if (!found) return toast('Invalid redeem code', 'error');
  if (found.usedBy.includes(user.id)) return toast('Aap ye code pehle use kar chuke hain', 'error');
  found.usedBy.push(user.id);
  user.credits += found.credits;
  document.getElementById('redeemInput').value = '';
  toast(`${found.credits} credits add ho gaye!`, 'success');
  renderAll();
};

document.getElementById('openAdminTopBtn').onclick = promptAdminPin;
document.getElementById('maintAdminBtn').onclick = promptAdminPin;
document.getElementById('backToStoreBtn').onclick = showStoreScreen;
document.getElementById('lockAdminBtn').onclick = () => {
  state.adminUnlocked = false;
  showStoreScreen();
  toast('MTC Admin locked', 'info');
};
document.getElementById('toggleMaintBtn').onclick = () => {
  state.maintenanceMode = !state.maintenanceMode;
  toast(`Maintenance Mode ${state.maintenanceMode ? 'ON' : 'OFF'}`, 'info');
  renderAll();
};
document.getElementById('adminAnnForm').onsubmit = (e) => {
  e.preventDefault();
  state.announcement = {
    title: document.getElementById('adminAnnTitle').value.trim(),
    tag: document.getElementById('adminAnnTag').value,
    message: document.getElementById('adminAnnMsg').value.trim()
  };
  e.target.reset();
  toast('Announcement publish ho gayi', 'success');
  renderAll();
};
document.getElementById('genCodeForm').onsubmit = (e) => {
  e.preventDefault();
  const prefix = (document.getElementById('codePrefix').value.trim() || 'MTC').toUpperCase();
  const credits = Number(document.getElementById('codeAmount').value) || 100;
  const code = `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
  state.redeemCodes.unshift({ code, credits, usedBy: [] });
  toast(`Code ${code} generate hua`, 'success');
  renderAll();
};

renderAll();
