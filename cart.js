/* ==========================================================================
   Alya's Beauty - cart.js
   Shopping cart logic. Persists to localStorage. Enforces stock limits:
   customers cannot order more than available stock.
   ========================================================================== */
(function (global) {
  'use strict';

  const Cart = {};

  /* ---------- Core accessors ----------------------------------------- */
  Cart.get = function () {
    return Storage.getCart();
  };

  Cart.save = function (list) {
    Storage.setCart(list);
    document.dispatchEvent(new CustomEvent('cart:change'));
  };

  Cart.count = function () {
    return Cart.get().reduce(function (s, i) { return s + i.quantity; }, 0);
  };

  Cart.findItem = function (productId) {
    return Cart.get().find(function (i) { return i.productId === productId; });
  };

  /* ---------- Add / update / remove ---------------------------------- */
  Cart.add = function (productId, quantity) {
    quantity = Math.max(1, Math.floor(Number(quantity) || 1));
    const product = Inventory.getProductById(productId);
    if (!product) { Utils.toast('Produk tidak ditemukan.', 'error'); return; }
    if (Utils.stockStatus(product.currentStock, product.minStock) === 'Out of Stock') {
      Utils.toast('Maaf, produk ini sedang habis.', 'error');
      return;
    }
    const list = Cart.get();
    const existing = list.find(function (i) { return i.productId === productId; });
    const currentInCart = existing ? existing.quantity : 0;
    const requested = currentInCart + quantity;

    if (requested > product.currentStock) {
      Utils.toast(
        'Jumlah melebihi stok tersedia (' + product.currentStock + ' ' + product.unit + ').',
        'error'
      );
      // Cap at available stock
      if (existing) existing.quantity = product.currentStock;
      else list.push({ productId: productId, quantity: product.currentStock });
      Cart.save(list);
      return;
    }

    if (existing) existing.quantity = requested;
    else list.push({ productId: productId, quantity: quantity });

    Cart.save(list);
    Utils.toast(product.name + ' ditambahkan ke keranjang.', 'success');
  };

  Cart.setQty = function (productId, quantity) {
    quantity = Math.max(0, Math.floor(Number(quantity) || 0));
    const product = Inventory.getProductById(productId);
    if (!product) return;
    const list = Cart.get();
    const idx = list.findIndex(function (i) { return i.productId === productId; });
    if (quantity <= 0) {
      if (idx !== -1) list.splice(idx, 1);
      Cart.save(list);
      return;
    }
    if (quantity > product.currentStock) {
      Utils.toast('Stok tersedia hanya ' + product.currentStock + ' ' + product.unit + '.', 'error');
      quantity = product.currentStock;
    }
    if (idx === -1) list.push({ productId: productId, quantity: quantity });
    else list[idx].quantity = quantity;
    Cart.save(list);
  };

  Cart.increment = function (productId) {
    const item = Cart.findItem(productId);
    Cart.setQty(productId, (item ? item.quantity : 0) + 1);
  };

  Cart.decrement = function (productId) {
    const item = Cart.findItem(productId);
    Cart.setQty(productId, (item ? item.quantity : 0) - 1);
  };

  Cart.remove = function (productId) {
    const list = Cart.get().filter(function (i) { return i.productId !== productId; });
    Cart.save(list);
    Utils.toast('Item dihapus dari keranjang.', 'success');
  };

  Cart.clear = function () {
    Cart.save([]);
  };

  /* ---------- Totals ------------------------------------------------- */
  Cart.lineItems = function () {
    return Cart.get().map(function (i) {
      const p = Inventory.getProductById(i.productId);
      return {
        product: p,
        quantity: i.quantity,
        unitPrice: p ? Number(p.sellingPrice) : 0,
        lineTotal: p ? Number(p.sellingPrice) * i.quantity : 0,
        available: p ? Number(p.currentStock) : 0
      };
    }).filter(function (x) { return x.product; });
  };

  Cart.subtotal = function () {
    return Cart.lineItems().reduce(function (s, i) { return s + i.lineTotal; }, 0);
  };

  Cart.shipping = function () {
    // Flat demonstration shipping
    const sub = Cart.subtotal();
    if (sub === 0) return 0;
    return sub >= 500000 ? 0 : 25000;
  };

  Cart.total = function () {
    return Cart.subtotal() + Cart.shipping();
  };

  /* ---------- Checkout (DEMONSTRATION ONLY) ------------------------- */
  // Generates a stock-out transaction (Customer Sales) for each cart line,
  // clears the cart, and returns a confirmation object. No real payment.
  Cart.checkout = function (customerInfo) {
    const items = Cart.lineItems();
    if (!items.length) return { ok: false, error: 'Keranjang masih kosong.' };

    // Re-validate stock at checkout time
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.quantity > it.available) {
        return { ok: false, error: it.product.name + ' hanya tersisa ' + it.available + '.' };
      }
    }

    const transactions = [];
    items.forEach(function (it) {
      const res = Inventory.recordStockOut({
        productId: it.product.id,
        quantity: it.quantity,
        outCategory: 'Customer Sales',
        sellingPrice: it.unitPrice,
        notes: 'Penjualan demo — ' + (customerInfo.name || 'pelanggan') +
               (customerInfo.notes ? ' — ' + customerInfo.notes : '')
      });
      if (res.ok) transactions.push(res.transaction);
    });

    const order = {
      orderId: 'ORD-' + Date.now().toString().slice(-8),
      date: new Date().toISOString(),
      customer: customerInfo,
      items: items.map(function (it) {
        return {
          name: it.product.name,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          lineTotal: it.lineTotal
        };
      }),
      subtotal: Cart.subtotal(),
      shipping: Cart.shipping(),
      total: Cart.total()
    };

    Cart.clear();
    return { ok: true, order: order };
  };

  global.Cart = Cart;
})(window);
