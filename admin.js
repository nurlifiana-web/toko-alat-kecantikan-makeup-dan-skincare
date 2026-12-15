/* ==========================================================================
   Alya's Beauty - admin.js
   Admin dashboard controller. Handles authentication (demo), sidebar nav,
   and every management module: dashboard overview, products (CRUD),
   stock-in (barang masuk), stock-out (barang keluar), suppliers, and
   inventory history. Reports live in reports.js.
   ========================================================================== */
(function () {
  'use strict';

  /* ======================================================================
     AUTH (demonstration only)
     ==================================================================== */
  function isLoggedIn() {
    const a = Storage.getAuth();
    if (!a) return false;
    // session expires after 8 hours
    return (Date.now() - (a.ts || 0)) < 8 * 60 * 60 * 1000;
  }

  function login(username, password) {
    if (username === Storage.ADMIN_DEMO.username &&
        password === Storage.ADMIN_DEMO.password) {
      Storage.setAuth({ user: username, ts: Date.now() });
      return true;
    }
    return false;
  }

  function logout() {
    Storage.clearAuth();
    showLogin();
  }

  /* ======================================================================
     ROUTING (sidebar sections)
     ==================================================================== */
  const SECTIONS = ['dashboard', 'products', 'stock-in', 'stock-out',
                    'suppliers', 'history', 'reports'];

  function showSection(name) {
    if (!SECTIONS.includes(name)) name = 'dashboard';
    SECTIONS.forEach(function (s) {
      const sec = Utils.$('#section-' + s);
      if (sec) sec.hidden = s !== name;
    });
    Utils.$$('#sidebar-nav .nav-item').forEach(function (n) {
      n.classList.toggle('active', n.getAttribute('data-section') === name);
    });
    const titleEl = Utils.$('#section-title');
    if (titleEl) titleEl.textContent = sectionTitle(name);

    if (name === 'dashboard') renderDashboard();
    else if (name === 'products') ProductsAdmin.render();
    else if (name === 'stock-in') StockInAdmin.render();
    else if (name === 'stock-out') StockOutAdmin.render();
    else if (name === 'suppliers') SuppliersAdmin.render();
    else if (name === 'history') HistoryAdmin.render();
    else if (name === 'reports') ReportsAdmin.render();
  }

  function sectionTitle(name) {
    const map = {
      'dashboard': 'Dashboard',
      'products': 'Manajemen Produk',
      'stock-in': 'Barang Masuk',
      'stock-out': 'Barang Keluar',
      'suppliers': 'Supplier',
      'history': 'Riwayat Inventaris',
      'reports': 'Laporan Inventaris'
    };
    return map[name] || 'Dashboard';
  }

  /* ======================================================================
     LOGIN VIEW
     ==================================================================== */
  function showLogin() {
    Utils.$('#app-shell').hidden = true;
    const loginScreen = Utils.$('#login-screen');
    loginScreen.hidden = false;
    const form = Utils.$('#login-form');
    if (form && !form._bound) {
      form._bound = true;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const u = Utils.$('#login-username', form).value.trim();
        const p = Utils.$('#login-password', form).value;
        const err = Utils.$('#login-error', form);
        if (login(u, p)) {
          err.textContent = '';
          startApp();
        } else {
          err.textContent = 'Username atau password salah. (Demo: admin / alya2026)';
        }
      });
    }
  }

  function startApp() {
    Utils.$('#login-screen').hidden = true;
    Utils.$('#app-shell').hidden = false;
    // Sidebar toggle (mobile)
    const toggle = Utils.$('#sidebar-toggle');
    const sidebar = Utils.$('#sidebar');
    if (toggle) toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
    });
    Utils.$$('#sidebar-nav .nav-item').forEach(function (n) {
      n.addEventListener('click', function () {
        const s = n.getAttribute('data-section');
        showSection(s);
        sidebar.classList.remove('open');
      });
    });
    const logoutBtn = Utils.$('#logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', function () {
      logout();
    });
    showSection('dashboard');
  }

  /* ======================================================================
     DASHBOARD OVERVIEW
     ==================================================================== */
  function renderDashboard() {
    const s = Inventory.summary();
    const cards = [
      { label: 'Total Produk', value: s.totalProducts, icon: 'box', accent: 'burg' },
      { label: 'Total Stok (unit)', value: Utils.formatNumber(s.totalUnits), icon: 'layers', accent: 'wine' },
      { label: 'Transaksi Masuk', value: s.totalStockIn, icon: 'arrow-down', accent: 'champ' },
      { label: 'Transaksi Keluar', value: s.totalStockOut, icon: 'arrow-up', accent: 'rose' },
      { label: 'Stok Menipis', value: s.lowStock, icon: 'alert', accent: 'rose' },
      { label: 'Habis Stok', value: s.outOfStock, icon: 'x-circle', accent: 'wine' }
    ];
    const cardsEl = Utils.$('#dash-cards');
    cardsEl.innerHTML = cards.map(function (c) {
      return (
        '<div class="summary-card summary-' + c.accent + '">' +
          '<div class="summary-icon" aria-hidden="true"><span class="glyph glyph-' + c.icon + '"></span></div>' +
          '<div class="summary-body">' +
            '<p class="summary-value">' + c.value + '</p>' +
            '<p class="summary-label">' + c.label + '</p>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    // Inventory value card
    const valEl = Utils.$('#dash-inventory-value');
    if (valEl) valEl.innerHTML =
      '<div class="value-card">' +
        '<div><p class="value-label">Nilai Inventaris (Harga Beli)</p>' +
        '<p class="value-amount">' + Utils.formatIDR(s.inventoryValue) + '</p></div>' +
        '<div><p class="value-label">Nilai Eceran (Harga Jual)</p>' +
        '<p class="value-amount">' + Utils.formatIDR(s.retailValue) + '</p></div>' +
      '</div>';

    renderActivityChart();
    renderRecentTransactions();
    renderLowStockNotif();
    renderStatusSummary();
  }

  function renderStatusSummary() {
    const wrap = Utils.$('#dash-status-summary');
    if (!wrap) return;
    const products = Storage.getProducts();
    let inStock = 0, low = 0, out = 0;
    products.forEach(function (p) {
      const st = Utils.stockStatus(p.currentStock, p.minStock);
      if (st === 'In Stock') inStock++;
      else if (st === 'Low Stock') low++;
      else out++;
    });
    const total = products.length || 1;
    wrap.innerHTML =
      '<div class="status-summary-list">' +
        '<div class="status-summary-row"><span class="tag status-in">Tersedia</span>' +
          '<span>' + inStock + ' produk</span>' +
          '<div class="bar"><div class="bar-in" style="width:' + (inStock/total*100) + '%"></div></div></div>' +
        '<div class="status-summary-row"><span class="tag status-low">Menipis</span>' +
          '<span>' + low + ' produk</span>' +
          '<div class="bar"><div class="bar-low" style="width:' + (low/total*100) + '%"></div></div></div>' +
        '<div class="status-summary-row"><span class="tag status-out">Habis</span>' +
          '<span>' + out + ' produk</span>' +
          '<div class="bar"><div class="bar-out" style="width:' + (out/total*100) + '%"></div></div></div>' +
      '</div>';
  }

  function renderActivityChart() {
    const canvas = Utils.$('#activity-chart');
    if (!canvas) return;
    const data = Inventory.activitySeries(14);
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight || 240;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const padL = 40, padR = 16, padT = 20, padB = 30;
    const cw = W - padL - padR, ch = H - padT - padB;
    const maxVal = Math.max(1, Math.max.apply(null, data.map(function (d) { return Math.max(d.inQty, d.outQty); })));
    const step = cw / data.length;
    const barW = Math.max(6, step * 0.35);

    // gridlines
    ctx.strokeStyle = '#E5DCD2'; ctx.fillStyle = '#81777A';
    ctx.font = '10px Inter, sans-serif';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const y = padT + ch - (ch * g / 4);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      const label = Math.round(maxVal * g / 4);
      ctx.fillText(String(label), 8, y + 3);
    }

    data.forEach(function (d, i) {
      const x = padL + i * step + step * 0.1;
      // IN bar (burgundy)
      const hIn = (d.inQty / maxVal) * ch;
      ctx.fillStyle = '#702D3B';
      ctx.fillRect(x, padT + ch - hIn, barW, hIn);
      // OUT bar (rose)
      const hOut = (d.outQty / maxVal) * ch;
      ctx.fillStyle = '#C58B91';
      ctx.fillRect(x + barW + 2, padT + ch - hOut, barW, hOut);

      // x labels (every other day)
      if (i % 2 === 0) {
        const dd = d.date.getDate();
        const mm = Utils.toDateInput(d.date).slice(5, 7);
        ctx.fillStyle = '#81777A';
        ctx.fillText(dd + '/' + mm, x, H - 8);
      }
    });

    // legend
    ctx.fillStyle = '#702D3B'; ctx.fillRect(padL, 4, 10, 10);
    ctx.fillStyle = '#292326'; ctx.fillText('Masuk', padL + 14, 12);
    ctx.fillStyle = '#C58B91'; ctx.fillRect(padL + 60, 4, 10, 10);
    ctx.fillStyle = '#292326'; ctx.fillText('Keluar', padL + 74, 12);
  }

  function renderRecentTransactions() {
    const wrap = Utils.$('#dash-recent');
    if (!wrap) return;
    const all = []
      .concat(Storage.getStockIn().map(function (t) {
        return { date: t.date, type: 'IN', id: t.id, product: t.productName, qty: t.quantity, value: t.totalValue };
      }))
      .concat(Storage.getStockOut().map(function (t) {
        return { date: t.date, type: 'OUT', id: t.id, product: t.productName, qty: t.quantity, value: t.totalValue };
      }))
      .sort(function (a, b) { return new Date(b.date) - new Date(a.date); })
      .slice(0, 8);
    if (!all.length) {
      wrap.innerHTML = '<p class="muted">Belum ada transaksi.</p>';
      return;
    }
    wrap.innerHTML = '<table class="data-table"><thead><tr>' +
      '<th>Tanggal</th><th>Tipe</th><th>ID</th><th>Produk</th><th>Jumlah</th><th>Nilai</th>' +
      '</tr></thead><tbody>' +
      all.map(function (t) {
        const typeBadge = t.type === 'IN'
          ? '<span class="tag tag-in">Masuk</span>'
          : '<span class="tag tag-out">Keluar</span>';
        return '<tr>' +
          '<td>' + Utils.formatDateID(t.date) + '</td>' +
          '<td>' + typeBadge + '</td>' +
          '<td class="mono">' + Utils.escapeHtml(t.id) + '</td>' +
          '<td>' + Utils.escapeHtml(t.product) + '</td>' +
          '<td>' + Utils.formatNumber(t.qty) + '</td>' +
          '<td>' + (t.value ? Utils.formatIDR(t.value) : '-') + '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table>';
  }

  function renderLowStockNotif() {
    const wrap = Utils.$('#dash-lowstock');
    if (!wrap) return;
    const low = Inventory.lowStockProducts();
    const out = Inventory.outOfStockProducts();
    const items = out.concat(low);
    if (!items.length) {
      wrap.innerHTML = '<p class="muted">Semua produk dalam stok aman.</p>';
      return;
    }
    wrap.innerHTML = '<ul class="notif-list">' + items.slice(0, 6).map(function (p) {
      const st = Utils.stockStatus(p.currentStock, p.minStock);
      return '<li class="notif-' + (st === 'Out of Stock' ? 'out' : 'low') + '">' +
        '<div><strong>' + Utils.escapeHtml(p.name) + '</strong>' +
        '<span class="muted">' + Utils.escapeHtml(p.id) + ' &middot; ' + Utils.escapeHtml(p.category) + '</span></div>' +
        '<div class="notif-stock">' + Utils.formatNumber(p.currentStock) + ' / min ' + Utils.formatNumber(p.minStock) + '</div>' +
      '</li>';
    }).join('') + '</ul>';
  }

  /* ======================================================================
     PRODUCT MANAGEMENT (CRUD)
     ==================================================================== */
  const ProductsAdmin = {
    state: { search: '', category: 'All', sort: 'name' },

    render: function () {
      const sec = Utils.$('#section-products');
      sec.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="prod-search" class="input" placeholder="Cari produk / SKU...">' +
            '<select id="prod-category" class="input">' +
              '<option value="All">Semua Kategori</option>' +
              Utils.CATEGORIES.map(function (c) {
                return '<option value="' + c + '">' + c + '</option>';
              }).join('') +
            '</select>' +
            '<select id="prod-sort" class="input">' +
              '<option value="name">Urutkan: Nama</option>' +
              '<option value="stock-asc">Stok Terkecil</option>' +
              '<option value="stock-desc">Stok Terbesar</option>' +
              '<option value="price-desc">Harga Tertinggi</option>' +
            '</select>' +
          '</div>' +
          '<div class="toolbar-right">' +
            '<button class="btn btn-primary" id="prod-add">+ Tambah Produk</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table" id="prod-table">' +
            '<thead><tr>' +
              '<th>SKU</th><th>Produk</th><th>Kategori</th><th>Brand</th>' +
              '<th class="num">Harga Beli</th><th class="num">Harga Jual</th>' +
              '<th class="num">Stok</th><th class="num">Min</th><th>Status</th><th class="actions">Aksi</th>' +
            '</tr></thead>' +
            '<tbody id="prod-tbody"></tbody>' +
          '</table>' +
        '</div>';

      this.bind();
      this.refresh();
    },

    bind: function () {
      const self = this;
      Utils.$('#prod-search').addEventListener('input', Utils.debounce(function (e) {
        self.state.search = e.target.value.toLowerCase();
        self.refresh();
      }, 200));
      Utils.$('#prod-category').addEventListener('change', function (e) {
        self.state.category = e.target.value; self.refresh();
      });
      Utils.$('#prod-sort').addEventListener('change', function (e) {
        self.state.sort = e.target.value; self.refresh();
      });
      Utils.$('#prod-add').addEventListener('click', function () {
        self.openForm();
      });
    },

    getFiltered: function () {
      let list = Storage.getProducts().slice();
      if (this.state.category !== 'All') {
        list = list.filter(function (p) { return p.category === this.state.category; }.bind(this));
      }
      if (this.state.search) {
        list = list.filter(function (p) {
          return (p.name + ' ' + p.id + ' ' + p.brand).toLowerCase().indexOf(this.state.search) !== -1;
        }.bind(this));
      }
      switch (this.state.sort) {
        case 'stock-asc': list.sort(function (a, b) { return a.currentStock - b.currentStock; }); break;
        case 'stock-desc': list.sort(function (a, b) { return b.currentStock - a.currentStock; }); break;
        case 'price-desc': list.sort(function (a, b) { return b.sellingPrice - a.sellingPrice; }); break;
        default: list.sort(function (a, b) { return a.name.localeCompare(b.name); });
      }
      return list;
    },

    refresh: function () {
      const tbody = Utils.$('#prod-tbody');
      const list = this.getFiltered();
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="10" class="empty-row">Tidak ada produk.</td></tr>';
        return;
      }
      tbody.innerHTML = list.map(function (p) {
        const st = Utils.stockStatus(p.currentStock, p.minStock);
        return '<tr>' +
          '<td class="mono">' + Utils.escapeHtml(p.id) + '</td>' +
          '<td class="prod-name-cell"><img src="' + Utils.escapeHtml(p.image) + '" alt="" class="row-thumb">' +
            '<span>' + Utils.escapeHtml(p.name) + '</span></td>' +
          '<td>' + Utils.escapeHtml(p.category) + '</td>' +
          '<td>' + Utils.escapeHtml(p.brand) + '</td>' +
          '<td class="num">' + Utils.formatIDR(p.purchasePrice) + '</td>' +
          '<td class="num">' + Utils.formatIDR(p.sellingPrice) + '</td>' +
          '<td class="num">' + Utils.formatNumber(p.currentStock) + '</td>' +
          '<td class="num">' + Utils.formatNumber(p.minStock) + '</td>' +
          '<td><span class="tag ' + Utils.statusClass(st) + '">' + Utils.statusLabel(st) + '</span></td>' +
          '<td class="actions">' +
            '<button class="btn-icon" data-action="edit" data-id="' + p.id + '" title="Edit">&#9998;</button>' +
            '<button class="btn-icon btn-icon-danger" data-action="delete" data-id="' + p.id + '" title="Hapus">&#128465;</button>' +
          '</td>' +
        '</tr>';
      }).join('');

      Utils.$$('#prod-tbody [data-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-id');
          if (btn.getAttribute('data-action') === 'edit') ProductsAdmin.openForm(id);
          else ProductsAdmin.confirmDelete(id);
        });
      });
    },

    openForm: function (id) {
      const p = id ? Inventory.getProductById(id) : null;
      const suppliers = Storage.getSuppliers();
      const body =
        '<form id="prod-form" class="admin-form">' +
          this.field('SKU / ID Produk', 'id', p ? p.id : '', 'text', !p, 'Contoh: MUP-1005 (boleh dikosongkan untuk otomatis)') +
          '<div class="form-field"><label for="f-name">Nama Produk *</label>' +
            '<input type="text" id="f-name" name="name" value="' + (p ? Utils.escapeHtml(p.name) : '') + '" required>' +
            '<span class="field-error"></span></div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="f-brand">Brand *</label>' +
              '<input type="text" id="f-brand" name="brand" value="' + (p ? Utils.escapeHtml(p.brand) : '') + '" required>' +
              '<span class="field-error"></span></div>' +
            '<div class="form-field"><label for="f-category">Kategori *</label>' +
              '<select id="f-category" name="category" required>' +
                Utils.CATEGORIES.map(function (c) {
                  return '<option value="' + c + '"' + (p && p.category === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select></div>' +
          '</div>' +
          '<div class="form-field"><label for="f-image">URL Gambar</label>' +
            '<input type="text" id="f-image" name="image" value="' + (p ? Utils.escapeHtml(p.image) : '') + '" placeholder="assets/images/...">' +
            '<small>Kosongkan untuk gambar default.</small></div>' +
          '<div class="form-field"><label for="f-description">Deskripsi</label>' +
            '<textarea id="f-description" name="description" rows="3">' + (p ? Utils.escapeHtml(p.description) : '') + '</textarea></div>' +
          '<div class="form-field"><label for="f-usage">Cara Pakai</label>' +
            '<textarea id="f-usage" name="usage" rows="2">' + (p ? Utils.escapeHtml(p.usage) : '') + '</textarea></div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="f-purchase">Harga Beli (Rp) *</label>' +
              '<input type="number" id="f-purchase" name="purchasePrice" min="0" step="1000" value="' + (p ? p.purchasePrice : '') + '" required>' +
              '<span class="field-error"></span></div>' +
            '<div class="form-field"><label for="f-selling">Harga Jual (Rp) *</label>' +
              '<input type="number" id="f-selling" name="sellingPrice" min="100000" step="1000" value="' + (p ? p.sellingPrice : '') + '" required>' +
              '<small>Minimum Rp100.000.</small><span class="field-error"></span></div>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="f-min">Stok Minimum *</label>' +
              '<input type="number" id="f-min" name="minStock" min="0" value="' + (p ? p.minStock : 5) + '" required>' +
              '<span class="field-error"></span></div>' +
            '<div class="form-field"><label for="f-unit">Satuan</label>' +
              '<input type="text" id="f-unit" name="unit" value="' + (p ? Utils.escapeHtml(p.unit) : 'pcs') + '"></div>' +
          '</div>' +
          (p ? '' :
            '<div class="form-row">' +
              '<div class="form-field"><label for="f-opening">Stok Awal</label>' +
                '<input type="number" id="f-opening" name="currentStock" min="0" value="0">' +
                '<small>Akan dicatat sebagai transaksi barang masuk.</small></div>' +
              '<div class="form-field"><label for="f-supplier">Supplier Pembuka</label>' +
                '<select id="f-supplier" name="openingSupplier">' +
                  '<option value="">- Pilih -</option>' +
                  suppliers.map(function (s) { return '<option value="' + Utils.escapeHtml(s.name) + '">' + Utils.escapeHtml(s.name) + '</option>'; }).join('') +
                '</select></div>' +
            '</div>'
          ) +
          '<div class="form-field"><label for="f-popularity">Popularitas (0-100)</label>' +
            '<input type="number" id="f-popularity" name="popularity" min="0" max="100" value="' + (p ? p.popularity : 50) + '"></div>' +
        '</form>';

      openModal(p ? 'Edit Produk' : 'Tambah Produk', body, function () {
        return ProductsAdmin.submitForm(p);
      }, p ? 'Simpan' : 'Tambah');

      // auto-fill SKU suggestion
      const idField = Utils.$('#f-id');
      const catField = Utils.$('#f-category');
      if (idField && !p) {
        const sync = function () {
          if (!idField.dataset.touched) idField.value = Utils.genSKU(catField.value);
        };
        sync();
        catField.addEventListener('change', sync);
        idField.addEventListener('input', function () { idField.dataset.touched = 'true'; });
      }
    },

    field: function (label, name, value, type, readonly, hint) {
      return '<div class="form-field"><label for="f-' + name + '">' + label + (readonly ? '' : ' *') + '</label>' +
        '<input type="' + type + '" id="f-' + name + '" name="' + name + '" value="' + (value || '') + '"' +
        (readonly ? ' readonly' : ' required') + '>' +
        (hint ? '<small>' + hint + '</small>' : '') + '<span class="field-error"></span></div>';
    },

    submitForm: function (existing) {
      const form = Utils.$('#prod-form');
      // Validate required
      let ok = true;
      ['name', 'brand', 'purchase', 'selling', 'min'].forEach(function (fid) {
        const f = Utils.$('#f-' + fid);
        const err = f.parentElement.querySelector('.field-error');
        if (!Utils.isRequired(f.value)) { err.textContent = 'Wajib diisi.'; ok = false; }
        else err.textContent = '';
      });
      const sellField = Utils.$('#f-selling');
      const sellErr = sellField.parentElement.querySelector('.field-error');
      if (Utils.parseNumber(sellField.value) < 100000) {
        sellErr.textContent = 'Harga jual minimum Rp100.000.';
        ok = false;
      }
      if (!ok) return false;

      const fd = new FormData(form);
      const data = {
        id: (fd.get('id') || '').trim() || Utils.genSKU(fd.get('category')),
        name: fd.get('name').trim(),
        brand: fd.get('brand').trim(),
        category: fd.get('category'),
        image: fd.get('image').trim() || 'assets/images/serum-glow.svg',
        description: fd.get('description').trim(),
        usage: fd.get('usage').trim(),
        purchasePrice: Utils.parseNumber(fd.get('purchasePrice')),
        sellingPrice: Utils.parseNumber(fd.get('sellingPrice')),
        minStock: Utils.parseNumber(fd.get('minStock')),
        unit: fd.get('unit').trim() || 'pcs',
        popularity: Utils.parseNumber(fd.get('popularity')) || 0
      };

      let res;
      if (existing) {
        res = Inventory.updateProduct(existing.id, data);
      } else {
        data.currentStock = Utils.parseNumber(fd.get('currentStock') || 0);
        data.openingSupplier = fd.get('openingSupplier') || '';
        res = Inventory.createProduct(data);
      }
      if (!res.ok) {
        Utils.toast(res.error, 'error');
        return false;
      }
      Utils.toast(existing ? 'Produk diperbarui.' : 'Produk ditambahkan.', 'success');
      this.refresh();
      // refresh dashboard numbers in background
      return true;
    },

    confirmDelete: function (id) {
      const p = Inventory.getProductById(id);
      if (!p) return;
      Utils.confirm(
        'Hapus produk "' + p.name + '"? Riwayat transaksi tetap disimpan, tetapi produk tidak lagi muncul di katalog.',
        { okText: 'Hapus', danger: true, title: 'Konfirmasi Hapus Produk' }
      ).then(function (yes) {
        if (!yes) return;
        const res = Inventory.deleteProduct(id);
        if (res.ok) {
          Utils.toast('Produk dihapus.', 'success');
          ProductsAdmin.refresh();
        } else Utils.toast(res.error, 'error');
      });
    }
  };

  /* ======================================================================
     STOCK-IN (BARANG MASUK)
     ==================================================================== */
  const StockInAdmin = {
    render: function () {
      const sec = Utils.$('#section-stock-in');
      sec.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="sin-search" class="input" placeholder="Cari transaksi / produk...">' +
            '<input type="date" id="sin-from" class="input">' +
            '<input type="date" id="sin-to" class="input">' +
          '</div>' +
          '<div class="toolbar-right">' +
            '<button class="btn btn-primary" id="sin-add">+ Catat Barang Masuk</button>' +
          '</div>' +
        '</div>' +
        '<div class="info-banner">Setiap transaksi masuk otomatis menambah stok produk dan tercatat di riwayat inventaris.</div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>ID Transaksi</th><th>Tanggal</th><th>Produk</th><th>Supplier</th>' +
              '<th class="num">Jumlah</th><th class="num">Harga Beli/Unit</th><th class="num">Total Nilai</th><th>Catatan</th>' +
            '</tr></thead>' +
            '<tbody id="sin-tbody"></tbody>' +
          '</table>' +
        '</div>';

      const self = this;
      Utils.$('#sin-add').addEventListener('click', function () { self.openForm(); });
      Utils.$('#sin-search').addEventListener('input', Utils.debounce(function () { self.refresh(); }, 200));
      Utils.$('#sin-from').addEventListener('change', function () { self.refresh(); });
      Utils.$('#sin-to').addEventListener('change', function () { self.refresh(); });
      this.refresh();
    },

    refresh: function () {
      const tbody = Utils.$('#sin-tbody');
      let list = Storage.getStockIn().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      const q = (Utils.$('#sin-search').value || '').toLowerCase();
      const from = Utils.$('#sin-from').value;
      const to = Utils.$('#sin-to').value;
      if (q) list = list.filter(function (t) {
        return (t.id + ' ' + t.productName + ' ' + t.supplier).toLowerCase().indexOf(q) !== -1;
      });
      if (from) list = list.filter(function (t) { return new Date(t.date) >= new Date(from); });
      if (to) list = list.filter(function (t) { return new Date(t.date) <= new Date(to + 'T23:59:59'); });

      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-row">Belum ada transaksi barang masuk.</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (t) {
          return '<tr>' +
            '<td class="mono">' + Utils.escapeHtml(t.id) + '</td>' +
            '<td>' + Utils.formatDateID(t.date) + '</td>' +
            '<td>' + Utils.escapeHtml(t.productName) + '<br><span class="muted mono">' + Utils.escapeHtml(t.productId) + '</span></td>' +
            '<td>' + Utils.escapeHtml(t.supplier) + '</td>' +
            '<td class="num">' + Utils.formatNumber(t.quantity) + '</td>' +
            '<td class="num">' + Utils.formatIDR(t.purchasePrice) + '</td>' +
            '<td class="num strong">' + Utils.formatIDR(t.totalValue) + '</td>' +
            '<td class="notes-cell">' + Utils.escapeHtml(t.notes || '-') + '</td>' +
          '</tr>';
        }).join('');
      }
    },

    openForm: function () {
      const products = Storage.getProducts();
      const suppliers = Storage.getSuppliers();
      if (!products.length) {
        Utils.toast('Tambahkan produk terlebih dahulu.', 'error');
        return;
      }
      const body =
        '<form id="sin-form" class="admin-form">' +
          '<div class="form-field"><label for="si-product">Produk *</label>' +
            '<select id="si-product" name="productId" required>' +
              '<option value="">- Pilih Produk -</option>' +
              products.map(function (p) {
                return '<option value="' + p.id + '">' + Utils.escapeHtml(p.id) + ' — ' + Utils.escapeHtml(p.name) +
                  ' (stok: ' + p.currentStock + ' ' + p.unit + ')</option>';
              }).join('') +
            '</select><span class="field-error"></span></div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="si-date">Tanggal *</label>' +
              '<input type="date" id="si-date" name="date" value="' + Utils.todayISO() + '" required></div>' +
            '<div class="form-field"><label for="si-qty">Jumlah Diterima *</label>' +
              '<input type="number" id="si-qty" name="quantity" min="1" value="1" required>' +
              '<span class="field-error"></span></div>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="si-supplier">Supplier</label>' +
              '<select id="si-supplier" name="supplier">' +
                '<option value="">- Pilih -</option>' +
                suppliers.map(function (s) {
                  return '<option value="' + Utils.escapeHtml(s.name) + '">' + Utils.escapeHtml(s.name) + '</option>';
                }).join('') +
              '</select></div>' +
            '<div class="form-field"><label for="si-price">Harga Beli/Unit (Rp) *</label>' +
              '<input type="number" id="si-price" name="purchasePrice" min="0" step="1000" required>' +
              '<span class="field-error"></span></div>' +
          '</div>' +
          '<div class="form-field"><label for="si-total">Total Nilai Pembelian</label>' +
            '<input type="text" id="si-total" readonly class="calc-field"></div>' +
          '<div class="form-field"><label for="si-notes">Catatan</label>' +
            '<textarea id="si-notes" name="notes" rows="2"></textarea></div>' +
        '</form>';

      openModal('Catat Barang Masuk', body, function () {
        return StockInAdmin.submit();
      }, 'Simpan Transaksi');

      // Auto-fill price from product + auto-calc total
      const prodSel = Utils.$('#si-product');
      const qtyF = Utils.$('#si-qty');
      const priceF = Utils.$('#si-price');
      const totalF = Utils.$('#si-total');
      function recalc() {
        const p = Inventory.getProductById(prodSel.value);
        if (p && !priceF.value) priceF.value = p.purchasePrice;
        const total = (Utils.parseNumber(qtyF.value) * Utils.parseNumber(priceF.value));
        totalF.value = Utils.formatIDR(total);
      }
      prodSel.addEventListener('change', recalc);
      qtyF.addEventListener('input', recalc);
      priceF.addEventListener('input', recalc);
      recalc();
    },

    submit: function () {
      const fd = new FormData(Utils.$('#sin-form'));
      const qty = Utils.parseNumber(fd.get('quantity'));
      const price = Utils.parseNumber(fd.get('purchasePrice'));
      let ok = true;
      const pErr = Utils.$('#si-product').parentElement.querySelector('.field-error');
      const qErr = Utils.$('#si-qty').parentElement.querySelector('.field-error');
      const prErr = Utils.$('#si-price').parentElement.querySelector('.field-error');
      if (!fd.get('productId')) { pErr.textContent = 'Pilih produk.'; ok = false; } else pErr.textContent = '';
      if (!Utils.isPositiveNumber(qty)) { qErr.textContent = 'Jumlah harus > 0.'; ok = false; } else qErr.textContent = '';
      if (price < 0) { prErr.textContent = 'Harga tidak valid.'; ok = false; } else prErr.textContent = '';
      if (!ok) return false;

      const res = Inventory.recordStockIn({
        productId: fd.get('productId'),
        quantity: qty,
        supplier: fd.get('supplier') || '-',
        purchasePrice: price,
        notes: fd.get('notes').trim(),
        date: fd.get('date') || new Date()
      });
      if (!res.ok) { Utils.toast(res.error, 'error'); return false; }
      Utils.toast('Barang masuk dicatat. Stok produk bertambah.', 'success');
      this.refresh();
      return true;
    }
  };

  /* ======================================================================
     STOCK-OUT (BARANG KELUAR)
     ==================================================================== */
  const StockOutAdmin = {
    render: function () {
      const sec = Utils.$('#section-stock-out');
      sec.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="sout-search" class="input" placeholder="Cari transaksi / produk...">' +
            '<select id="sout-cat" class="input">' +
              '<option value="">Semua Kategori</option>' +
              Utils.STOCK_OUT_CATEGORIES.map(function (c) {
                return '<option value="' + c + '">' + c + '</option>';
              }).join('') +
            '</select>' +
            '<input type="date" id="sout-from" class="input">' +
            '<input type="date" id="sout-to" class="input">' +
          '</div>' +
          '<div class="toolbar-right">' +
            '<button class="btn btn-primary" id="sout-add">+ Catat Barang Keluar</button>' +
          '</div>' +
        '</div>' +
        '<div class="info-banner info-warn">Stok tidak dapat menjadi negatif. Setiap transaksi keluar otomatis mengurangi stok dan tercatat di riwayat.</div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>ID Transaksi</th><th>Tanggal</th><th>Produk</th><th>Kategori</th>' +
              '<th class="num">Jumlah</th><th class="num">Harga Jual/Unit</th><th class="num">Total Nilai</th><th>Catatan</th>' +
            '</tr></thead>' +
            '<tbody id="sout-tbody"></tbody>' +
          '</table>' +
        '</div>';

      const self = this;
      Utils.$('#sout-add').addEventListener('click', function () { self.openForm(); });
      Utils.$('#sout-search').addEventListener('input', Utils.debounce(function () { self.refresh(); }, 200));
      Utils.$('#sout-cat').addEventListener('change', function () { self.refresh(); });
      Utils.$('#sout-from').addEventListener('change', function () { self.refresh(); });
      Utils.$('#sout-to').addEventListener('change', function () { self.refresh(); });
      this.refresh();
    },

    refresh: function () {
      const tbody = Utils.$('#sout-tbody');
      let list = Storage.getStockOut().slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      const q = (Utils.$('#sout-search').value || '').toLowerCase();
      const cat = Utils.$('#sout-cat').value;
      const from = Utils.$('#sout-from').value;
      const to = Utils.$('#sout-to').value;
      if (q) list = list.filter(function (t) {
        return (t.id + ' ' + t.productName).toLowerCase().indexOf(q) !== -1;
      });
      if (cat) list = list.filter(function (t) { return t.outCategory === cat; });
      if (from) list = list.filter(function (t) { return new Date(t.date) >= new Date(from); });
      if (to) list = list.filter(function (t) { return new Date(t.date) <= new Date(to + 'T23:59:59'); });

      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-row">Belum ada transaksi barang keluar.</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (t) {
          return '<tr>' +
            '<td class="mono">' + Utils.escapeHtml(t.id) + '</td>' +
            '<td>' + Utils.formatDateID(t.date) + '</td>' +
            '<td>' + Utils.escapeHtml(t.productName) + '<br><span class="muted mono">' + Utils.escapeHtml(t.productId) + '</span></td>' +
            '<td><span class="tag tag-cat">' + Utils.escapeHtml(t.outCategory) + '</span></td>' +
            '<td class="num">' + Utils.formatNumber(t.quantity) + '</td>' +
            '<td class="num">' + (t.sellingPrice ? Utils.formatIDR(t.sellingPrice) : '-') + '</td>' +
            '<td class="num strong">' + (t.totalValue ? Utils.formatIDR(t.totalValue) : '-') + '</td>' +
            '<td class="notes-cell">' + Utils.escapeHtml(t.notes || '-') + '</td>' +
          '</tr>';
        }).join('');
      }
    },

    openForm: function () {
      const products = Storage.getProducts();
      if (!products.length) {
        Utils.toast('Tambahkan produk terlebih dahulu.', 'error');
        return;
      }
      const body =
        '<form id="sout-form" class="admin-form">' +
          '<div class="form-field"><label for="so-product">Produk *</label>' +
            '<select id="so-product" name="productId" required>' +
              '<option value="">- Pilih Produk -</option>' +
              products.map(function (p) {
                return '<option value="' + p.id + '" data-stock="' + p.currentStock + '" data-price="' + p.sellingPrice + '">' +
                  Utils.escapeHtml(p.id) + ' — ' + Utils.escapeHtml(p.name) +
                  ' (stok: ' + p.currentStock + ' ' + p.unit + ')</option>';
              }).join('') +
            '</select><span class="field-error"></span></div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="so-date">Tanggal *</label>' +
              '<input type="date" id="so-date" name="date" value="' + Utils.todayISO() + '" required></div>' +
            '<div class="form-field"><label for="so-cat">Kategori Keluar *</label>' +
              '<select id="so-cat" name="outCategory" required>' +
                Utils.STOCK_OUT_CATEGORIES.map(function (c) {
                  return '<option value="' + c + '">' + c + '</option>';
                }).join('') +
              '</select></div>' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="so-qty">Jumlah Keluar *</label>' +
              '<input type="number" id="so-qty" name="quantity" min="1" value="1" required>' +
              '<span class="field-error"></span><small class="avail-note"></small></div>' +
            '<div class="form-field"><label for="so-price">Harga Jual/Unit (Rp)</label>' +
              '<input type="number" id="so-price" name="sellingPrice" min="0" step="1000">' +
              '<small>Otomatis untuk Customer Sales.</small></div>' +
          '</div>' +
          '<div class="form-field"><label for="so-total">Total Nilai</label>' +
            '<input type="text" id="so-total" readonly class="calc-field"></div>' +
          '<div class="form-field"><label for="so-notes">Catatan</label>' +
            '<textarea id="so-notes" name="notes" rows="2"></textarea></div>' +
        '</form>';

      openModal('Catat Barang Keluar', body, function () {
        return StockOutAdmin.submit();
      }, 'Simpan Transaksi');

      const prodSel = Utils.$('#so-product');
      const catSel = Utils.$('#so-cat');
      const qtyF = Utils.$('#so-qty');
      const priceF = Utils.$('#so-price');
      const totalF = Utils.$('#so-total');
      const avail = Utils.$('.avail-note');

      function recalc() {
        const opt = prodSel.options[prodSel.selectedIndex];
        const stock = opt ? Number(opt.getAttribute('data-stock')) : 0;
        const price = opt ? Number(opt.getAttribute('data-price')) : 0;
        avail.textContent = 'Stok tersedia: ' + stock;
        qtyF.max = stock;
        if (catSel.value === 'Customer Sales') {
          priceF.value = price;
          priceF.readOnly = false;
        } else {
          priceF.value = 0;
          priceF.readOnly = true;
        }
        const total = Utils.parseNumber(qtyF.value) * Utils.parseNumber(priceF.value);
        totalF.value = Utils.formatIDR(total);
      }
      prodSel.addEventListener('change', recalc);
      catSel.addEventListener('change', recalc);
      qtyF.addEventListener('input', recalc);
      priceF.addEventListener('input', recalc);
      recalc();
    },

    submit: function () {
      const fd = new FormData(Utils.$('#sout-form'));
      const qty = Utils.parseNumber(fd.get('quantity'));
      let ok = true;
      const pErr = Utils.$('#so-product').parentElement.querySelector('.field-error');
      const qErr = Utils.$('#so-qty').parentElement.querySelector('.field-error');
      if (!fd.get('productId')) { pErr.textContent = 'Pilih produk.'; ok = false; } else pErr.textContent = '';
      if (!Utils.isPositiveNumber(qty)) { qErr.textContent = 'Jumlah harus > 0.'; ok = false; } else qErr.textContent = '';
      if (!ok) return false;

      const res = Inventory.recordStockOut({
        productId: fd.get('productId'),
        quantity: qty,
        outCategory: fd.get('outCategory'),
        sellingPrice: Utils.parseNumber(fd.get('sellingPrice')),
        notes: fd.get('notes').trim(),
        date: fd.get('date') || new Date()
      });
      if (!res.ok) { Utils.toast(res.error, 'error'); return false; }
      Utils.toast('Barang keluar dicatat. Stok produk berkurang.', 'success');
      this.refresh();
      return true;
    }
  };

  /* ======================================================================
     SUPPLIER MANAGEMENT
     ==================================================================== */
  const SuppliersAdmin = {
    render: function () {
      const sec = Utils.$('#section-suppliers');
      sec.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="sup-search" class="input" placeholder="Cari supplier...">' +
          '</div>' +
          '<div class="toolbar-right">' +
            '<button class="btn btn-primary" id="sup-add">+ Tambah Supplier</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>ID</th><th>Nama Supplier</th><th>Contact Person</th><th>Telepon</th><th>Alamat</th><th>Catatan</th><th class="actions">Aksi</th>' +
            '</tr></thead>' +
            '<tbody id="sup-tbody"></tbody>' +
          '</table>' +
        '</div>';

      const self = this;
      Utils.$('#sup-add').addEventListener('click', function () { self.openForm(); });
      Utils.$('#sup-search').addEventListener('input', Utils.debounce(function () { self.refresh(); }, 200));
      this.refresh();
    },

    refresh: function () {
      const tbody = Utils.$('#sup-tbody');
      let list = Storage.getSuppliers().slice();
      const q = (Utils.$('#sup-search').value || '').toLowerCase();
      if (q) list = list.filter(function (s) {
        return (s.name + ' ' + s.contactPerson + ' ' + s.phone).toLowerCase().indexOf(q) !== -1;
      });
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-row">Belum ada supplier.</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (s) {
          return '<tr>' +
            '<td class="mono">' + Utils.escapeHtml(s.id) + '</td>' +
            '<td class="strong">' + Utils.escapeHtml(s.name) + '</td>' +
            '<td>' + Utils.escapeHtml(s.contactPerson || '-') + '</td>' +
            '<td>' + Utils.escapeHtml(s.phone || '-') + '</td>' +
            '<td class="notes-cell">' + Utils.escapeHtml(s.address || '-') + '</td>' +
            '<td class="notes-cell">' + Utils.escapeHtml(s.notes || '-') + '</td>' +
            '<td class="actions">' +
              '<button class="btn-icon" data-action="edit" data-id="' + s.id + '" title="Edit">&#9998;</button>' +
              '<button class="btn-icon btn-icon-danger" data-action="delete" data-id="' + s.id + '" title="Hapus">&#128465;</button>' +
            '</td>' +
          '</tr>';
        }).join('');
      }
      Utils.$$('#sup-tbody [data-action]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const id = btn.getAttribute('data-id');
          if (btn.getAttribute('data-action') === 'edit') SuppliersAdmin.openForm(id);
          else SuppliersAdmin.confirmDelete(id);
        });
      });
    },

    openForm: function (id) {
      const s = id ? Inventory.getSupplierById(id) : null;
      const body =
        '<form id="sup-form" class="admin-form">' +
          '<div class="form-field"><label for="su-name">Nama Supplier *</label>' +
            '<input type="text" id="su-name" name="name" value="' + (s ? Utils.escapeHtml(s.name) : '') + '" required>' +
            '<span class="field-error"></span></div>' +
          '<div class="form-row">' +
            '<div class="form-field"><label for="su-contact">Contact Person</label>' +
              '<input type="text" id="su-contact" name="contactPerson" value="' + (s ? Utils.escapeHtml(s.contactPerson) : '') + '"></div>' +
            '<div class="form-field"><label for="su-phone">Telepon</label>' +
              '<input type="tel" id="su-phone" name="phone" value="' + (s ? Utils.escapeHtml(s.phone) : '') + '"></div>' +
          '</div>' +
          '<div class="form-field"><label for="su-address">Alamat</label>' +
            '<textarea id="su-address" name="address" rows="2">' + (s ? Utils.escapeHtml(s.address) : '') + '</textarea></div>' +
          '<div class="form-field"><label for="su-notes">Catatan</label>' +
            '<textarea id="su-notes" name="notes" rows="2">' + (s ? Utils.escapeHtml(s.notes) : '') + '</textarea></div>' +
        '</form>';

      openModal(s ? 'Edit Supplier' : 'Tambah Supplier', body, function () {
        return SuppliersAdmin.submit(s);
      }, s ? 'Simpan' : 'Tambah');
    },

    submit: function (existing) {
      const form = Utils.$('#sup-form');
      const name = Utils.$('#su-name').value.trim();
      const err = Utils.$('#su-name').parentElement.querySelector('.field-error');
      if (!name) { err.textContent = 'Nama wajib diisi.'; return false; }
      err.textContent = '';
      const fd = new FormData(form);
      const data = {
        name: name,
        contactPerson: fd.get('contactPerson').trim(),
        phone: fd.get('phone').trim(),
        address: fd.get('address').trim(),
        notes: fd.get('notes').trim()
      };
      let res;
      if (existing) res = Inventory.updateSupplier(existing.id, data);
      else res = Inventory.createSupplier(data);
      if (!res.ok) { Utils.toast(res.error, 'error'); return false; }
      Utils.toast(existing ? 'Supplier diperbarui.' : 'Supplier ditambahkan.', 'success');
      this.refresh();
      return true;
    },

    confirmDelete: function (id) {
      const s = Inventory.getSupplierById(id);
      if (!s) return;
      Utils.confirm('Hapus supplier "' + s.name + '"?', {
        okText: 'Hapus', danger: true, title: 'Konfirmasi Hapus Supplier'
      }).then(function (yes) {
        if (!yes) return;
        Inventory.deleteSupplier(id);
        Utils.toast('Supplier dihapus.', 'success');
        SuppliersAdmin.refresh();
      });
    }
  };

  /* ======================================================================
     INVENTORY HISTORY
     ==================================================================== */
  const HistoryAdmin = {
    render: function () {
      const sec = Utils.$('#section-history');
      sec.innerHTML =
        '<div class="info-banner">Setiap pergerakan stok (masuk / keluar / penyesuaian) otomatis tercatat di sini. Riwayat tidak dapat dihapus untuk menjaga konsistensi.</div>' +
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="his-search" class="input" placeholder="Cari produk / ID transaksi...">' +
            '<select id="his-type" class="input">' +
              '<option value="">Semua Tipe</option>' +
              '<option value="IN">Masuk</option>' +
              '<option value="OUT">Keluar</option>' +
              '<option value="ADJUSTMENT">Penyesuaian</option>' +
            '</select>' +
            '<input type="date" id="his-from" class="input">' +
            '<input type="date" id="his-to" class="input">' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th>Tanggal</th><th>ID Transaksi</th><th>Produk</th><th>Tipe</th>' +
              '<th class="num">Jumlah</th><th class="num">Stok Sebelum</th><th class="num">Stok Sesudah</th><th>Catatan</th>' +
            '</tr></thead>' +
            '<tbody id="his-tbody"></tbody>' +
          '</table>' +
        '</div>';

      ['search', 'type', 'from', 'to'].forEach(function (k) {
        const el = Utils.$('#his-' + k);
        el.addEventListener('input', Utils.debounce(function () { HistoryAdmin.refresh(); }, 150));
        el.addEventListener('change', function () { HistoryAdmin.refresh(); });
      });
      this.refresh();
    },

    refresh: function () {
      const tbody = Utils.$('#his-tbody');
      let list = Storage.getHistory().slice().sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
      });
      const q = (Utils.$('#his-search').value || '').toLowerCase();
      const type = Utils.$('#his-type').value;
      const from = Utils.$('#his-from').value;
      const to = Utils.$('#his-to').value;
      if (q) list = list.filter(function (h) {
        return (h.productName + ' ' + h.transactionId + ' ' + h.productId).toLowerCase().indexOf(q) !== -1;
      });
      if (type) list = list.filter(function (h) { return h.type === type; });
      if (from) list = list.filter(function (h) { return new Date(h.date) >= new Date(from); });
      if (to) list = list.filter(function (h) { return new Date(h.date) <= new Date(to + 'T23:59:59'); });

      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-row">Belum ada riwayat.</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (h) {
          const typeMap = {
            'IN': '<span class="tag tag-in">Masuk</span>',
            'OUT': '<span class="tag tag-out">Keluar</span>',
            'ADJUSTMENT': '<span class="tag tag-adj">Penyesuaian</span>'
          };
          const qtySign = h.type === 'IN' ? '+' : (h.type === 'OUT' ? '-' : (h.quantity >= 0 ? '+' : ''));
          return '<tr>' +
            '<td>' + Utils.formatDateTimeID(h.date) + '</td>' +
            '<td class="mono">' + Utils.escapeHtml(h.transactionId) + '</td>' +
            '<td>' + Utils.escapeHtml(h.productName) + '<br><span class="muted mono">' + Utils.escapeHtml(h.productId) + '</span></td>' +
            '<td>' + (typeMap[h.type] || h.type) + '</td>' +
            '<td class="num strong">' + qtySign + Utils.formatNumber(Math.abs(h.quantity)) + '</td>' +
            '<td class="num">' + Utils.formatNumber(h.previousStock) + '</td>' +
            '<td class="num strong">' + Utils.formatNumber(h.newStock) + '</td>' +
            '<td class="notes-cell">' + Utils.escapeHtml(h.notes || '-') + '</td>' +
          '</tr>';
        }).join('');
      }
    }
  };

  /* ======================================================================
     MODAL HELPER (shared by all forms)
     ==================================================================== */
  function openModal(title, bodyHTML, onSubmit, okText) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const box = document.createElement('div');
    box.className = 'modal-box modal-large';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<div class="modal-head"><h3>' + Utils.escapeHtml(title) + '</h3>' +
        '<button class="modal-x" aria-label="Tutup">&times;</button></div>' +
      '<div class="modal-body">' + bodyHTML + '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-ghost modal-cancel">Batal</button>' +
        '<button class="btn btn-primary modal-ok">' + Utils.escapeHtml(okText || 'Simpan') + '</button>' +
      '</div>';
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.classList.add('show'); }, 10);

    function close() {
      overlay.classList.remove('show');
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 200);
    }
    box.querySelector('.modal-x').addEventListener('click', close);
    box.querySelector('.modal-cancel').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

    box.querySelector('.modal-ok').addEventListener('click', function () {
      const result = onSubmit();
      if (result !== false) close();
    });

    // submit on enter
    const form = box.querySelector('form');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      const result = onSubmit();
      if (result !== false) close();
    });
  }

  /* ---------- expose to ReportsAdmin ---------- */
  window.AdminModal = { open: openModal };

  /* ======================================================================
     INIT
     ==================================================================== */
  function init() {
    // Handle hash navigation for admin (optional #section)
    function go() {
      const h = (location.hash || '').replace(/^#/, '');
      if (isLoggedIn()) showSection(SECTIONS.indexOf(h) !== -1 ? h : 'dashboard');
    }
    if (isLoggedIn()) startApp();
    else showLogin();
    window.addEventListener('hashchange', function () {
      if (isLoggedIn()) go();
    });
    // expose for ReportsAdmin to call section switch if needed
    window.AdminApp = { showSection: showSection };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
