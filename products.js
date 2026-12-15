/* ==========================================================================
   Alya's Beauty - products.js
   Public storefront catalog rendering: product cards, product detail view,
   search, filter by category, sort by price/popularity.
   ========================================================================== */
(function (global) {
  'use strict';

  const Products = {};

  // In-memory cache of the current catalog view state
  const state = {
    search: '',
    category: 'All',
    sort: 'popularity' // popularity | price-asc | price-desc | name
  };

  /* ---------- All products (sorted by popularity for storefront) ----- */
  Products.all = function () {
    return Storage.getProducts();
  };

  Products.byId = function (id) {
    return Inventory.getProductById(id);
  };

  /* ---------- Featured / Best-sellers / New arrivals ----------------- */
  Products.featured = function (limit) {
    limit = limit || 4;
    return Products.all()
      .filter(function (p) { return (Number(p.currentStock) || 0) > 0; })
      .sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); })
      .slice(0, limit);
  };

  Products.bestSellers = function (limit) {
    limit = limit || 4;
    // Based on stock-out customer sales volume
    const sales = {};
    Storage.getStockOut().forEach(function (t) {
      if (t.outCategory === 'Customer Sales') {
        sales[t.productId] = (sales[t.productId] || 0) + (Number(t.quantity) || 0);
      }
    });
    return Products.all()
      .map(function (p) { return { p: p, sold: sales[p.id] || 0 }; })
      .sort(function (a, b) { return b.sold - a.sold; })
      .slice(0, limit)
      .map(function (x) { return x.p; });
  };

  Products.newArrivals = function (limit) {
    limit = limit || 4;
    return Products.all()
      .slice()
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); })
      .slice(0, limit);
  };

  /* ---------- Filtering & sorting ------------------------------------ */
  Products.setSearch = function (q) { state.search = (q || '').toLowerCase(); };
  Products.setCategory = function (c) { state.category = c || 'All'; };
  Products.setSort = function (s) { state.sort = s; };
  Products.getSearch = function () { return state.search; };
  Products.getCategory = function () { return state.category; };
  Products.getSort = function () { return state.sort; };

  Products.filtered = function () {
    let list = Products.all().slice();
    if (state.category !== 'All') {
      list = list.filter(function (p) { return p.category === state.category; });
    }
    if (state.search) {
      list = list.filter(function (p) {
        return (p.name + ' ' + p.brand + ' ' + p.category).toLowerCase().indexOf(state.search) !== -1;
      });
    }
    switch (state.sort) {
      case 'price-asc':
        list.sort(function (a, b) { return a.sellingPrice - b.sellingPrice; }); break;
      case 'price-desc':
        list.sort(function (a, b) { return b.sellingPrice - a.sellingPrice; }); break;
      case 'name':
        list.sort(function (a, b) { return a.name.localeCompare(b.name); }); break;
      default: // popularity
        list.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
    }
    return list;
  };

  /* ---------- Card rendering ----------------------------------------- */
  function statusBadge(p) {
    const status = Utils.stockStatus(p.currentStock, p.minStock);
    const label = Utils.statusLabel(status);
    const cls = Utils.statusClass(status);
    if (status === 'Out of Stock') {
      return '<span class="badge badge-out ' + cls + '">' + label + '</span>';
    }
    if (status === 'Low Stock') {
      return '<span class="badge badge-low ' + cls + '">' + label + ' (' + p.currentStock + ')</span>';
    }
    return '<span class="badge badge-in ' + cls + '">' + label + '</span>';
  }
  Products.statusBadge = statusBadge;

  Products.cardHTML = function (p) {
    const out = Utils.stockStatus(p.currentStock, p.minStock) === 'Out of Stock';
    return (
      '<article class="product-card" data-id="' + Utils.escapeHtml(p.id) + '">' +
        '<a href="#product/' + Utils.escapeHtml(p.id) + '" class="product-card-link" aria-label="Lihat detail ' + Utils.escapeHtml(p.name) + '">' +
          '<div class="product-card-media">' +
            '<img src="' + Utils.escapeHtml(p.image) + '" alt="' + Utils.escapeHtml(p.name) + '" loading="lazy">' +
            (out ? '<span class="sold-out-ribbon">Habis</span>' : '') +
          '</div>' +
          '<div class="product-card-body">' +
            '<p class="product-brand">' + Utils.escapeHtml(p.brand) + '</p>' +
            '<h3 class="product-name">' + Utils.escapeHtml(p.name) + '</h3>' +
            '<p class="product-price">' + Utils.formatIDR(p.sellingPrice) + '</p>' +
            statusBadge(p) +
          '</div>' +
        '</a>' +
        '<div class="product-card-actions">' +
          '<button class="btn btn-primary btn-sm add-to-cart-btn" data-id="' + Utils.escapeHtml(p.id) + '" ' +
            (out ? 'disabled' : '') + '>' +
            (out ? 'Stok Habis' : 'Tambah ke Keranjang') +
          '</button>' +
        '</div>' +
      '</article>'
    );
  };

  Products.renderGrid = function (container, list) {
    if (!container) return;
    if (!list.length) {
      container.innerHTML =
        '<div class="empty-state">' +
        '<div class="empty-icon" aria-hidden="true">&#128269;</div>' +
        '<h3>Produk tidak ditemukan</h3>' +
        '<p>Coba kata kunci lain atau ubah filter kategori.</p>' +
        '</div>';
      return;
    }
    container.innerHTML = list.map(Products.cardHTML).join('');
    // Bind add-to-cart buttons
    Utils.$$('.add-to-cart-btn', container).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (btn.disabled) return;
        Cart.add(btn.getAttribute('data-id'), 1);
      });
    });
  };

  /* ---------- Detail view -------------------------------------------- */
  Products.detailHTML = function (p) {
    const status = Utils.stockStatus(p.currentStock, p.minStock);
    const out = status === 'Out of Stock';
    const max = Number(p.currentStock) || 0;
    return (
      '<div class="product-detail">' +
        '<div class="product-detail-media">' +
          '<img src="' + Utils.escapeHtml(p.image) + '" alt="' + Utils.escapeHtml(p.name) + '">' +
        '</div>' +
        '<div class="product-detail-info">' +
          '<p class="product-brand">' + Utils.escapeHtml(p.brand) + ' &middot; ' + Utils.escapeHtml(p.category) + '</p>' +
          '<h1 class="product-detail-title">' + Utils.escapeHtml(p.name) + '</h1>' +
          '<p class="product-detail-price">' + Utils.formatIDR(p.sellingPrice) + '</p>' +
          statusBadge(p) +
          '<div class="product-detail-section">' +
            '<h4>Deskripsi</h4>' +
            '<p>' + Utils.escapeHtml(p.description) + '</p>' +
          '</div>' +
          (p.usage ? (
            '<div class="product-detail-section">' +
              '<h4>Cara Pakai</h4>' +
              '<p>' + Utils.escapeHtml(p.usage) + '</p>' +
            '</div>'
          ) : '') +
          '<div class="product-detail-section product-meta">' +
            '<div><span>SKU</span><strong>' + Utils.escapeHtml(p.id) + '</strong></div>' +
            '<div><span>Satuan</span><strong>' + Utils.escapeHtml(p.unit) + '</strong></div>' +
            '<div><span>Stok Tersedia</span><strong>' + Utils.formatNumber(p.currentStock) + ' ' + Utils.escapeHtml(p.unit) + '</strong></div>' +
          '</div>' +
          '<div class="product-detail-actions">' +
            '<div class="qty-control">' +
              '<button type="button" class="qty-btn qty-dec" aria-label="Kurangi jumlah">&minus;</button>' +
              '<input type="number" class="qty-input" value="1" min="1" max="' + max + '" ' + (out ? 'disabled' : '') + '>' +
              '<button type="button" class="qty-btn qty-inc" aria-label="Tambah jumlah">+</button>' +
            '</div>' +
            '<button class="btn btn-primary btn-lg detail-add-cart" ' + (out ? 'disabled' : '') + '>' +
              (out ? 'Stok Habis' : 'Tambah ke Keranjang') +
            '</button>' +
          '</div>' +
          '<a href="#shop" class="back-link">&larr; Kembali ke katalog</a>' +
        '</div>' +
      '</div>'
    );
  };

  global.Products = Products;
})(window);
