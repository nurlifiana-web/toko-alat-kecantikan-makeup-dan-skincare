/* ==========================================================================
   Alya's Beauty - utils.js
   Shared helper functions: IDR currency formatting, Indonesian date
   formatting, IDs, DOM helpers, status calculations, and small utilities.
   ========================================================================== */
(function (global) {
  'use strict';

  const Utils = {};

  /* ---------- Currency (Indonesian Rupiah) ----------------------------- */
  // Format a number as Indonesian Rupiah, e.g. 150000 -> "Rp150.000"
  Utils.formatIDR = function (value) {
    const n = Number(value) || 0;
    // Use id-ID grouping (thousands separator ".")
    const rounded = Math.round(n);
    const str = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return 'Rp' + str;
  };

  // Parse a user-typed number (strip "Rp", dots, spaces) -> number
  Utils.parseNumber = function (text) {
    if (typeof text === 'number') return text;
    if (text == null) return 0;
    const cleaned = String(text).replace(/[^\d-]/g, '');
    return cleaned === '' || cleaned === '-' ? 0 : Number(cleaned);
  };

  /* ---------- Dates (Indonesian formatting) ---------------------------- */
  const ID_MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const ID_MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  // "15 Desember 2026"
  Utils.formatDateID = function (value) {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '-';
    return d.getDate() + ' ' + ID_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };

  // "15 Des 2026, 14.30"
  Utils.formatDateTimeID = function (value) {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '-';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return d.getDate() + ' ' + ID_MONTHS_SHORT[d.getMonth()] + ' ' +
           d.getFullYear() + ', ' + hh + '.' + mm;
  };

  // ISO yyyy-mm-dd for <input type="date">
  Utils.toDateInput = function (value) {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return '';
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  };

  Utils.todayISO = function () {
    return Utils.toDateInput(new Date());
  };

  /* ---------- IDs ------------------------------------------------------ */
  // Generate a sequential-ish unique id with a prefix and timestamp tail.
  Utils.genId = function (prefix) {
    const ts = Date.now().toString(36).toUpperCase();
    const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return (prefix || 'ID') + '-' + ts + '-' + rnd;
  };

  Utils.genSKU = function (category) {
    const map = {
      'Makeup': 'MUP',
      'Skincare': 'SKC',
      'Facial Care': 'FAC',
      'Beauty Accessories': 'ACC',
      'Other Beauty Products': 'OTH'
    };
    const code = map[category] || 'PRD';
    const rnd = Math.floor(1000 + Math.random() * 9000);
    return code + '-' + rnd;
  };

  /* ---------- Stock status -------------------------------------------- */
  // status: 'In Stock' | 'Low Stock' | 'Out of Stock'
  Utils.stockStatus = function (currentStock, minStock) {
    const cur = Number(currentStock) || 0;
    const min = Number(minStock) || 0;
    if (cur <= 0) return 'Out of Stock';
    if (cur <= min) return 'Low Stock';
    return 'In Stock';
  };

  Utils.statusLabel = function (status) {
    switch (status) {
      case 'In Stock': return 'Tersedia';
      case 'Low Stock': return 'Stok Menipis';
      case 'Out of Stock': return 'Habis';
      default: return status;
    }
  };

  Utils.statusClass = function (status) {
    switch (status) {
      case 'In Stock': return 'status-in';
      case 'Low Stock': return 'status-low';
      case 'Out of Stock': return 'status-out';
      default: return '';
    }
  };

  /* ---------- Categories ----------------------------------------------- */
  Utils.CATEGORIES = [
    'Makeup',
    'Skincare',
    'Facial Care',
    'Beauty Accessories',
    'Other Beauty Products'
  ];

  Utils.STOCK_OUT_CATEGORIES = [
    'Customer Sales',
    'Damaged Products',
    'Expired Products',
    'Internal Use',
    'Other'
  ];

  /* ---------- DOM helpers --------------------------------------------- */
  Utils.$ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  Utils.$$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  Utils.el = function (tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.indexOf('on') === 0 && typeof attrs[k] === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else if (attrs[k] != null) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c == null) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  };

  Utils.clear = function (node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  };

  Utils.escapeHtml = function (str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /* ---------- Toast notifications ------------------------------------- */
  Utils.toast = function (message, type) {
    type = type || 'success';
    let host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'toast-host';
      document.body.appendChild(host);
    }
    const t = document.createElement('div');
    t.className = 'toast toast-' + type;
    t.setAttribute('role', 'status');
    t.textContent = message;
    host.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, 3200);
  };

  /* ---------- Confirmation dialog ------------------------------------- */
  Utils.confirm = function (message, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      const box = document.createElement('div');
      box.className = 'modal-box';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      const title = document.createElement('h3');
      title.textContent = opts.title || 'Konfirmasi';
      const body = document.createElement('p');
      body.textContent = message;
      const actions = document.createElement('div');
      actions.className = 'modal-actions';
      const cancel = document.createElement('button');
      cancel.className = 'btn btn-ghost';
      cancel.textContent = opts.cancelText || 'Batal';
      const ok = document.createElement('button');
      ok.className = 'btn btn-' + (opts.danger ? 'danger' : 'primary');
      ok.textContent = opts.okText || 'Ya, lanjutkan';
      cancel.addEventListener('click', function () {
        document.body.removeChild(overlay);
        resolve(false);
      });
      ok.addEventListener('click', function () {
        document.body.removeChild(overlay);
        resolve(true);
      });
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
          document.body.removeChild(overlay);
          resolve(false);
        }
      });
      actions.appendChild(cancel);
      actions.appendChild(ok);
      box.appendChild(title);
      box.appendChild(body);
      box.appendChild(actions);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      setTimeout(function () { ok.focus(); }, 10);
    });
  };

  /* ---------- Validation ---------------------------------------------- */
  Utils.isRequired = function (v) { return v != null && String(v).trim() !== ''; };
  Utils.isPositiveNumber = function (v) {
    const n = Number(v);
    return !isNaN(n) && n > 0;
  };
  Utils.isNonNegativeNumber = function (v) {
    const n = Number(v);
    return !isNaN(n) && n >= 0;
  };

  /* ---------- CSV export ---------------------------------------------- */
  Utils.exportCSV = function (filename, rows) {
    // rows: array of arrays (first row is header)
    const csv = rows.map(function (row) {
      return row.map(function (cell) {
        const s = cell == null ? '' : String(cell);
        if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
      }).join(',');
    }).join('\n');
    // BOM so Excel reads UTF-8
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  };

  /* ---------- Print --------------------------------------------------- */
  Utils.printArea = function (title, innerHTML) {
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { Utils.toast('Mohon izinkan pop-up untuk mencetak.', 'error'); return; }
    w.document.write(
      '<!doctype html><html><head><meta charset="utf-8">' +
      '<title>' + title + '</title>' +
      '<link rel="preconnect" href="https://fonts.googleapis.com">' +
      '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">' +
      '<style>' +
      'body{font-family:Inter,Arial,sans-serif;color:#292326;padding:32px;}' +
      'h1{font-family:Playfair Display,serif;color:#702D3B;margin:0 0 4px;font-size:26px;}' +
      '.sub{color:#81777A;font-size:13px;margin-bottom:24px;}' +
      'table{width:100%;border-collapse:collapse;font-size:13px;}' +
      'th,td{border:1px solid #E5DCD2;padding:8px 10px;text-align:left;}' +
      'th{background:#F3EDE5;color:#702D3B;text-transform:uppercase;font-size:11px;letter-spacing:.5px;}' +
      'tr:nth-child(even) td{background:#FAF7F2;}' +
      '.summary{margin:18px 0;font-size:14px;color:#51202D;}' +
      '.foot{margin-top:24px;font-size:11px;color:#81777A;border-top:1px solid #E5DCD2;padding-top:10px;}' +
      '@media print{body{padding:0;}.no-print{display:none;}}' +
      '</style></head><body>' +
      '<h1>Alya\'s Beauty</h1>' +
      '<div class="sub">' + title + ' &middot; Dicetak ' + Utils.formatDateTimeID(new Date()) + '</div>' +
      innerHTML +
      '<div class="foot">Alya\'s Beauty — Sistem Manajemen Inventaris (demo). ' +
      'Hanya untuk demonstrasi. Data tersimpan di browser.</div>' +
      '</body></html>'
    );
    w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 400);
  };

  /* ---------- Misc ---------------------------------------------------- */
  Utils.debounce = function (fn, wait) {
    let t;
    return function () {
      const ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait || 200);
    };
  };

  Utils.formatNumber = function (value) {
    const n = Number(value) || 0;
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  global.Utils = Utils;
})(window);
