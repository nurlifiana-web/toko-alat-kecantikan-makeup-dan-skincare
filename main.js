/* ==========================================================================
   Alya's Beauty - main.js
   Public storefront orchestration: hero, featured categories, featured /
   best-seller / new arrival sections, catalog page, product detail page,
   cart drawer, checkout demonstration. Hash-based routing (no framework).
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Header cart badge -------------------------------------- */
  function updateCartBadge() {
    const badges = Utils.$$('.cart-count');
    const count = Cart.count();
    badges.forEach(function (b) {
      b.textContent = count;
      b.style.display = count > 0 ? '' : 'none';
    });
  }

  /* ---------- Render: home sections ---------------------------------- */
  function renderFeaturedCategories() {
    const cats = [
      { name: 'Makeup', icon: 'lipstick', desc: 'Lipstick, foundation, mascara, dan palet mata.' },
      { name: 'Skincare', icon: 'serum', desc: 'Serum, pelembab, dan perawatan kulit premium.' },
      { name: 'Facial Care', icon: 'cleanser', desc: 'Pembersih, toner, dan perawatan wajah harian.' },
      { name: 'Beauty Accessories', icon: 'brush', desc: 'Kuas, cermin, dan aksesori beauty elegan.' }
    ];
    const container = Utils.$('#featured-categories-grid');
    if (!container) return;
    container.innerHTML = cats.map(function (c) {
      return (
        '<a href="#shop?category=' + encodeURIComponent(c.name) + '" class="category-card">' +
          '<div class="category-icon" aria-hidden="true">' +
            '<span class="cat-glyph cat-' + c.icon + '"></span>' +
          '</div>' +
          '<h3>' + c.name + '</h3>' +
          '<p>' + c.desc + '</p>' +
        '</a>'
      );
    }).join('');
  }

  function renderFeaturedProducts() {
    const container = Utils.$('#featured-products-grid');
    if (!container) return;
    Products.renderGrid(container, Products.featured(4));
  }

  function renderBestSellers() {
    const container = Utils.$('#bestsellers-grid');
    if (!container) return;
    Products.renderGrid(container, Products.bestSellers(4));
  }

  function renderNewArrivals() {
    const container = Utils.$('#newarrivals-grid');
    if (!container) return;
    Products.renderGrid(container, Products.newArrivals(4));
  }

  function renderTestimonials() {
    const container = Utils.$('#testimonials-grid');
    if (!container) return;
    const testimonials = [
      { name: 'Rina K.', role: 'Pelanggan sejak 2024', text: 'Serum Vitamin C-nya bikin kulit aku lebih cerah dalam dua minggu. Packaging-nya elegan banget!' },
      { name: 'Maya S.', role: 'Makeup enthusiast', text: 'Foundation Ivory Silk coverage-nya natural dan tahan seharian. Sekarang jadi andalan aku.' },
      { name: 'Dewi A.', role: 'Pelanggan baru', text: 'Pelayanan ramah, pengiriman cepat, dan produknya sesuai deskripsi. Recommended banget!' }
    ];
    container.innerHTML = testimonials.map(function (t) {
      return (
        '<figure class="testimonial-card">' +
          '<div class="testimonial-stars" aria-label="5 dari 5 bintang">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
          '<blockquote>"' + Utils.escapeHtml(t.text) + '"</blockquote>' +
          '<figcaption>' +
            '<strong>' + Utils.escapeHtml(t.name) + '</strong>' +
            '<span>' + Utils.escapeHtml(t.role) + '</span>' +
          '</figcaption>' +
        '</figure>'
      );
    }).join('');
  }

  /* ---------- Render: catalog page ----------------------------------- */
  function renderCatalog(query) {
    const section = Utils.$('#page-shop');
    if (!section) return;
    const searchInput = Utils.$('#catalog-search', section);
    const categorySel = Utils.$('#catalog-category', section);
    const sortSel = Utils.$('#catalog-sort', section);

    // Apply query string ?category=Makeup
    if (query && query.category) {
      Products.setCategory(query.category);
    }

    // Sync controls with current state
    if (searchInput) searchInput.value = Products.getSearch();
    if (categorySel) categorySel.value = Products.getCategory();
    if (sortSel) sortSel.value = Products.getSort();

    function refresh() {
      const grid = Utils.$('#catalog-grid', section);
      Products.renderGrid(grid, Products.filtered());
      const count = Products.filtered().length;
      const countEl = Utils.$('#catalog-count', section);
      if (countEl) countEl.textContent = count + ' produk ditemukan';
    }
    refresh();

    if (searchInput) {
      searchInput.addEventListener('input', Utils.debounce(function () {
        Products.setSearch(searchInput.value);
        refresh();
      }, 200));
    }
    if (categorySel) {
      categorySel.addEventListener('change', function () {
        Products.setCategory(categorySel.value);
        refresh();
      });
    }
    if (sortSel) {
      sortSel.addEventListener('change', function () {
        Products.setSort(sortSel.value);
        refresh();
      });
    }
  }

  // (state getters live on the Products object in products.js)

  /* ---------- Render: product detail --------------------------------- */
  function renderProductDetail(id) {
    const section = Utils.$('#product-detail-page');
    if (!section) return;
    const product = Products.byId(id);
    if (!product) {
      section.innerHTML =
        '<div class="empty-state">' +
        '<h3>Produk tidak ditemukan</h3>' +
        '<p>Produk mungkin telah dihapus atau ID tidak valid.</p>' +
        '<a href="#shop" class="btn btn-primary">Kembali ke Katalog</a>' +
        '</div>';
      return;
    }
    section.innerHTML = Products.detailHTML(product);
    // Bind qty + add to cart
    const qtyInput = Utils.$('.qty-input', section);
    const inc = Utils.$('.qty-inc', section);
    const dec = Utils.$('.qty-dec', section);
    const addBtn = Utils.$('.detail-add-cart', section);
    if (inc) inc.addEventListener('click', function () {
      const max = Number(qtyInput.max) || 1;
      let v = Number(qtyInput.value) + 1;
      if (v > max) v = max;
      qtyInput.value = v;
    });
    if (dec) dec.addEventListener('click', function () {
      let v = Number(qtyInput.value) - 1;
      if (v < 1) v = 1;
      qtyInput.value = v;
    });
    if (addBtn) addBtn.addEventListener('click', function () {
      Cart.add(product.id, Number(qtyInput.value) || 1);
    });
  }

  /* ---------- Cart drawer -------------------------------------------- */
  function openCartDrawer() {
    const drawer = Utils.$('#cart-drawer');
    const overlay = Utils.$('#cart-overlay');
    if (!drawer) return;
    renderCartDrawer();
    drawer.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCartDrawer() {
    const drawer = Utils.$('#cart-drawer');
    const overlay = Utils.$('#cart-overlay');
    if (!drawer) return;
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function renderCartDrawer() {
    const drawer = Utils.$('#cart-drawer');
    if (!drawer) return;
    const body = Utils.$('.cart-drawer-body', drawer);
    const items = Cart.lineItems();
    if (!items.length) {
      body.innerHTML =
        '<div class="empty-state empty-cart">' +
        '<div class="empty-icon" aria-hidden="true">&#128722;</div>' +
        '<h3>Keranjang Anda kosong</h3>' +
        '<p>Jelajahi koleksi beauty kami dan temukan favorit Anda.</p>' +
        '<a href="#shop" class="btn btn-primary" data-close-cart>Mulai Belanja</a>' +
        '</div>';
      Utils.$('.cart-subtotal', drawer).textContent = Utils.formatIDR(0);
      Utils.$('.cart-shipping', drawer).textContent = Utils.formatIDR(0);
      Utils.$('.cart-total', drawer).textContent = Utils.formatIDR(0);
      const checkoutBtn = Utils.$('.cart-checkout-btn', drawer);
      if (checkoutBtn) checkoutBtn.disabled = true;
      bindCartClose(body);
      return;
    }
    body.innerHTML = items.map(function (it) {
      return (
        '<div class="cart-line" data-id="' + Utils.escapeHtml(it.product.id) + '">' +
          '<img src="' + Utils.escapeHtml(it.product.image) + '" alt="' + Utils.escapeHtml(it.product.name) + '" class="cart-line-img">' +
          '<div class="cart-line-info">' +
            '<p class="cart-line-brand">' + Utils.escapeHtml(it.product.brand) + '</p>' +
            '<p class="cart-line-name">' + Utils.escapeHtml(it.product.name) + '</p>' +
            '<p class="cart-line-price">' + Utils.formatIDR(it.unitPrice) + '</p>' +
            '<div class="cart-line-controls">' +
              '<div class="qty-control qty-control-sm">' +
                '<button type="button" class="qty-btn" data-action="dec" aria-label="Kurangi">&minus;</button>' +
                '<input type="number" class="qty-input" value="' + it.quantity + '" min="0" max="' + it.available + '">' +
                '<button type="button" class="qty-btn" data-action="inc" aria-label="Tambah">+</button>' +
              '</div>' +
              '<button type="button" class="link-remove" data-action="remove">Hapus</button>' +
            '</div>' +
            '<p class="cart-line-total">' + Utils.formatIDR(it.lineTotal) + '</p>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    Utils.$('.cart-subtotal', drawer).textContent = Utils.formatIDR(Cart.subtotal());
    Utils.$('.cart-shipping', drawer).textContent = Cart.shipping() === 0 ? 'Gratis' : Utils.formatIDR(Cart.shipping());
    Utils.$('.cart-total', drawer).textContent = Utils.formatIDR(Cart.total());
    const checkoutBtn = Utils.$('.cart-checkout-btn', drawer);
    if (checkoutBtn) checkoutBtn.disabled = false;

    // Bind line controls
    Utils.$$('.cart-line', body).forEach(function (line) {
      const id = line.getAttribute('data-id');
      Utils.$$('.qty-btn', line).forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('data-action') === 'inc') Cart.increment(id);
          else Cart.decrement(id);
        });
      });
      const qi = Utils.$('.qty-input', line);
      if (qi) qi.addEventListener('change', function () {
        Cart.setQty(id, Number(qi.value) || 0);
      });
      const rm = Utils.$('[data-action="remove"]', line);
      if (rm) rm.addEventListener('click', function () {
        Cart.remove(id);
      });
    });
    bindCartClose(body);
  }

  function bindCartClose(root) {
    Utils.$$('[data-close-cart]', root).forEach(function (a) {
      a.addEventListener('click', closeCartDrawer);
    });
  }

  /* ---------- Checkout demonstration --------------------------------- */
  function openCheckout() {
    if (!Cart.lineItems().length) {
      Utils.toast('Keranjang masih kosong.', 'error');
      return;
    }
    closeCartDrawer();
    location.hash = '#checkout';
  }

  function renderCheckout() {
    const section = Utils.$('#checkout-page');
    if (!section) return;
    const items = Cart.lineItems();
    if (!items.length) {
      section.innerHTML =
        '<div class="empty-state">' +
        '<h3>Keranjang kosong</h3>' +
        '<p>Tambahkan produk ke keranjang sebelum checkout.</p>' +
        '<a href="#shop" class="btn btn-primary">Ke Katalog</a>' +
        '</div>';
      return;
    }
    section.innerHTML =
      '<div class="checkout-grid">' +
        '<form id="checkout-form" class="checkout-form" novalidate>' +
          '<h2 class="checkout-heading">Informasi Pelanggan</h2>' +
          '<div class="form-row">' +
            '<div class="form-field">' +
              '<label for="co-name">Nama Lengkap *</label>' +
              '<input type="text" id="co-name" name="name" required>' +
              '<span class="field-error"></span>' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="co-phone">Nomor Telepon *</label>' +
              '<input type="tel" id="co-phone" name="phone" required>' +
              '<span class="field-error"></span>' +
            '</div>' +
          '</div>' +
          '<div class="form-field">' +
            '<label for="co-email">Email</label>' +
            '<input type="email" id="co-email" name="email">' +
          '</div>' +
          '<h2 class="checkout-heading">Alamat Pengiriman</h2>' +
          '<div class="form-field">' +
            '<label for="co-address">Alamat Lengkap *</label>' +
            '<textarea id="co-address" name="address" rows="3" required></textarea>' +
            '<span class="field-error"></span>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-field">' +
              '<label for="co-city">Kota *</label>' +
              '<input type="text" id="co-city" name="city" required>' +
              '<span class="field-error"></span>' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="co-postal">Kode Pos</label>' +
              '<input type="text" id="co-postal" name="postal">' +
            '</div>' +
          '</div>' +
          '<h2 class="checkout-heading">Metode Pembayaran (Demonstrasi)</h2>' +
          '<div class="payment-options">' +
            '<label class="payment-option"><input type="radio" name="payment" value="Transfer Bank" checked> <span>Transfer Bank (BCA / Mandiri)</span></label>' +
            '<label class="payment-option"><input type="radio" name="payment" value="E-Wallet"> <span>E-Wallet (OVO / GoPay / Dana)</span></label>' +
            '<label class="payment-option"><input type="radio" name="payment" value="COD"> <span>Bayar di Tempat (COD)</span></label>' +
          '</div>' +
          '<p class="demo-notice">Checkout ini adalah fitur demonstrasi. Tidak ada pembayaran nyata atau pengiriman yang diproses.</p>' +
          '<div class="form-field">' +
            '<label for="co-notes">Catatan Pesanan (opsional)</label>' +
            '<textarea id="co-notes" name="notes" rows="2"></textarea>' +
          '</div>' +
        '</form>' +
        '<aside class="checkout-summary">' +
          '<h3>Ringkasan Pesanan</h3>' +
          '<div class="checkout-summary-items">' +
            items.map(function (it) {
              return (
                '<div class="summary-line">' +
                  '<img src="' + Utils.escapeHtml(it.product.image) + '" alt="">' +
                  '<div>' +
                    '<p class="summary-line-name">' + Utils.escapeHtml(it.product.name) + '</p>' +
                    '<p class="summary-line-meta">' + it.quantity + ' &times; ' + Utils.formatIDR(it.unitPrice) + '</p>' +
                  '</div>' +
                  '<p class="summary-line-total">' + Utils.formatIDR(it.lineTotal) + '</p>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div class="summary-totals">' +
            '<div><span>Subtotal</span><span>' + Utils.formatIDR(Cart.subtotal()) + '</span></div>' +
            '<div><span>Ongkos Kirim</span><span>' + (Cart.shipping() === 0 ? 'Gratis' : Utils.formatIDR(Cart.shipping())) + '</span></div>' +
            '<div class="summary-grand"><span>Total</span><span>' + Utils.formatIDR(Cart.total()) + '</span></div>' +
          '</div>' +
          '<button type="submit" form="checkout-form" class="btn btn-primary btn-block btn-lg">Konfirmasi Pesanan</button>' +
          '<a href="#shop" class="continue-link">&larr; Lanjutkan belanja</a>' +
        '</aside>' +
      '</div>';

    const form = Utils.$('#checkout-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateCheckout(form)) return;
      const fd = new FormData(form);
      const info = {
        name: fd.get('name'),
        phone: fd.get('phone'),
        email: fd.get('email'),
        address: fd.get('address'),
        city: fd.get('city'),
        postal: fd.get('postal'),
        payment: fd.get('payment'),
        notes: fd.get('notes')
      };
      const res = Cart.checkout(info);
      if (!res.ok) {
        Utils.toast(res.error, 'error');
        return;
      }
      renderOrderConfirmation(res.order);
    });
  }

  function validateCheckout(form) {
    let ok = true;
    ['name', 'phone', 'address', 'city'].forEach(function (name) {
      const field = form.querySelector('[name="' + name + '"]');
      const err = field.parentElement.querySelector('.field-error');
      if (!Utils.isRequired(field.value)) {
        err.textContent = 'Wajib diisi.';
        ok = false;
      } else {
        err.textContent = '';
      }
    });
    return ok;
  }

  function renderOrderConfirmation(order) {
    const section = Utils.$('#checkout-page');
    section.innerHTML =
      '<div class="order-confirmation">' +
        '<div class="confirmation-check" aria-hidden="true">&#10004;</div>' +
        '<h2>Pesanan Diterima!</h2>' +
        '<p class="confirmation-sub">Terima kasih, ' + Utils.escapeHtml(order.customer.name) + '. ' +
        'Pesanan demo Anda telah dicatat di sistem inventaris.</p>' +
        '<div class="confirmation-card">' +
          '<div class="confirmation-row"><span>Nomor Pesanan</span><strong>' + order.orderId + '</strong></div>' +
          '<div class="confirmation-row"><span>Tanggal</span><strong>' + Utils.formatDateTimeID(order.date) + '</strong></div>' +
          '<div class="confirmation-row"><span>Metode Pembayaran</span><strong>' + Utils.escapeHtml(order.customer.payment) + '</strong></div>' +
          '<hr>' +
          order.items.map(function (it) {
            return '<div class="confirmation-row"><span>' + Utils.escapeHtml(it.name) + ' &times; ' + it.quantity + '</span><span>' + Utils.formatIDR(it.lineTotal) + '</span></div>';
          }).join('') +
          '<hr>' +
          '<div class="confirmation-row"><span>Subtotal</span><span>' + Utils.formatIDR(order.subtotal) + '</span></div>' +
          '<div class="confirmation-row"><span>Ongkos Kirim</span><span>' + (order.shipping === 0 ? 'Gratis' : Utils.formatIDR(order.shipping)) + '</span></div>' +
          '<div class="confirmation-row confirmation-grand"><span>Total</span><span>' + Utils.formatIDR(order.total) + '</span></div>' +
        '</div>' +
        '<p class="demo-notice">Demonstrasi: tidak ada pembayaran nyata atau pengiriman yang diproses. ' +
        'Stok produk telah dikurangi otomatis melalui transaksi barang keluar.</p>' +
        '<a href="#shop" class="btn btn-primary btn-lg">Belanja Lagi</a>' +
      '</div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Router ------------------------------------------------- */
  function showPage(hash) {
    // Hide all top-level pages
    Utils.$$('.page').forEach(function (p) { p.hidden = true; });
    const parts = hash.replace(/^#/, '').split('?');
    const route = parts[0] || 'home';
    const queryStr = parts[1] || '';
    const query = {};
    queryStr.split('&').forEach(function (kv) {
      const pair = kv.split('=');
      if (pair[0]) query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || '');
    });

    let target = route;
    if (route === '' || route === 'home') target = 'home';
    else if (route === 'shop' || route === 'product' || route === 'checkout') target = route;
    else if (route === 'about') target = 'about';
    else if (route === 'contact') target = 'contact';
    else target = 'home';

    const page = Utils.$('#page-' + target);
    if (page) page.hidden = false;

    if (target === 'home') {
      renderFeaturedCategories();
      renderFeaturedProducts();
      renderBestSellers();
      renderNewArrivals();
      renderTestimonials();
    } else if (target === 'shop') {
      renderCatalog(query);
    } else if (target === 'product') {
      renderProductDetail(query.id);
    } else if (target === 'checkout') {
      renderCheckout();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function router() {
    showPage(location.hash || '#home');
  }

  /* ---------- Mobile nav --------------------------------------------- */
  function bindNav() {
    const nav = Utils.$('#main-nav');
    const toggle = Utils.$('#nav-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
    });
    Utils.$$('#main-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
      });
    });

    // Cart button(s)
    Utils.$$('.cart-trigger').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        openCartDrawer();
      });
    });
    const closeCart = Utils.$('#cart-close');
    if (closeCart) closeCart.addEventListener('click', closeCartDrawer);
    const overlay = Utils.$('#cart-overlay');
    if (overlay) overlay.addEventListener('click', closeCartDrawer);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeCartDrawer();
    });

    // Checkout button in drawer
    const coBtn = Utils.$('.cart-checkout-btn');
    if (coBtn) coBtn.addEventListener('click', openCheckout);

    // Smooth scroll for hash links handled by CSS scroll-behavior
  }

  /* ---------- Init --------------------------------------------------- */
  function init() {
    bindNav();
    updateCartBadge();
    document.addEventListener('cart:change', function () {
      updateCartBadge();
      if (Utils.$('#cart-drawer.open')) renderCartDrawer();
    });
    window.addEventListener('hashchange', router);
    router();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
