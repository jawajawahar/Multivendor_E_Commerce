// Seeds the marketplace through the API gateway with demo accounts, stores, categories and products.
// Safe to re-run: existing users, stores, categories and SKUs are reused rather than duplicated.
//
//   node scripts/seed-demo.mjs            (gateway defaults to http://localhost:8080)
//   GATEWAY=http://host:8080 node scripts/seed-demo.mjs

const G = process.env.GATEWAY || "http://localhost:8080";
let token = null;

async function api(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res = await fetch(G + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  // The gateway rate-limits bursts; wait for the token bucket to refill and retry.
  for (let attempt = 0; res.status === 429 && attempt < 5; attempt++) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await fetch(G + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { ok: res.ok, status: res.status, data: json?.data, message: json?.message || text };
}

async function ensureUser({ email, password, fullName, phoneNumber, roles }) {
  await api("POST", "/api/v1/users/register", { email, password, fullName, phoneNumber, roles });
  const login = await api("POST", "/api/v1/users/login", { email, password });
  if (!login.ok) throw new Error(`Login failed for ${email}: ${login.message}`);
  return login.data;
}

const ADMIN = { email: "admin@hashnate.com", password: "Admin123!", fullName: "Marketplace Admin", phoneNumber: "+919800000001", roles: ["ROLE_ADMIN"] };
const SHOPPER = { email: "jawahar@test.com", password: "Password123!", fullName: "Jawahar", phoneNumber: "+919876543210", roles: ["ROLE_CUSTOMER"] };

const STORES = [
  { key: "apex", storeName: "Apex Audio Labs", email: "apex@hashnate.com", phone: "+919876500001", description: "Authorised dealer for high-fidelity headphones, speakers and phones." },
  { key: "pixel", storeName: "PixelKraft Studios", email: "pixelkraft@hashnate.com", phone: "+919876500002", description: "Consoles, wearables and gaming accessories." },
  { key: "techgear", storeName: "TechGear Store", email: "techgear@hashnate.com", phone: "+919876500003", description: "Memory, power banks and everyday electronic accessories." },
  { key: "vision", storeName: "VisionTech Optics", email: "visiontech@hashnate.com", phone: "+919876500004", description: "Micro cameras, CCTV and camera support gear." },
  { key: "prolens", storeName: "ProLens Studio", email: "prolens@hashnate.com", phone: "+919876500005", description: "Mirrorless cameras and vlogging kits for creators." },
];

const CATEGORIES = [
  "Cameras & Optics",
  "Electronic Accessories",
  "Smartphones & Tablets",
  "Audio & Headphones",
  "Gaming & Consoles",
  "Watches & Wearables",
];

const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;

const PRODUCTS = [
  { store: "vision", cat: "Cameras & Optics", sku: "CAM-MINI-1080P", name: "1080P HD Mini Camera with Night Vision and Motion Sensor", price: 1517, mrp: 3500, image: img("1526170375885-4d8ecf77b99f"), stock: 240, description: "Compact wireless camera with infrared night vision, motion alerts, 1080p live view in the mobile app and a rechargeable battery." },
  { store: "vision", cat: "Cameras & Optics", sku: "CAM-A9-WIFI", name: "A9 Mini Wireless Magnetic Security Camera", price: 1500, mrp: 2800, image: img("1516035069371-29a1b244cc32"), stock: 150, description: "150° wide-angle view, magnetic base mount, loop recording to microSD and remote monitoring." },
  { store: "vision", cat: "Electronic Accessories", sku: "ACC-PLZ-TRIPOD", name: "PULUZ Heavy Duty Tripod with 360° Ball Head", price: 2450, mrp: 4200, image: img("1495707902641-75cac588d2e9"), stock: 80, description: "Aluminium alloy tripod with panoramic ball head, quick release plate and phone mount. Holds up to 5 kg." },
  { store: "prolens", cat: "Cameras & Optics", sku: "CAM-4K-VLOG-48MP", name: "4K Vlogging Camera with Flip Screen, 48MP", price: 18641, mrp: 44000, image: img("1502920917128-1aa500764cbd"), stock: 28, description: "4K UHD recording, 180° flip screen, 16× digital zoom, external mic input and Wi-Fi sharing." },
  { store: "prolens", cat: "Cameras & Optics", sku: "SONY-ZVE10-KIT", name: "Sony Alpha ZV-E10 Mirrorless Camera with 16-50mm Lens", price: 64990, mrp: 75000, image: img("1512790182412-b19e6d62bc39"), stock: 14, description: "24.2 MP APS-C sensor, directional 3-capsule mic, Product Showcase mode and fast autofocus." },
  { store: "prolens", cat: "Cameras & Optics", sku: "CANON-R50-KIT", name: "Canon EOS R50 Mirrorless Camera with RF-S 18-45mm Lens", price: 58990, mrp: 68000, image: img("1516724562728-afc824a36e84"), stock: 16, description: "24.2 MP sensor, Dual Pixel CMOS AF II with subject detection and uncropped 4K 30p." },
  { store: "apex", cat: "Audio & Headphones", sku: "SONY-WH-XM5-BLK", name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones", price: 24990, mrp: 29990, image: img("1505740420928-5e560c06d30e"), stock: 45, description: "Industry-leading noise cancellation with eight microphones and up to 30 hours of battery." },
  { store: "apex", cat: "Smartphones & Tablets", sku: "APPL-IP16P-256", name: "Apple iPhone 16 Pro 256GB, Natural Titanium", price: 119900, mrp: 129900, image: img("1695048133142-1a20484d2569"), stock: 18, description: "Titanium design with Camera Control, 4K 120 fps Dolby Vision and the A18 Pro chip." },
  { store: "pixel", cat: "Gaming & Consoles", sku: "SONY-PS5-SLIM", name: "PlayStation 5 Slim Digital Edition, 1TB", price: 44990, mrp: 49990, image: img("1606813907291-d86efa9b94db"), stock: 12, description: "Ultra-fast SSD loading, haptic feedback, adaptive triggers and 3D audio." },
  { store: "pixel", cat: "Watches & Wearables", sku: "APPL-W10-46MM", name: "Apple Watch Series 10 GPS 46mm, Jet Black", price: 46900, mrp: 49900, image: img("1546868871-7041f2a55e12"), stock: 25, description: "Thinnest Apple Watch yet with a wide-angle OLED display, ECG and sleep apnoea notifications." },
  { store: "techgear", cat: "Electronic Accessories", sku: "SD-EXT-128GB", name: "SanDisk Extreme PRO 128GB microSDXC, 200MB/s", price: 1890, mrp: 3200, image: img("1601737487795-dab272f52420"), stock: 500, description: "Up to 200 MB/s read speed for 4K video on phones, action cameras and drones." },
  { store: "techgear", cat: "Electronic Accessories", sku: "PB-XM-20000", name: "Xiaomi 20000mAh 50W Power Bank with Type-C", price: 3499, mrp: 5999, image: img("1609091839311-d5365f9ff1c5"), stock: 120, description: "Charges laptops, phones and tablets at once with up to 50 W output." },
];

const log = (s) => console.log(s);

// 1. Admin and shopper accounts
const admin = await ensureUser(ADMIN);
await ensureUser(SHOPPER);
log(`✓ accounts: ${ADMIN.email}, ${SHOPPER.email}`);
token = admin.token;

// 2. Stores, each with its own owner login, approved and active
const storeIds = {};
for (const s of STORES) {
  const owner = await ensureUser({ email: s.email, password: "Vendor123!", fullName: s.storeName, phoneNumber: s.phone, roles: ["ROLE_VENDOR_OWNER"] });
  let vendor = (await api("GET", `/api/v1/vendors/owner/${owner.userId}`)).data;
  if (!vendor) {
    const created = await api("POST", "/api/v1/vendors/register", { ownerUserId: owner.userId, storeName: s.storeName, email: s.email, phone: s.phone, description: s.description });
    if (!created.ok) throw new Error(`Store ${s.storeName}: ${created.message}`);
    vendor = created.data;
  }
  await api("PUT", `/api/v1/users/${owner.userId}/assign-vendor/${vendor.id}`);
  await api("PATCH", `/api/v1/vendors/${vendor.id}/kyc?status=APPROVED`);
  await api("PATCH", `/api/v1/vendors/${vendor.id}/status?status=ACTIVE`);
  storeIds[s.key] = vendor.id;
}
log(`✓ stores: ${STORES.map((s) => `${s.storeName} (#${storeIds[s.key]})`).join(", ")}`);

// 3. Categories
const existing = (await api("GET", "/api/v1/categories")).data || [];
const catIds = {};
for (const name of CATEGORIES) {
  let cat = existing.find((c) => c.name === name);
  if (!cat) cat = (await api("POST", "/api/v1/categories", { name, description: name, active: true })).data;
  catIds[name] = cat.id;
}
log(`✓ categories: ${CATEGORIES.length}`);

// 4. Products, approved so they appear in the shop, with stock in inventory
let created = 0;
let approved = 0;
for (const p of PRODUCTS) {
  const vendorId = storeIds[p.store];
  const owned = (await api("GET", `/api/v1/products/vendor/${vendorId}/all?size=100`)).data?.content || [];
  let product = owned.find((x) => x.sku === p.sku);
  if (!product) {
    const res = await api("POST", "/api/v1/products", {
      vendorId, categoryId: catIds[p.cat], name: p.name, sku: p.sku, description: p.description,
      price: p.price, compareAtPrice: p.mrp, imageUrls: [p.image],
    });
    if (!res.ok) { log(`  ! ${p.sku}: HTTP ${res.status} ${res.message}`); continue; }
    product = res.data;
    created++;
  }
  const status = await api("PATCH", `/api/v1/products/${product.id}/status?status=APPROVED`);
  if (status.ok) approved++;
  await api("POST", "/api/v1/inventory/update", { productId: product.id, vendorId, quantity: p.stock, lowStockThreshold: 10 });
}
log(`✓ products: ${approved}/${PRODUCTS.length} approved (${created} new)`);

log(`
Sign in at the frontend /login with:
  Shopper   ${SHOPPER.email} / ${SHOPPER.password}
  Seller    visiontech@hashnate.com / Vendor123!   (any store email above, same password)
  Admin     ${ADMIN.email} / ${ADMIN.password}`);
