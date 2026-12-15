/* ==========================================================================
   Alya's Beauty - storage.js
   Centralized localStorage data layer + initial demonstration seed data.
   All modules MUST read/write data through Storage to keep a single source
   of truth. localStorage is browser-only and NOT multi-user safe.
   ========================================================================== */
(function (global) {
  'use strict';

  const KEYS = {
    PRODUCTS: 'ab_products',
    STOCK_IN: 'ab_stock_in',
    STOCK_OUT: 'ab_stock_out',
    HISTORY: 'ab_history',
    SUPPLIERS: 'ab_suppliers',
    CART: 'ab_cart',
    ADMIN_AUTH: 'ab_admin_auth',
    SEEDED: 'ab_seeded_v1'
  };

  const STORAGE = { KEYS: KEYS };

  /* ---------- Low-level read/write ------------------------------------ */
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : (fallback == null ? null : fallback);
    } catch (e) {
      console.warn('Storage read failed for ' + key, e);
      return fallback == null ? null : fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage write failed for ' + key, e);
      Utils.toast('Gagal menyimpan data ke browser.', 'error');
      return false;
    }
  }

  STORAGE.read = read;
  STORAGE.write = write;

  /* ---------- Typed accessors ----------------------------------------- */
  STORAGE.getProducts = function () { return read(KEYS.PRODUCTS, []); };
  STORAGE.setProducts = function (list) { return write(KEYS.PRODUCTS, list); };

  STORAGE.getStockIn = function () { return read(KEYS.STOCK_IN, []); };
  STORAGE.setStockIn = function (list) { return write(KEYS.STOCK_IN, list); };

  STORAGE.getStockOut = function () { return read(KEYS.STOCK_OUT, []); };
  STORAGE.setStockOut = function (list) { return write(KEYS.STOCK_OUT, list); };

  STORAGE.getHistory = function () { return read(KEYS.HISTORY, []); };
  STORAGE.setHistory = function (list) { return write(KEYS.HISTORY, list); };

  STORAGE.getSuppliers = function () { return read(KEYS.SUPPLIERS, []); };
  STORAGE.setSuppliers = function (list) { return write(KEYS.SUPPLIERS, list); };

  STORAGE.getCart = function () { return read(KEYS.CART, []); };
  STORAGE.setCart = function (list) { return write(KEYS.CART, list); };

  STORAGE.getAuth = function () { return read(KEYS.ADMIN_AUTH, null); };
  STORAGE.setAuth = function (obj) { return write(KEYS.ADMIN_AUTH, obj); };
  STORAGE.clearAuth = function () { localStorage.removeItem(KEYS.ADMIN_AUTH); };

  /* ---------- Admin credentials (demo only) --------------------------- */
  // SECURITY: demonstration-only credentials. Anyone can read the source.
  // Never use this approach for a real multi-user system.
  STORAGE.ADMIN_DEMO = { username: 'admin', password: 'alya2026' };

  /* ---------- Seed data ----------------------------------------------- */
  function seed() {
    if (read(KEYS.SEEDED, false)) return;

    const now = new Date();
    const day = 24 * 60 * 60 * 1000;

    const products = [
      {
        id: 'MUP-1001', name: 'Rouge Velvet Lipstick', image: 'assets/images/lipstick-rouge.svg',
        brand: "Alya's Couture", category: 'Makeup',
        description: 'Matte lipstick dengan formula ringan dan tahan lama hingga 8 jam. ' +
          'Warna merah burgundy elegan yang cocok untuk semua warna kulit.',
        usage: 'Oleskan langsung pada bibir dari tengah ke luar. Padukan dengan lip liner untuk hasil presisi.',
        purchasePrice: 75000, sellingPrice: 165000,
        currentStock: 42, minStock: 10, unit: 'pcs',
        popularity: 95, createdAt: new Date(now - 60 * day).toISOString()
      },
      {
        id: 'MUP-1002', name: 'Ivory Silk Foundation', image: 'assets/images/foundation-ivory.svg',
        brand: "Alya's Couture", category: 'Makeup',
        description: 'Foundation ringan dengan coverage sedang hingga penuh. Hasil akhir alami satin ' +
          'dengan SPF 20 untuk perlindungan harian.',
        usage: 'Aplikasikan 1-2 pom ke seluruh wajah menggunakan sponge atau kuas. Bangun coverage secara bertahap.',
        purchasePrice: 95000, sellingPrice: 215000,
        currentStock: 28, minStock: 8, unit: 'pcs',
        popularity: 88, createdAt: new Date(now - 55 * day).toISOString()
      },
      {
        id: 'MUP-1003', name: 'Noir Volume Mascara', image: 'assets/images/mascara-noir.svg',
        brand: 'Lumière', category: 'Makeup',
        description: 'Mascara penebal dan memanjangkan bulu mata dengan formula tahan air. ' +
          'Tanpa menggumpal dan mudah dibersihkan.',
        usage: 'Aplikasikan dari akar ke ujung bulu mata dengan gerakan zig-zag. Layer untuk hasil lebih dramatis.',
        purchasePrice: 60000, sellingPrice: 145000,
        currentStock: 6, minStock: 10, unit: 'pcs',
        popularity: 82, createdAt: new Date(now - 50 * day).toISOString()
      },
      {
        id: 'MUP-1004', name: 'Noir Eyeshadow Palette', image: 'assets/images/palette-noir.svg',
        brand: 'Lumière', category: 'Makeup',
        description: 'Palet 8 warna dengan kombinasi matte dan shimmer. Pigmen tinggi dan mudah diblend ' +
          'untuk look siang hingga malam.',
        usage: 'Gunakan kuas berbeda untuk matte dan shimmer. Blend dari warna terang ke gelap.',
        purchasePrice: 110000, sellingPrice: 245000,
        currentStock: 18, minStock: 6, unit: 'pcs',
        popularity: 90, createdAt: new Date(now - 48 * day).toISOString()
      },
      {
        id: 'SKC-2001', name: 'Glow Vitamin C Serum', image: 'assets/images/serum-glow.svg',
        brand: 'Botanica Glow', category: 'Skincare',
        description: 'Serum 15% Vitamin C dengan asam hialuronat untuk mencerahkan dan melembabkan kulit. ' +
          'Membantu menyamarkan noda hitam dan meratakan tone kulit.',
        usage: 'Pakai pagi dan malam setelah pembersih, sebelum pelembab. Hindari kontak langsung dengan mata.',
        purchasePrice: 85000, sellingPrice: 189000,
        currentStock: 35, minStock: 10, unit: 'pcs',
        popularity: 92, createdAt: new Date(now - 45 * day).toISOString()
      },
      {
        id: 'SKC-2002', name: 'Hydra Daily Moisturizer', image: 'assets/images/moisturizer-hydra.svg',
        brand: 'Botanica Glow', category: 'Skincare',
        description: 'Pelembab harian dengan ceramide dan niacinamide. Tekstur ringan, cepat meresap, ' +
          'cocok untuk semua jenis kulit termasuk kulit sensitif.',
        usage: 'Aplikasikan ke wajah dan leher pagi dan malam setelah serum.',
        purchasePrice: 70000, sellingPrice: 159000,
        currentStock: 40, minStock: 12, unit: 'pcs',
        popularity: 86, createdAt: new Date(now - 44 * day).toISOString()
      },
      {
        id: 'FAC-3001', name: 'Pure Cleanse Facial Wash', image: 'assets/images/cleanser-pure.svg',
        brand: 'Botanica Glow', category: 'Facial Care',
        description: 'Sabun pembersih wajah dengan green tea dan aloe vera. Membersihkan tanpa membuat ' +
          'kulit kaku atau kering. pH seimbang 5.5.',
        usage: 'Basahi wajah, usapkan sedikit pembersih, pijat lembut, bilas dengan air hangat.',
        purchasePrice: 45000, sellingPrice: 115000,
        currentStock: 52, minStock: 15, unit: 'pcs',
        popularity: 78, createdAt: new Date(now - 40 * day).toISOString()
      },
      {
        id: 'FAC-3002', name: 'Rose Mist Facial Toner', image: 'assets/images/toner-rose.svg',
        brand: 'Botanica Glow', category: 'Facial Care',
        description: 'Toner dengan ekstrak mawar dan witch hazel. Menyegarkan, menyeimbangkan pH, dan ' +
          'mengecilkan pori-pori secara bertahap.',
        usage: 'Semprotkan ke kapas atau langsung ke wajah setelah pembersih, pagi dan malam.',
        purchasePrice: 55000, sellingPrice: 135000,
        currentStock: 0, minStock: 10, unit: 'pcs',
        popularity: 74, createdAt: new Date(now - 38 * day).toISOString()
      },
      {
        id: 'ACC-4001', name: 'Pro Brush Set (5 pcs)', image: 'assets/images/brush-set.svg',
        brand: 'Atelier Alya', category: 'Beauty Accessories',
        description: 'Set 5 kuas makeup profesional dengan bulu sintetis premium. Tangkai kayu dengan ' +
          'finish burgundy elegan.',
        usage: 'Bersihkan secara teratur dengan sabun lembut. Keringkan datar.',
        purchasePrice: 90000, sellingPrice: 225000,
        currentStock: 14, minStock: 5, unit: 'set',
        popularity: 80, createdAt: new Date(now - 35 * day).toISOString()
      },
      {
        id: 'ACC-4002', name: 'Vanity Mirror with Stand', image: 'assets/images/mirror-vanity.svg',
        brand: 'Atelier Alya', category: 'Beauty Accessories',
        description: 'Cermin rias elegan dengan standar kayu. Desain klasik yang melengkapi vanity table ' +
          'Anda dengan sentuhan mewah.',
        usage: 'Letakkan di permukaan datar. Bersihkan dengan kain lembut.',
        purchasePrice: 120000, sellingPrice: 285000,
        currentStock: 7, minStock: 3, unit: 'pcs',
        popularity: 65, createdAt: new Date(now - 30 * day).toISOString()
      },
      {
        id: 'OTH-5001', name: 'Bloom Eau de Parfum', image: 'assets/images/perfume-bloom.svg',
        brand: 'Maison Alya', category: 'Other Beauty Products',
        description: 'Parfum 50ml dengan top note peony dan bergamot, heart note mawar dan melati, ' +
          'serta base note musk dan cedar. Tahan hingga 8 jam.',
        usage: 'Semprotkan ke titik nadi: leher, pergelangan tangan, belakang telinga.',
        purchasePrice: 130000, sellingPrice: 295000,
        currentStock: 22, minStock: 6, unit: 'pcs',
        popularity: 84, createdAt: new Date(now - 28 * day).toISOString()
      },
      {
        id: 'OTH-5002', name: 'Silk Locks Hair Serum', image: 'assets/images/hair-serum.svg',
        brand: 'Maison Alya', category: 'Other Beauty Products',
        description: 'Serum rambut dengan argan oil dan vitamin E. Melembabkan, mengurangi frizz, dan ' +
          'memberikan kilau sehat tanpa rasa berat.',
        usage: 'Aplikasikan 2-3 tetes ke rambut setengah kering, fokus ke ujung rambut.',
        purchasePrice: 65000, sellingPrice: 149000,
        currentStock: 9, minStock: 8, unit: 'pcs',
        popularity: 70, createdAt: new Date(now - 25 * day).toISOString()
      }
    ];

    const suppliers = [
      {
        id: 'SUP-001', name: 'PT Cantaya Cosmetics', contactPerson: 'Sri Wahyuni',
        phone: '0812-3456-7890', address: 'Jl. Industri Raya No. 12, Jakarta Utara',
        notes: 'Supplier utama untuk produk Makeup.'
      },
      {
        id: 'SUP-002', name: 'Botanica Naturals', contactPerson: 'Andi Pratama',
        phone: '0813-2233-4455', address: 'Jl. Herbal No. 8, Bandung',
        notes: 'Supplier skincare dan facial care berbahan alami.'
      },
      {
        id: 'SUP-003', name: 'Atelier Supplies', contactPerson: 'Maria Lestari',
        phone: '0857-9999-1234', address: 'Jl. Crafter No. 21, Surabaya',
        notes: 'Supplier aksesori beauty dan kuas.'
      },
      {
        id: 'SUP-004', name: 'Maison Fragrance', contactPerson: 'David Tan',
        phone: '0811-7777-8888', address: 'Jl. Parfum Indah No. 5, Tangerang',
        notes: 'Supplier parfum dan hair care.'
      }
    ];

    // Seed stock-in transactions (history of how products got their stock)
    const stockIn = [
      {
        id: 'TRX-IN-1001', date: new Date(now - 58 * day).toISOString(),
        productId: 'MUP-1001', productName: 'Rouge Velvet Lipstick',
        supplier: 'PT Cantaya Cosmetics', quantity: 50,
        purchasePrice: 75000, totalValue: 3750000,
        notes: 'Pembukaan stok pertama.'
      },
      {
        id: 'TRX-IN-1002', date: new Date(now - 53 * day).toISOString(),
        productId: 'MUP-1002', productName: 'Ivory Silk Foundation',
        supplier: 'PT Cantaya Cosmetics', quantity: 30,
        purchasePrice: 95000, totalValue: 2850000,
        notes: 'Stok awal.'
      },
      {
        id: 'TRX-IN-1003', date: new Date(now - 48 * day).toISOString(),
        productId: 'MUP-1003', productName: 'Noir Volume Mascara',
        supplier: 'PT Cantaya Cosmetics', quantity: 20,
        purchasePrice: 60000, totalValue: 1200000,
        notes: 'Stok awal.'
      },
      {
        id: 'TRX-IN-1004', date: new Date(now - 46 * day).toISOString(),
        productId: 'SKC-2001', productName: 'Glow Vitamin C Serum',
        supplier: 'Botanica Naturals', quantity: 40,
        purchasePrice: 85000, totalValue: 3400000,
        notes: 'Stok awal Vitamin C.'
      },
      {
        id: 'TRX-IN-1005', date: new Date(now - 43 * day).toISOString(),
        productId: 'FAC-3001', productName: 'Pure Cleanse Facial Wash',
        supplier: 'Botanica Naturals', quantity: 60,
        purchasePrice: 45000, totalValue: 2700000,
        notes: 'Stok awal.'
      },
      {
        id: 'TRX-IN-1006', date: new Date(now - 20 * day).toISOString(),
        productId: 'MUP-1001', productName: 'Rouge Velvet Lipstick',
        supplier: 'PT Cantaya Cosmetics', quantity: 10,
        purchasePrice: 78000, totalValue: 780000,
        notes: 'Restock cepat habis.'
      },
      {
        id: 'TRX-IN-1007', date: new Date(now - 12 * day).toISOString(),
        productId: 'ACC-4001', productName: 'Pro Brush Set (5 pcs)',
        supplier: 'Atelier Supplies', quantity: 15,
        purchasePrice: 90000, totalValue: 1350000,
        notes: 'Restock kuas untuk promo akhir bulan.'
      },
      {
        id: 'TRX-IN-1008', date: new Date(now - 10 * day).toISOString(),
        productId: 'FAC-3002', productName: 'Rose Mist Facial Toner',
        supplier: 'Botanica Naturals', quantity: 30,
        purchasePrice: 55000, totalValue: 1650000,
        notes: 'Restock toner.'
      }
    ];

    // Seed stock-out transactions
    const stockOut = [
      {
        id: 'TRX-OUT-2001', date: new Date(now - 30 * day).toISOString(),
        productId: 'MUP-1001', productName: 'Rouge Velvet Lipstick',
        outCategory: 'Customer Sales', quantity: 18,
        sellingPrice: 165000, totalValue: 2970000,
        notes: 'Penjualan online akhir pekan.'
      },
      {
        id: 'TRX-OUT-2002', date: new Date(now - 25 * day).toISOString(),
        productId: 'MUP-1003', productName: 'Noir Volume Mascara',
        outCategory: 'Customer Sales', quantity: 14,
        sellingPrice: 145000, totalValue: 2030000,
        notes: 'Penjualan harian.'
      },
      {
        id: 'TRX-OUT-2003', date: new Date(now - 18 * day).toISOString(),
        productId: 'SKC-2001', productName: 'Glow Vitamin C Serum',
        outCategory: 'Customer Sales', quantity: 5,
        sellingPrice: 189000, totalValue: 945000,
        notes: 'Penjualan harian.'
      },
      {
        id: 'TRX-OUT-2004', date: new Date(now - 15 * day).toISOString(),
        productId: 'FAC-3002', productName: 'Rose Mist Facial Toner',
        outCategory: 'Damaged Products', quantity: 2,
        sellingPrice: 0, totalValue: 0,
        notes: 'Botol pecah saat pengiriman.'
      },
      {
        id: 'TRX-OUT-2005', date: new Date(now - 10 * day).toISOString(),
        productId: 'FAC-3002', productName: 'Rose Mist Facial Toner',
        outCategory: 'Customer Sales', quantity: 28,
        sellingPrice: 135000, totalValue: 3780000,
        notes: 'Promo bundling facial care.'
      },
      {
        id: 'TRX-OUT-2006', date: new Date(now - 8 * day).toISOString(),
        productId: 'MUP-1003', productName: 'Noir Volume Mascara',
        outCategory: 'Internal Use', quantity: 0,
        sellingPrice: 0, totalValue: 0,
        notes: 'Sample untuk photoshoot katalog.'
      },
      {
        id: 'TRX-OUT-2007', date: new Date(now - 5 * day).toISOString(),
        productId: 'ACC-4001', productName: 'Pro Brush Set (5 pcs)',
        outCategory: 'Customer Sales', quantity: 1,
        sellingPrice: 225000, totalValue: 225000,
        notes: 'Penjualan harian.'
      }
    ];

    // Build history from the seeded transactions
    const history = [];
    // For seeded stock-in, we don't have accurate "previous stock", so we record
    // the running balance at the time. We reconstruct by replaying.
    // We'll just store with previousStock = newStock - qty for IN and previousStock = newStock + qty for OUT.
    const running = {};
    products.forEach(function (p) { running[p.id] = 0; });

    const allEvents = [];
    stockIn.forEach(function (t) {
      allEvents.push({ ts: t.date, type: 'IN', trx: t });
    });
    stockOut.forEach(function (t) {
      allEvents.push({ ts: t.date, type: 'OUT', trx: t });
    });
    allEvents.sort(function (a, b) { return new Date(a.ts) - new Date(b.ts); });

    allEvents.forEach(function (ev) {
      const t = ev.trx;
      const prev = running[t.productId] || 0;
      let next = prev;
      if (ev.type === 'IN') next = prev + t.quantity;
      else next = prev - t.quantity;
      if (next < 0) next = 0;
      running[t.productId] = next;
      history.push({
        id: Utils.genId('HIS'),
        date: t.date,
        transactionId: t.id,
        productId: t.productId,
        productName: t.productName,
        type: ev.type,
        quantity: t.quantity,
        previousStock: prev,
        newStock: next,
        notes: t.notes || ''
      });
    });

    // Recalculate product currentStock from running balances so it stays consistent
    products.forEach(function (p) {
      p.currentStock = running[p.id] != null ? running[p.id] : p.currentStock;
    });

    write(KEYS.PRODUCTS, products);
    write(KEYS.SUPPLIERS, suppliers);
    write(KEYS.STOCK_IN, stockIn);
    write(KEYS.STOCK_OUT, stockOut);
    write(KEYS.HISTORY, history);
    write(KEYS.CART, []);
    write(KEYS.SEEDED, true);
  }

  STORAGE.seed = seed;

  /* ---------- Reset (utility for admin) ------------------------------- */
  STORAGE.resetAll = function () {
    Object.keys(KEYS).forEach(function (k) {
      localStorage.removeItem(KEYS[k]);
    });
    seed();
  };

  // Auto-seed on load
  STORAGE.seed();

  global.Storage = STORAGE;
})(window);
