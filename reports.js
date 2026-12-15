/* ==========================================================================
   Alya's Beauty - reports.js
   Inventory reports module. Provides:
     - Current Stock Report
     - Stock-In Report
     - Stock-Out Report
     - Low Stock Report
     - Out of Stock Report
     - Inventory Value Report
   With date-range filters, category filter, search, summary totals,
   CSV export, and print.
   ========================================================================== */
(function () {
  'use strict';

  const ReportsAdmin = {
    state: { tab: 'current', search: '', category: 'All', from: '', to: '' },

    render: function () {
      const sec = Utils.$('#section-reports');
      sec.innerHTML =
        '<div class="report-tabs" role="tablist">' +
          this.tabBtn('current', 'Stok Saat Ini') +
          this.tabBtn('stock-in', 'Barang Masuk') +
          this.tabBtn('stock-out', 'Barang Keluar') +
          this.tabBtn('low', 'Stok Menipis') +
          this.tabBtn('out', 'Habis Stok') +
          this.tabBtn('value', 'Nilai Inventaris') +
        '</div>' +
        '<div class="toolbar">' +
          '<div class="toolbar-left">' +
            '<input type="search" id="rep-search" class="input" placeholder="Cari produk / ID...">' +
            '<select id="rep-category" class="input">' +
              '<option value="All">Semua Kategori</option>' +
              Utils.CATEGORIES.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('') +
            '</select>' +
            '<input type="date" id="rep-from" class="input">' +
            '<input type="date" id="rep-to" class="input">' +
          '</div>' +
          '<div class="toolbar-right">' +
            '<button class="btn btn-ghost" id="rep-csv">&#8615; Export CSV</button>' +
            '<button class="btn btn-ghost" id="rep-print">&#128424; Cetak</button>' +
          '</div>' +
        '</div>' +
        '<div id="rep-summary" class="report-summary"></div>' +
        '<div class="table-wrap card">' +
          '<table class="data-table" id="rep-table">' +
            '<thead id="rep-thead"></thead>' +
            '<tbody id="rep-tbody"></tbody>' +
          '</table>' +
        '</div>';

      const self = this;
      Utils.$$('.report-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
          self.state.tab = btn.getAttribute('data-tab');
          Utils.$$('.report-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
          self.refresh();
        });
      });
      Utils.$('#rep-search').addEventListener('input', Utils.debounce(function (e) {
        self.state.search = e.target.value.toLowerCase(); self.refresh();
      }, 200));
      Utils.$('#rep-category').addEventListener('change', function (e) {
        self.state.category = e.target.value; self.refresh();
      });
      Utils.$('#rep-from').addEventListener('change', function (e) {
        self.state.from = e.target.value; self.refresh();
      });
      Utils.$('#rep-to').addEventListener('change', function (e) {
        self.state.to = e.target.value; self.refresh();
      });
      Utils.$('#rep-csv').addEventListener('click', function () { self.exportCSV(); });
      Utils.$('#rep-print').addEventListener('click', function () { self.printReport(); });

      // set active tab
      Utils.$$('.report-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-tab') === self.state.tab);
      });
      this.refresh();
    },

    tabBtn: function (key, label) {
      return '<button class="report-tab" data-tab="' + key + '" role="tab">' + label + '</button>';
    },

    inDateRange: function (dateStr) {
      if (!this.state.from && !this.state.to) return true;
      const d = new Date(dateStr);
      if (this.state.from && d < new Date(this.state.from)) return false;
      if (this.state.to && d > new Date(this.state.to + 'T23:59:59')) return false;
      return true;
    },

    getRows: function () {
      const s = this.state;
      const q = s.search;
      let rows = [];
      let headers = [];

      if (s.tab === 'current') {
        headers = ['SKU', 'Produk', 'Kategori', 'Brand', 'Stok', 'Min', 'Satuan', 'Status'];
        rows = Storage.getProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          if (q && (p.name + ' ' + p.id + ' ' + p.brand).toLowerCase().indexOf(q) === -1) return false;
          return true;
        }).map(function (p) {
          const st = Utils.stockStatus(p.currentStock, p.minStock);
          return [p.id, p.name, p.category, p.brand, p.currentStock, p.minStock, p.unit, Utils.statusLabel(st)];
        });
      } else if (s.tab === 'stock-in') {
        headers = ['ID Transaksi', 'Tanggal', 'SKU', 'Produk', 'Supplier', 'Jumlah', 'Harga Beli/Unit', 'Total Nilai'];
        rows = Storage.getStockIn().filter(function (t) {
          if (s.category !== 'All') {
            const p = Inventory.getProductById(t.productId);
            if (!p || p.category !== s.category) return false;
          }
          if (q && (t.id + ' ' + t.productName + ' ' + t.supplier).toLowerCase().indexOf(q) === -1) return false;
          if (!this.inDateRange(t.date)) return false;
          return true;
        }.bind(this)).map(function (t) {
          return [t.id, Utils.formatDateID(t.date), t.productId, t.productName, t.supplier, t.quantity,
                  Utils.formatIDR(t.purchasePrice), Utils.formatIDR(t.totalValue)];
        });
      } else if (s.tab === 'stock-out') {
        headers = ['ID Transaksi', 'Tanggal', 'SKU', 'Produk', 'Kategori', 'Jumlah', 'Harga Jual/Unit', 'Total Nilai'];
        rows = Storage.getStockOut().filter(function (t) {
          if (s.category !== 'All') {
            const p = Inventory.getProductById(t.productId);
            if (!p || p.category !== s.category) return false;
          }
          if (q && (t.id + ' ' + t.productName).toLowerCase().indexOf(q) === -1) return false;
          if (!this.inDateRange(t.date)) return false;
          return true;
        }.bind(this)).map(function (t) {
          return [t.id, Utils.formatDateID(t.date), t.productId, t.productName, t.outCategory, t.quantity,
                  t.sellingPrice ? Utils.formatIDR(t.sellingPrice) : '-',
                  t.totalValue ? Utils.formatIDR(t.totalValue) : '-'];
        });
      } else if (s.tab === 'low') {
        headers = ['SKU', 'Produk', 'Kategori', 'Stok Saat Ini', 'Stok Minimum', 'Selisih', 'Satuan'];
        rows = Inventory.lowStockProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          if (q && (p.name + ' ' + p.id).toLowerCase().indexOf(q) === -1) return false;
          return true;
        }).map(function (p) {
          return [p.id, p.name, p.category, p.currentStock, p.minStock, p.currentStock - p.minStock, p.unit];
        });
      } else if (s.tab === 'out') {
        headers = ['SKU', 'Produk', 'Kategori', 'Stok Saat Ini', 'Stok Minimum', 'Satuan'];
        rows = Inventory.outOfStockProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          if (q && (p.name + ' ' + p.id).toLowerCase().indexOf(q) === -1) return false;
          return true;
        }).map(function (p) {
          return [p.id, p.name, p.category, p.currentStock, p.minStock, p.unit];
        });
      } else if (s.tab === 'value') {
        headers = ['SKU', 'Produk', 'Kategori', 'Stok', 'Harga Beli', 'Nilai Inventaris', 'Harga Jual', 'Nilai Eceran'];
        rows = Storage.getProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          if (q && (p.name + ' ' + p.id).toLowerCase().indexOf(q) === -1) return false;
          return true;
        }).map(function (p) {
          return [p.id, p.name, p.category, p.currentStock, Utils.formatIDR(p.purchasePrice),
                  Utils.formatIDR(p.currentStock * p.purchasePrice),
                  Utils.formatIDR(p.sellingPrice),
                  Utils.formatIDR(p.currentStock * p.sellingPrice)];
        });
      }
      return { headers: headers, rows: rows };
    },

    refresh: function () {
      const { headers, rows } = this.getRows();
      const thead = Utils.$('#rep-thead');
      const tbody = Utils.$('#rep-tbody');
      thead.innerHTML = '<tr>' + headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>';
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="' + headers.length + '" class="empty-row">Tidak ada data untuk laporan ini.</td></tr>';
      } else {
        tbody.innerHTML = rows.map(function (r) {
          return '<tr>' + r.map(function (c, i) {
            const numCls = (i >= 4) ? ' class="num"' : '';
            return '<td' + numCls + '>' + Utils.escapeHtml(String(c)) + '</td>';
          }).join('') + '</tr>';
        }).join('');
      }
      this.renderSummary();
    },

    renderSummary: function () {
      const wrap = Utils.$('#rep-summary');
      const s = this.state;
      const { rows } = this.getRows();
      const tab = s.tab;
      let html = '';

      if (tab === 'current') {
        const products = Storage.getProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          return true;
        });
        const units = products.reduce(function (sum, p) { return sum + Number(p.currentStock); }, 0);
        html = this.summaryBox([
          { label: 'Jumlah Produk', value: Utils.formatNumber(products.length) },
          { label: 'Total Unit', value: Utils.formatNumber(units) }
        ]);
      } else if (tab === 'stock-in') {
        let qty = 0, val = 0;
        Storage.getStockIn().forEach(function (t) {
          if (!this.inDateRange(t.date)) return;
          if (s.category !== 'All') {
            const p = Inventory.getProductById(t.productId);
            if (!p || p.category !== s.category) return;
          }
          qty += Number(t.quantity); val += Number(t.totalValue);
        }.bind(this));
        html = this.summaryBox([
          { label: 'Total Transaksi', value: Utils.formatNumber(rows.length) },
          { label: 'Total Unit Masuk', value: Utils.formatNumber(qty) },
          { label: 'Total Nilai Pembelian', value: Utils.formatIDR(val) }
        ]);
      } else if (tab === 'stock-out') {
        let qty = 0, val = 0;
        Storage.getStockOut().forEach(function (t) {
          if (!this.inDateRange(t.date)) return;
          if (s.category !== 'All') {
            const p = Inventory.getProductById(t.productId);
            if (!p || p.category !== s.category) return;
          }
          qty += Number(t.quantity); val += Number(t.totalValue);
        }.bind(this));
        html = this.summaryBox([
          { label: 'Total Transaksi', value: Utils.formatNumber(rows.length) },
          { label: 'Total Unit Keluar', value: Utils.formatNumber(qty) },
          { label: 'Total Nilai Penjualan', value: Utils.formatIDR(val) }
        ]);
      } else if (tab === 'low') {
        html = this.summaryBox([
          { label: 'Produk Stok Menipis', value: Utils.formatNumber(rows.length) }
        ]);
      } else if (tab === 'out') {
        html = this.summaryBox([
          { label: 'Produk Habis Stok', value: Utils.formatNumber(rows.length) }
        ]);
      } else if (tab === 'value') {
        const products = Storage.getProducts().filter(function (p) {
          if (s.category !== 'All' && p.category !== s.category) return false;
          return true;
        });
        const invVal = products.reduce(function (sum, p) { return sum + p.currentStock * p.purchasePrice; }, 0);
        const retVal = products.reduce(function (sum, p) { return sum + p.currentStock * p.sellingPrice; }, 0);
        const margin = retVal - invVal;
        html = this.summaryBox([
          { label: 'Nilai Inventaris (Harga Beli)', value: Utils.formatIDR(invVal) },
          { label: 'Nilai Eceran (Harga Jual)', value: Utils.formatIDR(retVal) },
          { label: 'Potensi Margin', value: Utils.formatIDR(margin) }
        ]);
      }
      wrap.innerHTML = html;
    },

    summaryBox: function (items) {
      return '<div class="summary-row">' + items.map(function (it) {
        return '<div class="summary-stat"><span class="summary-stat-label">' + it.label + '</span>' +
          '<span class="summary-stat-value">' + it.value + '</span></div>';
      }).join('') + '</div>';
    },

    exportCSV: function () {
      const { headers, rows } = this.getRows();
      if (!rows.length) { Utils.toast('Tidak ada data untuk diekspor.', 'error'); return; }
      const tabNames = {
        'current': 'Stok-Saat-Ini', 'stock-in': 'Barang-Masuk',
        'stock-out': 'Barang-Keluar', 'low': 'Stok-Menipis',
        'out': 'Habis-Stok', 'value': 'Nilai-Inventaris'
      };
      const name = 'Alyas-Beauty_' + (tabNames[this.state.tab] || 'Laporan') + '_' + Utils.todayISO() + '.csv';
      Utils.exportCSV(name, [headers].concat(rows));
      Utils.toast('CSV diunduh: ' + name, 'success');
    },

    printReport: function () {
      const { headers, rows } = this.getRows();
      if (!rows.length) { Utils.toast('Tidak ada data untuk dicetak.', 'error'); return; }
      const tabNames = {
        'current': 'Laporan Stok Saat Ini', 'stock-in': 'Laporan Barang Masuk',
        'stock-out': 'Laporan Barang Keluar', 'low': 'Laporan Stok Menipis',
        'out': 'Laporan Habis Stok', 'value': 'Laporan Nilai Inventaris'
      };
      const title = tabNames[this.state.tab] || 'Laporan';
      const filterInfo = [];
      if (this.state.category !== 'All') filterInfo.push('Kategori: ' + this.state.category);
      if (this.state.from) filterInfo.push('Dari: ' + Utils.formatDateID(this.state.from));
      if (this.state.to) filterInfo.push('Sampai: ' + Utils.formatDateID(this.state.to));

      const summary = Utils.$('#rep-summary').textContent.trim();
      const tableHTML =
        (filterInfo.length ? '<div class="sub">' + filterInfo.join(' &middot; ') + '</div>' : '') +
        (summary ? '<div class="summary">' + summary.replace(/\s+/g, ' ') + '</div>' : '') +
        '<table><thead><tr>' + headers.map(function (h) { return '<th>' + Utils.escapeHtml(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + Utils.escapeHtml(String(c)) + '</td>'; }).join('') + '</tr>';
        }).join('') +
        '</tbody></table>';
      Utils.printArea(title, tableHTML);
    }
  };

  window.ReportsAdmin = ReportsAdmin;
})();
