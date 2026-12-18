(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  /* Admin Home Overview */
  function renderHome(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var eqList = Store.getEquipmentList();
    var reqs = Store.getVisibleRequests();

    var totalUnits = eqList.reduce(function (sum, e) { return sum + e.totalQty; }, 0);
    var availUnits = eqList.reduce(function (sum, e) { return sum + e.availableQty; }, 0);
    var maintUnits = eqList.reduce(function (sum, e) { return sum + (e.maintenanceQty || 0) + (e.damagedQty || 0); }, 0);
    var overdueCount = reqs.filter(function (r) { return r.status === 'เกินกำหนด'; }).length;

    container.innerHTML =
      '<section class="mb-4">' +
      '  <h1 class="section-head__title">ภาพรวมระบบ (ผู้ดูแลระบบ)</h1>' +
      '  <p class="text-sm text-secondary">จัดการข้อมูลอุปกรณ์ สิทธิ์ผู้ใช้งาน รายงานสรุป และตรวจสอบประวัติการดำเนินการ</p>' +
      '</section>' +
      '<section class="grid-2 grid-4-md mb-4">' +
      '  <div class="kpi-card"><span class="kpi-card__label">อุปกรณ์ทั้งหมด (ชิ้น)</span><span class="kpi-card__value">' + totalUnits + '</span></div>' +
      '  <div class="kpi-card kpi-card--success"><span class="kpi-card__label">พร้อมให้ยืม (ชิ้น)</span><span class="kpi-card__value">' + availUnits + '</span></div>' +
      '  <div class="kpi-card kpi-card--warning"><span class="kpi-card__label">ซ่อม/ชำรุด (ชิ้น)</span><span class="kpi-card__value">' + maintUnits + '</span></div>' +
      '  <div class="kpi-card kpi-card--danger"><span class="kpi-card__label">คำขอเกินกำหนด</span><span class="kpi-card__value">' + overdueCount + '</span></div>' +
      '</section>' +
      '<div class="grid-cards">' +
      '  <div class="card"><h2 class="card__title mb-2">จัดการอุปกรณ์และประเภท</h2><p class="text-sm text-secondary mb-3">เพิ่ม แก้ไข หรือปิดใช้งานอุปกรณ์โดยไม่ลบประวัติเดิม</p><a href="#/admin/equipment" class="btn btn--primary btn--sm">ไปที่จัดการอุปกรณ์</a></div>' +
      '  <div class="card"><h2 class="card__title mb-2">รายงานและสรุปข้อมูล</h2><p class="text-sm text-secondary mb-3">กรองช่วงวันที่และดูสถิติการยืมตามประเภทอุปกรณ์</p><a href="#/admin/reports" class="btn btn--primary btn--sm">เปิดรายงานระบบ</a></div>' +
      '  <div class="card"><h2 class="card__title mb-2">ผู้ใช้งานและ Audit Log</h2><p class="text-sm text-secondary mb-3">กำหนดบทบาทสิทธิ์และตรวจสอบบันทึกการดำเนินการ</p><a href="#/admin/system" class="btn btn--primary btn--sm">จัดการระบบ</a></div>' +
      '</div>';
  }

  /* SC-15: หน้าจัดการอุปกรณ์ (และประเภทอุปกรณ์) */
  function renderEquipmentManager(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var activeTab = 'equipment';
    var query = '';
    var editingId = null;
    var showForm = false;

    function draw() {
      var cats = Store.getState().categories;
      var eqList = Store.getEquipmentList().filter(function (eq) {
        if (!query) return true;
        var q = query.toLowerCase();
        return eq.name.toLowerCase().indexOf(q) !== -1 || eq.code.toLowerCase().indexOf(q) !== -1;
      });

      var html =
        UI.prototypeNotice('การเพิ่ม แก้ไข หรือปิดใช้งานอุปกรณ์ทำงานในโหมดจำลอง (Prototype) เท่านั้น ไม่ได้บันทึกลงฐานข้อมูลจริง') +
        '<div class="tab-row">' +
        '  <button type="button" class="tab-btn ' + (activeTab === 'equipment' ? 'is-active' : '') + '" data-tab="equipment">รายการอุปกรณ์</button>' +
        '  <button type="button" class="tab-btn ' + (activeTab === 'categories' ? 'is-active' : '') + '" data-tab="categories">ประเภทอุปกรณ์</button>' +
        '</div>';

      if (activeTab === 'categories') {
        html += '<div class="grid">';
        cats.forEach(function (c) {
          var count = Store.getEquipmentList().filter(function (e) { return e.categoryId === c.id; }).length;
          html +=
            '<article class="card">' +
            '  <div class="card__header">' +
            '    <div><div class="text-xs text-muted">' + UI.escapeHtml(c.id) + '</div><h3 class="card__title">' + UI.escapeHtml(c.name) + '</h3></div>' +
            '    <span class="status-badge status-badge--success">ใช้งาน (' + count + ' รายการ)</span>' +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
        container.innerHTML = html;
        bindTabs();
        return;
      }

      html +=
        '<div class="card mb-4">' +
        '  <div class="form-stack">' +
        '    <div class="form-field">' +
        '      <label class="form-label" for="admin-eq-search">ค้นหาชื่อหรือรหัสอุปกรณ์</label>' +
        '      <input id="admin-eq-search" type="search" class="form-control" value="' + UI.escapeHtml(query) + '" placeholder="พิมพ์รหัสหรือชื่ออุปกรณ์" />' +
        '    </div>' +
        '    <button type="button" id="btn-toggle-add-eq" class="btn btn--primary">' + (showForm ? 'ซ่อนแบบฟอร์ม' : '+ เพิ่มอุปกรณ์ (จำลอง)') + '</button>' +
        '  </div>' +
        '</div>';

      if (showForm) {
        var editing = editingId ? Store.getEquipmentById(editingId) : null;
        html +=
          '<form id="admin-eq-form" class="card form-stack mb-4" novalidate>' +
          '  <h2 class="card__title">' + (editing ? 'แก้ไขข้อมูลอุปกรณ์: ' + UI.escapeHtml(editing.code) : 'เพิ่มอุปกรณ์ใหม่ (จำลอง)') + '</h2>' +
          '  <div class="grid-2">' +
          '    <div class="form-field">' +
          '      <label class="form-label" for="eq-code">รหัสอุปกรณ์ <span class="form-label__req">*</span></label>' +
          '      <input id="eq-code" name="code" type="text" class="form-control" value="' + UI.escapeHtml(editing ? editing.code : '') + '" placeholder="เช่น EQ-008" required />' +
          '    </div>' +
          '    <div class="form-field">' +
          '      <label class="form-label" for="eq-qty">จำนวนทั้งหมด <span class="form-label__req">*</span></label>' +
          '      <input id="eq-qty" name="totalQty" type="number" min="1" class="form-control" value="' + (editing ? editing.totalQty : 1) + '" required />' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-field">' +
          '    <label class="form-label" for="eq-name">ชื่ออุปกรณ์ <span class="form-label__req">*</span></label>' +
          '    <input id="eq-name" name="name" type="text" class="form-control" value="' + UI.escapeHtml(editing ? editing.name : '') + '" required />' +
          '  </div>' +
          '  <div class="grid-2">' +
          '    <div class="form-field">' +
          '      <label class="form-label" for="eq-cat">ประเภทอุปกรณ์ <span class="form-label__req">*</span></label>' +
          '      <select id="eq-cat" name="categoryId" class="form-select" required>' +
          cats.map(function (c) {
            return '<option value="' + UI.escapeHtml(c.id) + '" ' + (editing && editing.categoryId === c.id ? 'selected' : '') + '>' + UI.escapeHtml(c.name) + '</option>';
          }).join('') +
          '      </select>' +
          '    </div>' +
          '    <div class="form-field">' +
          '      <label class="form-label" for="eq-status">สถานะอุปกรณ์ <span class="form-label__req">*</span></label>' +
          '      <select id="eq-status" name="status" class="form-select" required>' +
          ['พร้อมให้ยืม', 'อยู่ระหว่างซ่อมบำรุง', 'ชำรุด', 'งดให้บริการ'].map(function (st) {
            return '<option value="' + st + '" ' + (editing && editing.status === st ? 'selected' : '') + '>' + st + '</option>';
          }).join('') +
          '      </select>' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-field">' +
          '    <label class="form-label" for="eq-loc">สถานที่จัดเก็บ <span class="form-label__req">*</span></label>' +
          '    <input id="eq-loc" name="location" type="text" class="form-control" value="' + UI.escapeHtml(editing ? editing.location : '') + '" required />' +
          '  </div>' +
          '  <div class="form-field">' +
          '    <label class="form-label" for="eq-cond">สภาพอุปกรณ์ <span class="form-label__req">*</span></label>' +
          '    <input id="eq-cond" name="condition" type="text" class="form-control" value="' + UI.escapeHtml(editing ? editing.condition : 'ปกติ') + '" required />' +
          '  </div>' +
          '  <div class="form-field">' +
          '    <label class="form-label" for="eq-desc">รายละเอียดเพิ่มเติม</label>' +
          '    <textarea id="eq-desc" name="description" class="form-textarea">' + UI.escapeHtml(editing ? editing.description : '') + '</textarea>' +
          '  </div>' +
          '  <div class="btn-group">' +
          '    <button type="button" id="btn-cancel-eq-form" class="btn btn--outline">ยกเลิก</button>' +
          '    <button type="submit" class="btn btn--primary">บันทึกข้อมูล (จำลอง)</button>' +
          '  </div>' +
          '</form>';
      }

      if (eqList.length === 0) {
        html += UI.emptyState({ title: 'ไม่พบอุปกรณ์ที่ค้นหา', actionHtml: '<button type="button" id="btn-clr-admin-eq" class="btn btn--outline">ล้างคำค้นหา</button>' });
      } else {
        html += '<div class="grid">';
        eqList.forEach(function (eq) {
          html +=
            '<article class="card">' +
            '  <div class="card__header">' +
            '    <div><div class="text-xs text-muted">' + UI.escapeHtml(eq.code) + ' | ' + UI.escapeHtml(eq.categoryName) + '</div><h3 class="card__title">' + UI.escapeHtml(eq.name) + '</h3></div>' +
            UI.equipmentStatusBadge(eq.derivedStatus) +
            '  </div>' +
            '  <p class="text-sm text-secondary mb-3">จำนวนทั้งหมด: ' + eq.totalQty + ' | พร้อมให้ยืม: <strong>' + eq.availableQty + '</strong> | ยืมค้าง: ' + eq.issuedQty + ' | จัดเก็บ: ' + UI.escapeHtml(eq.location) + '</p>' +
            '  <div class="btn-group">' +
            '    <button type="button" class="btn btn--outline btn--sm" data-view-eq="' + UI.escapeHtml(eq.id) + '">ดู</button>' +
            '    <button type="button" class="btn btn--outline btn--sm" data-edit-eq="' + UI.escapeHtml(eq.id) + '">แก้ไข</button>' +
            '    <button type="button" class="btn ' + (eq.active ? 'btn--danger' : 'btn--success') + ' btn--sm" data-toggle-eq="' + UI.escapeHtml(eq.id) + '">' + (eq.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน') + '</button>' +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;
      bindTabs();

      var searchInp = document.getElementById('admin-eq-search');
      searchInp.addEventListener('input', function () {
        query = searchInp.value.trim();
        draw();
        var el = document.getElementById('admin-eq-search');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });

      document.getElementById('btn-toggle-add-eq').addEventListener('click', function () {
        editingId = null;
        showForm = !showForm;
        draw();
      });

      var clrBtn = document.getElementById('btn-clr-admin-eq');
      if (clrBtn) clrBtn.addEventListener('click', function () { query = ''; draw(); });

      var form = document.getElementById('admin-eq-form');
      if (form) {
        document.getElementById('btn-cancel-eq-form').addEventListener('click', function () {
          showForm = false;
          editingId = null;
          draw();
        });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var V = App.Validator;
          var check = V.validateForm(form, [
            { field: 'code', checks: [V.required('กรุณาระบุรหัสอุปกรณ์')] },
            { field: 'totalQty', checks: [V.required('กรุณาระบุจำนวน'), V.positiveInt()] },
            { field: 'name', checks: [V.required('กรุณาระบุชื่ออุปกรณ์')] },
            { field: 'location', checks: [V.required('กรุณาระบุสถานที่จัดเก็บ')] },
            { field: 'condition', checks: [V.required('กรุณาระบุสภาพอุปกรณ์')] }
          ]);
          if (!check.valid) return;

          var payload = {
            code: form.querySelector('[name="code"]').value.trim(),
            name: form.querySelector('[name="name"]').value.trim(),
            categoryId: form.querySelector('[name="categoryId"]').value,
            totalQty: parseInt(form.querySelector('[name="totalQty"]').value, 10),
            status: form.querySelector('[name="status"]').value,
            location: form.querySelector('[name="location"]').value.trim(),
            condition: form.querySelector('[name="condition"]').value.trim(),
            description: form.querySelector('[name="description"]').value.trim()
          };
          Store.simulateSaveEquipment(payload, editingId);
          App.Modal.toast('จำลองการบันทึกข้อมูลอุปกรณ์บนหน้าจอแล้ว (ยังไม่บันทึกฐานข้อมูล)');
          showForm = false;
          editingId = null;
          draw();
        });
      }

      container.querySelectorAll('[data-view-eq]').forEach(function (b) {
        b.addEventListener('click', function () {
          var eq = Store.getEquipmentById(b.getAttribute('data-view-eq'));
          if (!eq) return;
          App.Modal.open({
            title: eq.code + ' — ' + eq.name,
            bodyHtml:
              '<ul class="kv-list">' +
              '<li class="kv-item"><span class="kv-item__label">ประเภท</span><span class="kv-item__val">' + UI.escapeHtml(eq.categoryName) + '</span></li>' +
              '<li class="kv-item"><span class="kv-item__label">จำนวนทั้งหมด / พร้อมยืม</span><span class="kv-item__val">' + eq.totalQty + ' / ' + eq.availableQty + '</span></li>' +
              '<li class="kv-item"><span class="kv-item__label">สถานที่จัดเก็บ</span><span class="kv-item__val">' + UI.escapeHtml(eq.location) + '</span></li>' +
              '<li class="kv-item"><span class="kv-item__label">สภาพ</span><span class="kv-item__val">' + UI.escapeHtml(eq.condition) + '</span></li>' +
              '</ul><p class="mt-3">' + UI.escapeHtml(eq.description) + '</p>'
          });
        });
      });

      container.querySelectorAll('[data-edit-eq]').forEach(function (b) {
        b.addEventListener('click', function () {
          editingId = b.getAttribute('data-edit-eq');
          showForm = true;
          draw();
        });
      });

      container.querySelectorAll('[data-toggle-eq]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-toggle-eq');
          var eq = Store.getEquipmentById(id);
          if (!eq) return;
          App.Modal.confirm({
            title: (eq.active ? 'ยืนยันปิดใช้งานอุปกรณ์ (จำลอง)' : 'ยืนยันเปิดใช้งานอุปกรณ์ (จำลอง)'),
            bodyHtml: '<p>ต้องการ' + (eq.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน') + ' <strong>' + UI.escapeHtml(eq.name) + '</strong> หรือไม่?<br/><span class="text-xs text-muted">การปิดใช้งานจะไม่ลบประวัติการยืม–คืนเดิม และระบบจะตรวจรายการยืมค้างก่อนดำเนินการ</span></p>',
            confirmVariant: eq.active ? 'btn--danger' : 'btn--success',
            onConfirm: function () {
              var res = Store.simulateToggleEquipmentActive(id);
              if (!res.ok) {
                App.Modal.toast(res.error, 'danger');
                return;
              }
              App.Modal.toast('จำลองการเปลี่ยนสถานะอุปกรณ์แล้ว (ยังไม่บันทึกฐานข้อมูล)');
              draw();
            }
          });
        });
      });
    }

    function bindTabs() {
      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-tab');
          draw();
        });
      });
    }

    draw();
  }

  /* SC-16: หน้ารายงานและสรุปข้อมูล */
  function renderReports(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var startDate = '2026-11-01';
    var endDate = '2026-11-30';
    var catFilter = 'ALL';

    function draw() {
      var cats = Store.getState().categories;
      var eqList = Store.getEquipmentList().filter(function (e) {
        return catFilter === 'ALL' || e.categoryId === catFilter;
      });
      var reqs = Store.getVisibleRequests().filter(function (r) {
        var inDate = r.requestDate >= startDate && r.requestDate <= endDate;
        if (!inDate) return false;
        if (catFilter === 'ALL') return true;
        var eq = Store.getEquipmentById(r.equipmentId);
        return eq && eq.categoryId === catFilter;
      });

      var readySum = eqList.reduce(function (s, e) { return s + e.availableQty; }, 0);
      var issuedSum = eqList.reduce(function (s, e) { return s + e.issuedQty; }, 0);
      var maintSum = eqList.reduce(function (s, e) { return s + (e.maintenanceQty || 0) + (e.damagedQty || 0); }, 0);
      var overdueSum = reqs.filter(function (r) { return r.status === 'เกินกำหนด'; }).length;

      var catStats = cats.map(function (c) {
        var cnt = reqs.filter(function (r) {
          var eq = Store.getEquipmentById(r.equipmentId);
          return eq && eq.categoryId === c.id;
        }).length;
        return { name: c.name, count: cnt };
      });
      var maxCnt = Math.max(1, Math.max.apply(null, catStats.map(function (s) { return s.count; })));

      var html =
        '<form id="report-filter-form" class="card form-stack mb-4" novalidate>' +
        '  <div class="grid-2">' +
        '    <div class="form-field">' +
        '      <label class="form-label" for="rep-start">วันที่เริ่มต้น</label>' +
        '      <input id="rep-start" name="startDate" type="date" class="form-control" value="' + startDate + '" required />' +
        '    </div>' +
        '    <div class="form-field">' +
        '      <label class="form-label" for="rep-end">วันที่สิ้นสุด</label>' +
        '      <input id="rep-end" name="endDate" type="date" class="form-control" value="' + endDate + '" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-field">' +
        '    <label class="form-label" for="rep-cat">ประเภทอุปกรณ์</label>' +
        '    <select id="rep-cat" name="categoryId" class="form-select">' +
        '      <option value="ALL">ทุกประเภท</option>' +
        cats.map(function (c) {
          return '<option value="' + UI.escapeHtml(c.id) + '" ' + (catFilter === c.id ? 'selected' : '') + '>' + UI.escapeHtml(c.name) + '</option>';
        }).join('') +
        '    </select>' +
        '  </div>' +
        '  <button type="submit" class="btn btn--primary">แสดงรายงาน</button>' +
        '</form>' +
        '<section class="grid-2 grid-4-md mb-4">' +
        '  <div class="kpi-card kpi-card--success"><span class="kpi-card__label">พร้อมให้ยืม (ชิ้น)</span><span class="kpi-card__value">' + readySum + '</span></div>' +
        '  <div class="kpi-card"><span class="kpi-card__label">กำลังถูกยืม (ชิ้น)</span><span class="kpi-card__value">' + issuedSum + '</span></div>' +
        '  <div class="kpi-card kpi-card--warning"><span class="kpi-card__label">ซ่อมบำรุง/ชำรุด</span><span class="kpi-card__value">' + maintSum + '</span></div>' +
        '  <div class="kpi-card kpi-card--danger"><span class="kpi-card__label">เกินกำหนด (รายการ)</span><span class="kpi-card__value">' + overdueSum + '</span></div>' +
        '</section>' +
        '<div class="card mb-4">' +
        '  <h2 class="card__title mb-3">สถิติจำนวนคำขอยืมตามประเภทอุปกรณ์</h2>' +
        '  <div class="bar-chart">' +
        catStats.map(function (cs) {
          var pct = Math.round((cs.count / maxCnt) * 100);
          return '<div class="bar-row"><span class="text-xs text-secondary">' + UI.escapeHtml(cs.name) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;"></div></div><span class="fw-bold" style="text-align:right;">' + cs.count + '</span></div>';
        }).join('') +
        '  </div>' +
        '</div>' +
        '<div class="card">' +
        '  <h2 class="card__title mb-3">ตารางสรุปรายการอุปกรณ์ (' + eqList.length + ' รายการ)</h2>' +
        '  <div class="table-wrap">' +
        '    <table class="data-table">' +
        '      <thead><tr><th>รหัส</th><th>ชื่ออุปกรณ์</th><th>ทั้งหมด</th><th>พร้อมให้ยืม</th><th>ถูกยืม</th><th>ซ่อม/ชำรุด</th><th>สถานะ</th></tr></thead>' +
        '      <tbody>' +
        eqList.map(function (eq) {
          return '<tr><td>' + UI.escapeHtml(eq.code) + '</td><td>' + UI.escapeHtml(eq.name) + '</td><td>' + eq.totalQty + '</td><td>' + eq.availableQty + '</td><td>' + eq.issuedQty + '</td><td>' + ((eq.maintenanceQty || 0) + (eq.damagedQty || 0)) + '</td><td>' + UI.equipmentStatusBadge(eq.derivedStatus) + '</td></tr>';
        }).join('') +
        '      </tbody>' +
        '    </table>' +
        '  </div>' +
        '</div>';

      container.innerHTML = html;

      var form = document.getElementById('report-filter-form');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var V = App.Validator;
        var check = V.validateForm(form, [
          { field: 'startDate', checks: [V.required('กรุณาเลือกวันที่เริ่มต้น')] },
          { field: 'endDate', checks: [V.required('กรุณาเลือกวันที่สิ้นสุด'), V.dateNotBeforeField('startDate', 'วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่มต้น')] }
        ]);
        if (!check.valid) return;
        startDate = form.querySelector('[name="startDate"]').value;
        endDate = form.querySelector('[name="endDate"]').value;
        catFilter = form.querySelector('[name="categoryId"]').value;
        draw();
      });
    }

    draw();
  }

  /* SC-17: หน้าจัดการผู้ใช้และบันทึกการดำเนินการ */
  function renderSystemAdmin(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var activeTab = 'users';
    var userSearch = '';

    function draw() {
      var st = Store.getState();
      var users = st.users.filter(function (u) {
        if (!userSearch) return true;
        var q = userSearch.toLowerCase();
        return u.name.toLowerCase().indexOf(q) !== -1 || u.username.toLowerCase().indexOf(q) !== -1;
      });

      var html =
        UI.prototypeNotice('การแก้ไขสิทธิ์ผู้ใช้งานทำงานในโหมดจำลอง (Prototype) เท่านั้น') +
        '<div class="tab-row">' +
        '  <button type="button" class="tab-btn ' + (activeTab === 'users' ? 'is-active' : '') + '" data-tab="users">ผู้ใช้งาน (' + st.users.length + ')</button>' +
        '  <button type="button" class="tab-btn ' + (activeTab === 'logs' ? 'is-active' : '') + '" data-tab="logs">บันทึกกิจกรรม (' + st.auditLogs.length + ')</button>' +
        '  <button type="button" class="tab-btn ' + (activeTab === 'settings' ? 'is-active' : '') + '" data-tab="settings">ตั้งค่าระบบ</button>' +
        '</div>';

      if (activeTab === 'users') {
        html +=
          '<div class="card mb-4">' +
          '  <div class="form-field">' +
          '    <label class="form-label" for="admin-user-search">ค้นหาผู้ใช้งาน</label>' +
          '    <input id="admin-user-search" type="search" class="form-control" value="' + UI.escapeHtml(userSearch) + '" placeholder="พิมพ์ชื่อ หรือชื่อผู้ใช้" />' +
          '  </div>' +
          '</div>';

        if (users.length === 0) {
          html += UI.emptyState({ title: 'ไม่พบผู้ใช้งานที่ค้นหา' });
        } else {
          html += '<div class="grid">';
          users.forEach(function (u) {
            html +=
              '<article class="card">' +
              '  <div class="card__header">' +
              '    <div><div class="text-xs text-muted">' + UI.escapeHtml(u.username) + ' | ' + UI.escapeHtml(u.department) + '</div><h3 class="card__title">' + UI.escapeHtml(u.name) + '</h3></div>' +
              '<span class="status-badge ' + (u.active ? 'status-badge--success' : 'status-badge--neutral') + '">' + (u.active ? 'ใช้งาน' : 'ระงับ') + '</span>' +
              '  </div>' +
              '  <p class="text-sm text-secondary mb-3">บทบาท: <strong>' + UI.escapeHtml(u.roleLabel) + '</strong></p>' +
              '  <button type="button" class="btn btn--outline btn--sm" data-edit-user="' + UI.escapeHtml(u.id) + '">แก้ไขสิทธิ์ (จำลอง)</button>' +
              '</article>';
          });
          html += '</div>';
        }
      } else if (activeTab === 'logs') {
        html += '<div class="grid">';
        st.auditLogs.forEach(function (log) {
          html +=
            '<article class="card">' +
            '  <div class="card__header">' +
            '    <div><div class="text-xs text-muted">' + UI.escapeHtml(log.id) + ' | เป้าหมาย: ' + UI.escapeHtml(log.target) + '</div><h3 class="card__title">' + UI.escapeHtml(log.action) + '</h3></div>' +
            '    <span class="text-xs text-muted">' + UI.escapeHtml(log.timestamp) + '</span>' +
            '  </div>' +
            '  <p class="text-sm text-secondary mb-1">' + UI.escapeHtml(log.detail) + '</p>' +
            '  <div class="text-xs text-muted">ผู้ดำเนินการ: ' + UI.escapeHtml(log.actorName) + ' (' + UI.escapeHtml(log.actorRole) + ')</div>' +
            '</article>';
        });
        html += '</div>';
      } else {
        var cfg = st.systemSettings;
        html +=
          '<div class="card">' +
          '  <h2 class="card__title mb-3">กฎการทำงานและค่าตั้งต้นของระบบ (อ้างอิง Design v1.0)</h2>' +
          '  <ul class="kv-list">' +
          '    <li class="kv-item"><span class="kv-item__label">หน่วยงาน</span><span class="kv-item__val">' + UI.escapeHtml(cfg.orgName) + '</span></li>' +
          '    <li class="kv-item"><span class="kv-item__label">จำนวนอุปกรณ์ต่อ 1 คำขอ</span><span class="kv-item__val">1 ชนิดอุปกรณ์ต่อ 1 คำขอ</span></li>' +
          '    <li class="kv-item"><span class="kv-item__label">จังหวะกันยอดอุปกรณ์</span><span class="kv-item__val">' + UI.escapeHtml(cfg.reserveStockOn) + '</span></li>' +
          '    <li class="kv-item"><span class="kv-item__label">เงื่อนไขยกเลิกคำขอ</span><span class="kv-item__val">ผู้ยืมยกเลิกได้เมื่อสถานะ "' + UI.escapeHtml(cfg.allowCancelWhen) + '"</span></li>' +
          '    <li class="kv-item"><span class="kv-item__label">แจ้งเตือนใกล้ครบกำหนดล่วงหน้า</span><span class="kv-item__val">' + cfg.nearDueAlertDays + ' วัน</span></li>' +
          '    <li class="kv-item"><span class="kv-item__label">ช่องทางแจ้งเตือน</span><span class="kv-item__val">' + UI.escapeHtml(cfg.notifyChannels.join(', ')) + '</span></li>' +
          '  </ul>' +
          '</div>';
      }

      container.innerHTML = html;

      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-tab');
          draw();
        });
      });

      var searchInp = document.getElementById('admin-user-search');
      if (searchInp) {
        searchInp.addEventListener('input', function () {
          userSearch = searchInp.value.trim();
          draw();
          var el = document.getElementById('admin-user-search');
          if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        });
      }

      container.querySelectorAll('[data-edit-user]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var uid = btn.getAttribute('data-edit-user');
          var target = st.users.find(function (u) { return u.id === uid; });
          if (!target) return;

          App.Modal.open({
            title: 'แก้ไขสิทธิ์ผู้ใช้ (จำลอง): ' + target.name,
            bodyHtml:
              '<div class="form-stack">' +
              '  <div class="form-field">' +
              '    <label class="form-label" for="modal-role-sel">บทบาท</label>' +
              '    <select id="modal-role-sel" class="form-select">' +
              '      <option value="borrower" ' + (target.role === 'borrower' ? 'selected' : '') + '>ผู้ยืม</option>' +
              '      <option value="staff" ' + (target.role === 'staff' ? 'selected' : '') + '>เจ้าหน้าที่ดูแลอุปกรณ์</option>' +
              '      <option value="admin" ' + (target.role === 'admin' ? 'selected' : '') + '>ผู้ดูแลระบบ</option>' +
              '    </select>' +
              '  </div>' +
              '  <label class="checkbox-label">' +
              '    <input id="modal-user-active" type="checkbox" ' + (target.active ? 'checked' : '') + ' />' +
              '    <span>เปิดใช้งานบัญชีนี้</span>' +
              '  </label>' +
              '</div>',
            buttons: [
              { label: 'ยกเลิก', variant: 'btn--outline' },
              {
                label: 'บันทึกสิทธิ์ (จำลอง)',
                variant: 'btn--primary',
                onClick: function () {
                  var newRole = document.getElementById('modal-role-sel').value;
                  var newActive = document.getElementById('modal-user-active').checked;
                  Store.simulateUpdateUserRole(target.id, newRole, newActive);
                  App.Modal.toast('จำลองการแก้ไขสิทธิ์ผู้ใช้แล้ว (ยังไม่บันทึกฐานข้อมูล)');
                  draw();
                }
              }
            ]
          });
        });
      });
    }

    draw();
  }

  App.AdminViews = {
    renderHome: renderHome,
    renderEquipmentManager: renderEquipmentManager,
    renderReports: renderReports,
    renderSystemAdmin: renderSystemAdmin
  };
})(window);
