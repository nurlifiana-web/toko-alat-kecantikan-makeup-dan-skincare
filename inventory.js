/* ==========================================================================
   Alya's Beauty - inventory.js
   Centralized inventory engine. ALL stock changes MUST go through this
   module so the data stays consistent. Direct mutation of product.currentStock
   elsewhere is forbidden.

   Provides:
     - recordStockIn(product, qty, supplier, purchasePrice, notes, date)
     - recordStockOut(product, qty, outCategory, sellingPrice, notes, date)
     - recordAdjustment(product, newQty, reason)
     - recalcProductStatus(product)
     - getProductById(id), getSupplierById(id)
     - summary stats for dashboard & reports
   ========================================================================== */
(function (global) {
  'use strict';

  const Inventory = {};

  /* ---------- Lookups ------------------------------------------------- */
  Inventory.getProductById = function (id) {
    return Storage.getProducts().find(function (p) { return p.id === id; }) || null;
  };

  Inventory.getSupplierById = function (id) {
    return Storage.getSuppliers().find(function (s) { return s.id === id; }) || null;
  };

  /* ---------- Status calculation -------------------------------------- */
  Inventory.recalcStatus = function (product) {
    product.status = Utils.stockStatus(product.currentStock, product.minStock);
    return product;
  };

  function refreshAllStatuses() {
    const products = Storage.getProducts();
    products.forEach(function (p) { Inventory.recalcStatus(p); });
    Storage.setProducts(products);
  }
  Inventory.refreshAllStatuses = refreshAllStatuses;

  /* ---------- Persist helpers ----------------------------------------- */
  function saveProduct(product) {
    const products = Storage.getProducts();
    const idx = products.findIndex(function (p) { return p.id === product.id; });
    if (idx === -1) products.push(product);
    else products[idx] = product;
    Storage.setProducts(products);
  }

  function pushHistory(entry) {
    const history = Storage.getHistory();
    history.push(entry);
    Storage.setHistory(history);
  }

  /* ---------- Stock-In (Barang Masuk) --------------------------------- */
  // Returns { ok, error, transaction }
  Inventory.recordStockIn = function (opts) {
    // opts: { productId, quantity, supplier, purchasePrice, notes, date }
    const product = Inventory.getProductById(opts.productId);
    if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };

    const qty = Math.floor(Number(opts.quantity));
    if (!Utils.isPositiveNumber(qty)) {
      return { ok: false, error: 'Jumlah masuk harus lebih besar dari 0.' };
    }
    const purchasePrice = Number(opts.purchasePrice) || 0;
    if (purchasePrice < 0) return { ok: false, error: 'Harga beli tidak valid.' };

    const previousStock = Number(product.currentStock) || 0;
    const newStock = previousStock + qty;
    const date = opts.date ? new Date(opts.date) : new Date();

    const trxId = opts.id || ('TRX-IN-' + Date.now().toString().slice(-7));
    const trx = {
      id: trxId,
      date: date.toISOString(),
      productId: product.id,
      productName: product.name,
      supplier: opts.supplier || '-',
      quantity: qty,
      purchasePrice: purchasePrice,
      totalValue: qty * purchasePrice,
      notes: opts.notes || ''
    };

    // 1) Update product stock + status
    product.currentStock = newStock;
    Inventory.recalcStatus(product);
    saveProduct(product);

    // 2) Store transaction
    const list = Storage.getStockIn();
    list.push(trx);
    Storage.setStockIn(list);

    // 3) Record history
    pushHistory({
      id: Utils.genId('HIS'),
      date: trx.date,
      transactionId: trx.id,
      productId: product.id,
      productName: product.name,
      type: 'IN',
      quantity: qty,
      previousStock: previousStock,
      newStock: newStock,
      notes: opts.notes || ('Stok masuk dari ' + (opts.supplier || '-'))
    });

    return { ok: true, transaction: trx };
  };

  /* ---------- Stock-Out (Barang Keluar) ------------------------------- */
  // opts: { productId, quantity, outCategory, sellingPrice, notes, date }
  Inventory.recordStockOut = function (opts) {
    const product = Inventory.getProductById(opts.productId);
    if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };

    const qty = Math.floor(Number(opts.quantity));
    if (!Utils.isPositiveNumber(qty)) {
      return { ok: false, error: 'Jumlah keluar harus lebih besar dari 0.' };
    }

    const previousStock = Number(product.currentStock) || 0;
    if (qty > previousStock) {
      return {
        ok: false,
        error: 'Jumlah keluar (' + qty + ') melebihi stok tersedia (' + previousStock + '). ' +
               'Stok tidak boleh negatif.'
      };
    }

    const outCategory = opts.outCategory || 'Other';
    const sellingPrice = Number(opts.sellingPrice) || 0;
    const date = opts.date ? new Date(opts.date) : new Date();
    const newStock = previousStock - qty;

    const trxId = opts.id || ('TRX-OUT-' + Date.now().toString().slice(-7));
    const trx = {
      id: trxId,
      date: date.toISOString(),
      productId: product.id,
      productName: product.name,
      outCategory: outCategory,
      quantity: qty,
      sellingPrice: outCategory === 'Customer Sales' ? sellingPrice : 0,
      totalValue: outCategory === 'Customer Sales' ? (qty * sellingPrice) : 0,
      notes: opts.notes || ''
    };

    // Update product
    product.currentStock = newStock;
    Inventory.recalcStatus(product);
    saveProduct(product);

    // Store transaction
    const list = Storage.getStockOut();
    list.push(trx);
    Storage.setStockOut(list);

    // History
    pushHistory({
      id: Utils.genId('HIS'),
      date: trx.date,
      transactionId: trx.id,
      productId: product.id,
      productName: product.name,
      type: 'OUT',
      quantity: qty,
      previousStock: previousStock,
      newStock: newStock,
      notes: opts.notes || ('Stok keluar: ' + outCategory)
    });

    return { ok: true, transaction: trx };
  };

  /* ---------- Adjustment (penyesuaian stok manual) -------------------- */
  // Used when admin needs to correct inventory. Always recorded.
  Inventory.recordAdjustment = function (opts) {
    // opts: { productId, newQty, reason }
    const product = Inventory.getProductById(opts.productId);
    if (!product) return { ok: false, error: 'Produk tidak ditemukan.' };
    const newQty = Math.floor(Number(opts.newQty));
    if (newQty < 0 || isNaN(newQty)) return { ok: false, error: 'Jumlah baru tidak valid.' };

    const previousStock = Number(product.currentStock) || 0;
    const diff = newQty - previousStock;
    if (diff === 0) return { ok: false, error: 'Tidak ada perubahan stok.' };

    const date = new Date();
    product.currentStock = newQty;
    Inventory.recalcStatus(product);
    saveProduct(product);

    const trxId = 'TRX-ADJ-' + Date.now().toString().slice(-7);
    pushHistory({
      id: Utils.genId('HIS'),
      date: date.toISOString(),
      transactionId: trxId,
      productId: product.id,
      productName: product.name,
      type: 'ADJUSTMENT',
      quantity: diff,
      previousStock: previousStock,
      newStock: newQty,
      notes: opts.reason || ('Penyesuaian stok manual')
    });

    return { ok: true, transactionId: trxId };
  };

  /* ---------- Product CRUD (without erasing history) ------------------ */
  // When deleting a product we KEEP all stock-in/out/history records but
  // mark the product as archived. For this demo we physically remove the
  // product but never touch transactions/history.
  Inventory.createProduct = function (data) {
    const products = Storage.getProducts();
    const existing = products.find(function (p) { return p.id === data.id; });
    if (existing) return { ok: false, error: 'SKU/ID sudah digunakan.' };

    const openingStock = Number(data.currentStock) || 0;
    const product = {
      id: data.id,
      name: data.name,
      image: data.image || 'assets/images/serum-glow.svg',
      brand: data.brand,
      category: data.category,
      description: data.description || '',
      usage: data.usage || '',
      purchasePrice: Number(data.purchasePrice) || 0,
      sellingPrice: Number(data.sellingPrice) || 0,
      // Start at 0; the opening stock-in below will bring it up to openingStock
      // and record a history entry, keeping the data consistent.
      currentStock: 0,
      minStock: Number(data.minStock) || 0,
      unit: data.unit || 'pcs',
      popularity: Number(data.popularity) || 0,
      createdAt: new Date().toISOString()
    };
    Inventory.recalcStatus(product);
    products.push(product);
    Storage.setProducts(products);

    // If initial stock > 0, record as an opening stock-in so history is consistent.
    if (openingStock > 0) {
      Inventory.recordStockIn({
        productId: product.id,
        quantity: openingStock,
        supplier: data.openingSupplier || '-',
        purchasePrice: product.purchasePrice,
        notes: 'Stok pembukaan produk baru.',
        date: new Date()
      });
    }
    return { ok: true, product: Inventory.getProductById(product.id) };
  };

  Inventory.updateProduct = function (id, data) {
    const products = Storage.getProducts();
    const idx = products.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return { ok: false, error: 'Produk tidak ditemukan.' };
    const p = products[idx];
    ['name', 'image', 'brand', 'category', 'description', 'usage',
     'unit'].forEach(function (f) { if (data[f] != null) p[f] = data[f]; });
    ['purchasePrice', 'sellingPrice', 'minStock', 'popularity'].forEach(function (f) {
      if (data[f] != null) p[f] = Number(data[f]) || 0;
    });
    // currentStock is NOT edited here directly — only via stock-in/out/adjustment.
    // But we allow setting minStock which recalculates status.
    Inventory.recalcStatus(p);
    products[idx] = p;
    Storage.setProducts(products);
    return { ok: true, product: p };
  };

  Inventory.deleteProduct = function (id) {
    const products = Storage.getProducts();
    const idx = products.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return { ok: false, error: 'Produk tidak ditemukan.' };
    products.splice(idx, 1);
    Storage.setProducts(products);
    // NOTE: we deliberately do NOT delete stock-in/out/history records.
    return { ok: true };
  };

  /* ---------- Supplier CRUD ------------------------------------------- */
  Inventory.createSupplier = function (data) {
    const list = Storage.getSuppliers();
    const sup = {
      id: data.id || ('SUP-' + String(Date.now()).slice(-6)),
      name: data.name,
      contactPerson: data.contactPerson || '',
      phone: data.phone || '',
      address: data.address || '',
      notes: data.notes || ''
    };
    list.push(sup);
    Storage.setSuppliers(list);
    return { ok: true, supplier: sup };
  };
  Inventory.updateSupplier = function (id, data) {
    const list = Storage.getSuppliers();
    const idx = list.findIndex(function (s) { return s.id === id; });
    if (idx === -1) return { ok: false, error: 'Supplier tidak ditemukan.' };
    ['name', 'contactPerson', 'phone', 'address', 'notes'].forEach(function (f) {
      if (data[f] != null) list[idx][f] = data[f];
    });
    Storage.setSuppliers(list);
    return { ok: true, supplier: list[idx] };
  };
  Inventory.deleteSupplier = function (id) {
    const list = Storage.getSuppliers().filter(function (s) { return s.id !== id; });
    Storage.setSuppliers(list);
    return { ok: true };
  };

  /* ---------- Summary stats ------------------------------------------- */
  Inventory.summary = function () {
    const products = Storage.getProducts();
    const stockIn = Storage.getStockIn();
    const stockOut = Storage.getStockOut();
    const suppliers = Storage.getSuppliers();

    let totalUnits = 0;
    let lowCount = 0;
    let outCount = 0;
    let inventoryValue = 0; // purchase-price based
    let retailValue = 0;

    products.forEach(function (p) {
      const cur = Number(p.currentStock) || 0;
      const min = Number(p.minStock) || 0;
      totalUnits += cur;
      inventoryValue += cur * (Number(p.purchasePrice) || 0);
      retailValue += cur * (Number(p.sellingPrice) || 0);
      const st = Utils.stockStatus(cur, min);
      if (st === 'Low Stock') lowCount++;
      if (st === 'Out of Stock') outCount++;
    });

    return {
      totalProducts: products.length,
      totalUnits: totalUnits,
      totalStockIn: stockIn.length,
      totalStockOut: stockOut.length,
      lowStock: lowCount,
      outOfStock: outCount,
      inventoryValue: inventoryValue,
      retailValue: retailValue,
      totalSuppliers: suppliers.length
    };
  };

  Inventory.lowStockProducts = function () {
    return Storage.getProducts().filter(function (p) {
      return Utils.stockStatus(p.currentStock, p.minStock) === 'Low Stock';
    });
  };
  Inventory.outOfStockProducts = function () {
    return Storage.getProducts().filter(function (p) {
      return Utils.stockStatus(p.currentStock, p.minStock) === 'Out of Stock';
    });
  };

  /* ---------- Activity data for dashboard chart ----------------------- */
  // Returns last N days of in/out activity counts.
  Inventory.activitySeries = function (days) {
    days = days || 14;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      buckets.push({ date: d, inQty: 0, outQty: 0 });
    }
    const idx0 = buckets[0].date.getTime();
    const idxN = buckets[buckets.length - 1].date.getTime() + 86400000;

    Storage.getStockIn().forEach(function (t) {
      const ts = new Date(t.date).getTime();
      if (ts >= idx0 && ts < idxN) {
        const bIdx = Math.floor((ts - idx0) / 86400000);
        if (bIdx >= 0 && bIdx < buckets.length) buckets[bIdx].inQty += Number(t.quantity) || 0;
      }
    });
    Storage.getStockOut().forEach(function (t) {
      const ts = new Date(t.date).getTime();
      if (ts >= idx0 && ts < idxN) {
        const bIdx = Math.floor((ts - idx0) / 86400000);
        if (bIdx >= 0 && bIdx < buckets.length) buckets[bIdx].outQty += Number(t.quantity) || 0;
      }
    });
    return buckets;
  };

  // Ensure statuses are correct on first load.
  Inventory.refreshAllStatuses();

  global.Inventory = Inventory;
})(window);
