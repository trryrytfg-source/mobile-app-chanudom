(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  /* SC-02: หน้าหลักผู้ยืม */
  function renderHome(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var user = Store.getState().currentUser;
    var myRequests = Store.getVisibleRequests();

    var pendingCount = myRequests.filter(function (r) { return r.status === 'รอพิจารณา'; }).length;
    var activeCount = myRequests.filter(function (r) {
      return r.status === 'กำลังยืม' || r.status === 'คืนบางส่วน' || r.status === 'เกินกำหนด';
    }).length;

    var watchItems = myRequests.filter(function (r) {
      return r.status === 'เกินกำหนด' || Store.isNearDue(r) || r.status === 'คืนบางส่วน';
    });

    var recommended = Store.getEquipmentList().filter(function (eq) {
      return eq.availableQty > 0;
    }).slice(0, 3);

    var html =
      '<section class="mb-4">' +
      '  <h1 class="section-head__title">สวัสดี, ' + UI.escapeHtml(user.name) + '</h1>' +
      '  <p class="text-sm text-secondary">ข้อมูลประจำวันที่ ' + UI.escapeHtml(Store.formatThaiDate(Store.getTodayIso())) + (Store.isDbMode() ? ' (เชื่อมต่อฐานข้อมูลจริง)' : ' (อ้างอิงตามปฏิทินจำลอง)') + '</p>' +
      '</section>' +
      '<section class="grid-2 mb-4" aria-label="สรุปสถานะคำขอของฉัน">' +
      '  <div class="kpi-card kpi-card--warning">' +
      '    <span class="kpi-card__label">คำขอรอพิจารณา</span>' +
      '    <span class="kpi-card__value">' + String(pendingCount).padStart(2, '0') + '</span>' +
      '  </div>' +
      '  <div class="kpi-card">' +
      '    <span class="kpi-card__label">รายการที่กำลังยืม</span>' +
      '    <span class="kpi-card__value">' + String(activeCount).padStart(2, '0') + '</span>' +
      '  </div>' +
      '</section>';

    html +=
      '<section class="mb-4">' +
      '  <div class="section-head">' +
      '    <h2 class="section-head__title">รายการที่ต้องติดตาม</h2>' +
      '    <a href="#/borrower/my-requests" class="text-sm fw-semibold">ดูทั้งหมด</a>' +
      '  </div>';

    if (watchItems.length === 0) {
      html += '<div class="card text-sm text-secondary">ไม่มีรายการใกล้ครบกำหนดหรือเกินกำหนดคืนในขณะนี้</div>';
    } else {
      html += '<div class="grid">';
      watchItems.forEach(function (item) {
        var isOverdue = item.status === 'เกินกำหนด';
        var nearDue = Store.isNearDue(item);
        var cardCls = 'card ' + (isOverdue ? 'card--danger' : 'card--highlight');
        var badgeHtml = isOverdue
          ? UI.requestStatusBadge('เกินกำหนด', '(เกิน ' + Store.getOverdueDays(item) + ' วัน)')
          : (nearDue ? '<span class="status-badge status-badge--warning">' + UI.ICONS.warn + '<span>ใกล้ครบกำหนดคืน</span></span>' : UI.requestStatusBadge(item.status));

        html +=
          '<article class="' + cardCls + '">' +
          '  <div class="card__header">' +
          '    <div>' +
          '      <div class="text-xs text-muted">' + UI.escapeHtml(item.id) + '</div>' +
          '      <h3 class="card__title">' + UI.escapeHtml(item.equipmentName) + '</h3>' +
          '    </div>' +
          badgeHtml +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">กำหนดคืน: <strong>' + UI.escapeHtml(Store.formatThaiDate(item.dueDate)) + '</strong></p>' +
          '  <button type="button" class="btn btn--outline btn--sm" data-open-detail="' + UI.escapeHtml(item.id) + '">ดูรายละเอียด</button>' +
          '</article>';
      });
      html += '</div>';
    }
    html += '</section>';

    html +=
      '<section>' +
      '  <div class="section-head">' +
      '    <h2 class="section-head__title">อุปกรณ์พร้อมให้ยืม</h2>' +
      '    <a href="#/borrower/equipment" class="text-sm fw-semibold">ค้นหาทั้งหมด</a>' +
      '  </div>' +
      '  <div class="grid-cards">';

    recommended.forEach(function (eq) {
      html +=
        '<article class="card">' +
        '  <div class="equip-card__row">' +
        '    <div class="equip-thumb">' + UI.equipmentIcon(eq.iconType) + '</div>' +
        '    <div class="equip-card__meta">' +
        '      <div class="text-xs text-muted">' + UI.escapeHtml(eq.code) + '</div>' +
        '      <h3 class="card__title">' + UI.escapeHtml(eq.name) + '</h3>' +
        '      <p class="text-sm text-secondary mb-2">พร้อมให้ยืม: <strong>' + eq.availableQty + '</strong> / ' + eq.totalQty + ' ชิ้น</p>' +
        '      <button type="button" class="btn btn--primary btn--sm" data-open-eq="' + UI.escapeHtml(eq.id) + '">ดูรายละเอียด</button>' +
        '    </div>' +
        '  </div>' +
        '</article>';
    });
    html += '</div></section>';

    container.innerHTML = html;

    container.querySelectorAll('[data-open-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        App.Router.navigate('#/borrower/requests/' + btn.getAttribute('data-open-detail'));
      });
    });
    container.querySelectorAll('[data-open-eq]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        App.Router.navigate('#/borrower/equipment/' + btn.getAttribute('data-open-eq'));
      });
    });
  }

  /* SC-03: หน้าค้นหาและรายการอุปกรณ์ */
  function renderEquipmentSearch(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var query = '';
    var categoryId = 'ALL';
    var onlyAvailable = false;

    function draw() {
      var cats = Store.getState().categories.filter(function (c) { return c.active; });
      var all = Store.getEquipmentList();
      var filtered = all.filter(function (eq) {
        var matchQuery = !query || eq.name.toLowerCase().indexOf(query) !== -1 || eq.code.toLowerCase().indexOf(query) !== -1;
        var matchCat = categoryId === 'ALL' || eq.categoryId === categoryId;
        var matchAvail = !onlyAvailable || eq.availableQty > 0;
        return matchQuery && matchCat && matchAvail;
      });

      var html =
        '<div class="card mb-4">' +
        '  <div class="form-stack">' +
        '    <div class="form-field">' +
        '      <label class="form-label" for="search-equip-input">ค้นหาชื่อหรือรหัสอุปกรณ์</label>' +
        '      <input id="search-equip-input" type="search" class="form-control" value="' + UI.escapeHtml(query) + '" placeholder="พิมพ์ชื่อ หรือรหัส เช่น EQ-001" />' +
        '    </div>' +
        '    <div class="grid-2">' +
        '      <div class="form-field">' +
        '        <label class="form-label" for="filter-cat-select">ประเภทอุปกรณ์</label>' +
        '        <select id="filter-cat-select" class="form-select">' +
        '          <option value="ALL">ทุกประเภท</option>' +
        cats.map(function (c) {
          return '<option value="' + UI.escapeHtml(c.id) + '" ' + (categoryId === c.id ? 'selected' : '') + '>' + UI.escapeHtml(c.name) + '</option>';
        }).join('') +
        '        </select>' +
        '      </div>' +
        '      <div class="form-field" style="justify-content:flex-end;">' +
        '        <label class="checkbox-label">' +
        '          <input id="filter-only-avail" type="checkbox" ' + (onlyAvailable ? 'checked' : '') + ' />' +
        '          <span>แสดงเฉพาะพร้อมให้ยืม</span>' +
        '        </label>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '</div>' +
        '<div class="section-head">' +
        '  <h2 class="section-head__title">พบอุปกรณ์ ' + filtered.length + ' รายการ</h2>' +
        '</div>';

      if (filtered.length === 0) {
        html += UI.emptyState({
          title: 'ไม่พบอุปกรณ์ที่ค้นหา',
          description: 'ลองเปลี่ยนคำค้นหา ประเภทอุปกรณ์ หรือล้างตัวกรองเพื่อดูรายการทั้งหมด',
          actionHtml: '<button type="button" id="btn-clear-eq-filter" class="btn btn--outline">ล้างตัวกรอง</button>'
        });
      } else {
        html += '<div class="grid-cards">';
        filtered.forEach(function (eq) {
          html +=
            '<article class="card">' +
            '  <div class="equip-card__row">' +
            '    <div class="equip-thumb">' + UI.equipmentIcon(eq.iconType) + '</div>' +
            '    <div class="equip-card__meta">' +
            '      <div class="card__header">' +
            '        <div>' +
            '          <div class="text-xs text-muted">รหัส: ' + UI.escapeHtml(eq.code) + '</div>' +
            '          <h3 class="card__title">' + UI.escapeHtml(eq.name) + '</h3>' +
            '        </div>' +
            UI.equipmentStatusBadge(eq.derivedStatus) +
            '      </div>' +
            '      <div class="text-xs text-muted mb-2">' + UI.escapeHtml(eq.categoryName) + '</div>' +
            '      <p class="text-sm mb-3">พร้อมให้ยืม: <strong>' + eq.availableQty + '</strong> ชิ้น (ทั้งหมด ' + eq.totalQty + ')</p>' +
            '      <button type="button" class="btn btn--primary btn--sm" data-eq-id="' + UI.escapeHtml(eq.id) + '">ดูรายละเอียด</button>' +
            '    </div>' +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;

      var searchInput = document.getElementById('search-equip-input');
      searchInput.addEventListener('input', function () {
        query = searchInput.value.trim().toLowerCase();
        draw();
        var refocused = document.getElementById('search-equip-input');
        if (refocused) {
          refocused.focus();
          refocused.setSelectionRange(refocused.value.length, refocused.value.length);
        }
      });

      document.getElementById('filter-cat-select').addEventListener('change', function (e) {
        categoryId = e.target.value;
        draw();
      });

      document.getElementById('filter-only-avail').addEventListener('change', function (e) {
        onlyAvailable = e.target.checked;
        draw();
      });

      var clearBtn = document.getElementById('btn-clear-eq-filter');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          query = '';
          categoryId = 'ALL';
          onlyAvailable = false;
          draw();
        });
      }

      container.querySelectorAll('[data-eq-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          App.Router.navigate('#/borrower/equipment/' + btn.getAttribute('data-eq-id'));
        });
      });
    }

    draw();
  }

  /* SC-04: หน้ารายละเอียดอุปกรณ์ */
  function renderEquipmentDetail(container, params) {
    var UI = App.LayoutUI;
    var eq = App.Store.getEquipmentById(params.id);

    if (!eq) {
      container.innerHTML = UI.emptyState({
        title: 'ไม่พบข้อมูลอุปกรณ์',
        description: 'รหัสอุปกรณ์นี้อาจไม่มีอยู่ในระบบจำลอง',
        actionHtml: '<a href="#/borrower/equipment" class="btn btn--primary">กลับไปหน้ารายการอุปกรณ์</a>'
      });
      return;
    }

    var canBorrow = eq.availableQty > 0 && eq.derivedStatus === 'พร้อมให้ยืม';
    var unavailableReason = '';
    if (!canBorrow) {
      unavailableReason = eq.derivedStatus === 'พร้อมให้ยืม'
        ? 'ขณะนี้ไม่มีจำนวนคงเหลือพร้อมให้ยืม (ถูกยืม/กันยอดรอส่งมอบครบแล้ว)'
        : 'อุปกรณ์นี้อยู่ในสถานะ "' + eq.derivedStatus + '" จึงไม่สามารถยื่นคำขอยืมได้ในขณะนี้';
    }

    container.innerHTML =
      '<article class="card">' +
      '  <div class="equip-thumb equip-thumb--lg mb-4">' + UI.equipmentIcon(eq.iconType) + '</div>' +
      '  <div class="card__header">' +
      '    <div>' +
      '      <div class="text-xs text-muted">รหัสอุปกรณ์: ' + UI.escapeHtml(eq.code) + '</div>' +
      '      <h1 class="section-head__title">' + UI.escapeHtml(eq.name) + '</h1>' +
      '    </div>' +
      UI.equipmentStatusBadge(eq.derivedStatus) +
      '  </div>' +
      '  <ul class="kv-list mt-3 mb-4">' +
      '    <li class="kv-item"><span class="kv-item__label">ประเภท</span><span class="kv-item__val">' + UI.escapeHtml(eq.categoryName) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">สถานที่จัดเก็บ</span><span class="kv-item__val">' + UI.escapeHtml(eq.location) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนพร้อมให้ยืม</span><span class="kv-item__val">' + eq.availableQty + ' ชิ้น (จากทั้งหมด ' + eq.totalQty + ')</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">กันยอดรออนุมัติส่งมอบ / กำลังยืม</span><span class="kv-item__val">' + eq.reservedQty + ' / ' + eq.issuedQty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">สภาพอุปกรณ์</span><span class="kv-item__val">' + UI.escapeHtml(eq.condition) + '</span></li>' +
      '  </ul>' +
      '  <div class="mb-4">' +
      '    <h2 class="card__title mb-1">รายละเอียดเพิ่มเติม</h2>' +
      '    <p class="text-sm text-secondary">' + UI.escapeHtml(eq.description) + '</p>' +
      '  </div>' +
      (!canBorrow
        ? '<div class="alert alert--warning mb-4" role="note">' + UI.ICONS.warn + '<div>' + UI.escapeHtml(unavailableReason) + '</div></div>'
        : '') +
      '  <button type="button" id="btn-start-borrow" class="btn btn--primary btn--full" ' + (canBorrow ? '' : 'disabled') + '>ขอยืมอุปกรณ์</button>' +
      '</article>';

    if (canBorrow) {
      document.getElementById('btn-start-borrow').addEventListener('click', function () {
        App.Store.setDraftRequest(null);
        App.Router.navigate('#/borrower/request/new/' + eq.id);
      });
    }
  }

  function addDaysIso(isoDate, days) {
    var parts = String(isoDate).split('-');
    if (parts.length !== 3) return isoDate;
    var dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    dt.setDate(dt.getDate() + days);
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
  }

  /* SC-05: หน้าแบบฟอร์มส่งคำขอยืม */
  function renderRequestForm(container, params) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var eq = Store.getEquipmentById(params.id);

    if (!eq || eq.availableQty < 1) {
      container.innerHTML = UI.emptyState({
        title: 'อุปกรณ์ไม่พร้อมให้ยืม',
        description: 'ไม่สามารถสร้างคำขอยืมได้ เนื่องจากไม่มีจำนวนพร้อมให้ยืมในขณะนี้',
        actionHtml: '<a href="#/borrower/equipment" class="btn btn--primary">เลือกอุปกรณ์อื่น</a>'
      });
      return;
    }

    var draft = Store.getState().draftRequest;
    var useDraft = draft && draft.equipmentId === eq.id;
    var today = Store.getTodayIso();
    var defaultBorrowDate = Store.isDbMode() ? today : '2026-11-14';
    var defaultDueDate = Store.isDbMode() ? addDaysIso(today, 1) : '2026-11-15';

    container.innerHTML =
      '<div class="card mb-4">' +
      '  <div class="text-xs text-muted">อุปกรณ์ที่เลือก (1 ชนิดอุปกรณ์ต่อ 1 คำขอ)</div>' +
      '  <h2 class="card__title">' + UI.escapeHtml(eq.name) + '</h2>' +
      '  <div class="text-sm text-secondary">รหัส: ' + UI.escapeHtml(eq.code) + ' | พร้อมให้ยืมปัจจุบัน: <strong>' + eq.availableQty + ' ชิ้น</strong></div>' +
      '</div>' +
      '<form id="borrow-request-form" class="card form-stack" novalidate>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="req-qty">จำนวนที่ต้องการยืม <span class="form-label__req">*</span></label>' +
      '    <input id="req-qty" name="qty" type="number" min="1" max="' + eq.availableQty + '" class="form-control" value="' + (useDraft ? draft.qty : 1) + '" required />' +
      '    <span class="form-hint">ระบุได้ไม่เกิน ' + eq.availableQty + ' ชิ้น</span>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="req-purpose">วัตถุประสงค์การใช้งาน <span class="form-label__req">*</span></label>' +
      '    <textarea id="req-purpose" name="purpose" class="form-textarea" placeholder="ระบุวิชา กิจกรรม หรือสถานที่ใช้งาน" required>' + (useDraft ? UI.escapeHtml(draft.purpose) : '') + '</textarea>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="req-borrow-date">วันที่ต้องการยืม <span class="form-label__req">*</span></label>' +
      '      <input id="req-borrow-date" name="borrowDate" type="date" min="' + today + '" class="form-control" value="' + (useDraft ? draft.borrowDate : defaultBorrowDate) + '" required />' +
      '    </div>' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="req-due-date">วันที่กำหนดคืน <span class="form-label__req">*</span></label>' +
      '      <input id="req-due-date" name="dueDate" type="date" min="' + today + '" class="form-control" value="' + (useDraft ? draft.dueDate : defaultDueDate) + '" required />' +
      '    </div>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="checkbox-label">' +
      '      <input id="req-confirm-check" name="confirmed" type="checkbox" ' + (useDraft && draft.confirmed ? 'checked' : '') + ' />' +
      '      <span>ตรวจสอบข้อมูลและวันกำหนดคืนแล้ว <span class="form-label__req">*</span></span>' +
      '    </label>' +
      '  </div>' +
      '  <button type="submit" class="btn btn--primary btn--full">ตรวจสอบคำขอ</button>' +
      '</form>';

    var borrowDateInput = document.getElementById('req-borrow-date');
    var dueDateInput = document.getElementById('req-due-date');
    borrowDateInput.addEventListener('change', function () {
      if (borrowDateInput.value) {
        dueDateInput.min = borrowDateInput.value;
        if (dueDateInput.value && dueDateInput.value < borrowDateInput.value) {
          dueDateInput.value = borrowDateInput.value;
        }
      }
    });

    var form = document.getElementById('borrow-request-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var V = App.Validator;
      var result = V.validateForm(form, [
        {
          field: 'qty',
          checks: [
            V.required('กรุณาระบุจำนวนที่ต้องการยืม'),
            V.positiveInt('จำนวนต้องเป็นตัวเลขเต็มตั้งแต่ 1 ขึ้นไป'),
            V.maxNumber(eq.availableQty, 'จำนวนที่ขอเกินยอดพร้อมให้ยืมปัจจุบัน (' + eq.availableQty + ' ชิ้น)')
          ]
        },
        {
          field: 'purpose',
          checks: [
            V.required('กรุณาระบุวัตถุประสงค์การใช้งาน'),
            V.minLength(5, 'กรุณาระบุวัตถุประสงค์ให้ชัดเจนอย่างน้อย 5 ตัวอักษร')
          ]
        },
        {
          field: 'borrowDate',
          checks: [
            V.required('กรุณาเลือกวันที่ต้องการยืม'),
            V.dateNotBeforeValue(today, 'วันที่ต้องการยืมต้องไม่ย้อนหลังกว่าวันที่อ้างอิง (' + Store.formatThaiDate(today) + ')')
          ]
        },
        {
          field: 'dueDate',
          checks: [
            V.required('กรุณาเลือกวันที่กำหนดคืน'),
            V.dateNotBeforeField('borrowDate', 'วันกำหนดคืนต้องไม่อยู่ก่อนวันที่ต้องการยืม')
          ]
        },
        {
          field: 'confirmed',
          checks: [V.required('กรุณาทำเครื่องหมายยืนยันว่าตรวจสอบข้อมูลแล้ว')]
        }
      ]);

      if (!result.valid) return;

      Store.setDraftRequest({
        equipmentId: eq.id,
        equipmentCode: eq.code,
        equipmentName: eq.name,
        qty: parseInt(form.querySelector('[name="qty"]').value, 10),
        purpose: form.querySelector('[name="purpose"]').value.trim(),
        borrowDate: form.querySelector('[name="borrowDate"]').value,
        dueDate: form.querySelector('[name="dueDate"]').value,
        confirmed: true
      });
      App.Router.navigate('#/borrower/request/review');
    });
  }

  /* SC-06: หน้าตรวจสอบและยืนยันคำขอ */
  function renderRequestReview(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var state = Store.getState();
    var draft = state.draftRequest;
    var user = state.currentUser;

    if (!draft) {
      container.innerHTML = UI.emptyState({
        title: 'ไม่มีข้อมูลคำขอที่รอตรวจสอบ',
        description: 'กรุณาเลือกอุปกรณ์และกรอกแบบฟอร์มคำขอยืมก่อน',
        actionHtml: '<a href="#/borrower/equipment" class="btn btn--primary">ไปค้นหาอุปกรณ์</a>'
      });
      return;
    }

    var eq = Store.getEquipmentById(draft.equipmentId);
    var availableQty = eq ? eq.availableQty : 0;

    var noticeHtml = Store.isDbMode()
      ? '<div class="alert alert--info mb-4" role="note">' + UI.ICONS.info + '<div><strong>บันทึกข้อมูลจริง (PDO):</strong> การกด "ยืนยันส่งคำขอ" จะส่งข้อมูลแบบ POST ไปตรวจสอบฝั่ง Server และบันทึกลงฐานข้อมูล MySQL/MariaDB ทันที</div></div>'
      : UI.prototypeNotice('การกด "ยืนยันส่งคำขอ (จำลอง)" จะส่งข้อมูลแบบ POST ไปยัง PHP Form Handler เพื่อตรวจสอบฝั่ง Server (ยังไม่บันทึกลงฐานข้อมูลจริง)');

    container.innerHTML =
      noticeHtml +
      '<div class="card mb-4">' +
      '  <h2 class="card__title mb-3">โปรดตรวจสอบข้อมูลคำขอก่อนดำเนินการ</h2>' +
      '  <ul class="kv-list">' +
      '    <li class="kv-item"><span class="kv-item__label">อุปกรณ์</span><span class="kv-item__val">' + UI.escapeHtml(draft.equipmentName) + ' (' + UI.escapeHtml(draft.equipmentCode) + ')</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่ขอยืม</span><span class="kv-item__val">' + draft.qty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วัตถุประสงค์</span><span class="kv-item__val">' + UI.escapeHtml(draft.purpose) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วันที่ต้องการยืม</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(draft.borrowDate)) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วันที่กำหนดคืน</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(draft.dueDate)) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">สถานะหลังส่ง</span><span class="kv-item__val">' + UI.requestStatusBadge('รอพิจารณา') + '</span></li>' +
      '  </ul>' +
      '</div>' +
      '<div class="btn-group">' +
      '  <button type="button" id="btn-edit-draft" class="btn btn--outline" style="flex:1;">แก้ไขข้อมูล</button>' +
      '  <form id="borrow-confirm-form" action="php/borrow-request-handler.php" method="POST" style="flex:1; display:flex;">' +
      '    <input type="hidden" name="borrowerId" value="' + UI.escapeHtml(user ? user.id : '') + '" />' +
      '    <input type="hidden" name="borrowerName" value="' + UI.escapeHtml(user ? user.name : '') + '" />' +
      '    <input type="hidden" name="borrowerDepartment" value="' + UI.escapeHtml(user ? user.department : '') + '" />' +
      '    <input type="hidden" name="equipmentId" value="' + UI.escapeHtml(draft.equipmentId) + '" />' +
      '    <input type="hidden" name="equipmentCode" value="' + UI.escapeHtml(draft.equipmentCode) + '" />' +
      '    <input type="hidden" name="equipmentName" value="' + UI.escapeHtml(draft.equipmentName) + '" />' +
      '    <input type="hidden" name="availableQty" value="' + UI.escapeHtml(availableQty) + '" />' +
      '    <input type="hidden" name="referenceToday" value="' + UI.escapeHtml(Store.getTodayIso()) + '" />' +
      '    <input type="hidden" name="qty" value="' + UI.escapeHtml(draft.qty) + '" />' +
      '    <input type="hidden" name="purpose" value="' + UI.escapeHtml(draft.purpose) + '" />' +
      '    <input type="hidden" name="borrowDate" value="' + UI.escapeHtml(draft.borrowDate) + '" />' +
      '    <input type="hidden" name="dueDate" value="' + UI.escapeHtml(draft.dueDate) + '" />' +
      '    <input type="hidden" name="confirmed" value="' + (draft.confirmed ? '1' : '0') + '" />' +
      '    <button type="submit" id="btn-confirm-sim" class="btn btn--primary" style="width:100%;">' + (Store.isDbMode() ? 'ยืนยันส่งคำขอ' : 'ยืนยันส่งคำขอ (จำลอง)') + '</button>' +
      '  </form>' +
      '</div>';

    document.getElementById('btn-edit-draft').addEventListener('click', function () {
      App.Router.navigate('#/borrower/request/new/' + draft.equipmentId);
    });
  }

  /* SC-07: หน้าผลลัพธ์คำขอจำลอง (ไม่แสดงว่าบันทึกสำเร็จลงฐานข้อมูลจริง) */
  function renderRequestResult(container) {
    var UI = App.LayoutUI;
    var req = App.Store.getState().lastSimulatedResult;

    if (!req) {
      App.Router.navigate('#/borrower/my-requests');
      return;
    }

    container.innerHTML =
      '<div class="card" style="text-align:center;">' +
      '  <div class="alert alert--warning mb-4" style="text-align:left;" role="status">' +
      UI.ICONS.warn +
      '    <div><strong>แจ้งเตือนโหมดต้นแบบ (Prototype Only):</strong> ตัวอย่างนี้จำลองการเปลี่ยนสถานะบนหน้าจอเท่านั้น <strong>ยังไม่ได้บันทึกลงระบบหรือฐานข้อมูลจริง</strong> เมื่อรีเฟรชเบราว์เซอร์ข้อมูลจำลองจะรีเซ็ต</div>' +
      '  </div>' +
      '  <h1 class="section-head__title mb-2">ตัวอย่างผลลัพธ์คำขอ (โหมดจำลอง)</h1>' +
      '  <p class="text-sm text-secondary mb-3">เลขที่คำขอจำลอง: <strong>' + UI.escapeHtml(req.id) + ' (จำลอง)</strong></p>' +
      '  <div class="mb-4">' + UI.requestStatusBadge('รอพิจารณา') + '</div>' +
      '  <p class="text-sm text-secondary mb-4">ขั้นตอนถัดไป: รอเจ้าหน้าที่ดูแลอุปกรณ์พิจารณาอนุมัติ และบันทึกการส่งมอบจริงก่อนจึงจะถือว่ากำลังยืม</p>' +
      '  <div class="btn-group" style="justify-content:center;">' +
      '    <button type="button" id="btn-view-sim-req" class="btn btn--primary">ดูสถานะคำขอ</button>' +
      '    <button type="button" id="btn-back-home" class="btn btn--outline">กลับหน้าหลัก</button>' +
      '  </div>' +
      '</div>';

    document.getElementById('btn-view-sim-req').addEventListener('click', function () {
      App.Router.navigate('#/borrower/requests/' + req.id);
    });
    document.getElementById('btn-back-home').addEventListener('click', function () {
      App.Router.navigate('#/borrower/home');
    });
  }

  /* SC-08: หน้ารายการของฉันและติดตามสถานะ (รวมประวัติ) */
  function renderMyRequests(container, mode) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var filter = mode === 'history' ? 'HISTORY' : 'ALL';

    var chips = [
      { id: 'ALL', label: 'ทั้งหมด' },
      { id: 'รอพิจารณา', label: 'รอพิจารณา' },
      { id: 'อนุมัติ', label: 'อนุมัติแล้ว' },
      { id: 'กำลังยืม', label: 'กำลังยืม' },
      { id: 'คืนบางส่วน', label: 'คืนบางส่วน' },
      { id: 'เกินกำหนด', label: 'เกินกำหนด' },
      { id: 'HISTORY', label: 'ประวัติที่สิ้นสุดแล้ว' }
    ];

    function draw() {
      var list = Store.getVisibleRequests();
      var filtered = list.filter(function (r) {
        if (filter === 'ALL') return true;
        if (filter === 'HISTORY') return r.status === 'คืนแล้ว' || r.status === 'ไม่อนุมัติ' || r.status === 'ยกเลิก';
        return r.status === filter;
      });

      var html =
        '<div class="chip-row">' +
        chips.map(function (c) {
          return '<button type="button" class="chip ' + (filter === c.id ? 'is-active' : '') + '" data-filter="' + c.id + '">' + UI.escapeHtml(c.label) + '</button>';
        }).join('') +
        '</div>';

      if (filtered.length === 0) {
        html += UI.emptyState({
          icon: UI.ICONS.list,
          title: 'ไม่พบรายการคำขอในหมวดนี้',
          description: 'ยังไม่มีรายการยืมในสถานะที่เลือก หรือสามารถเริ่มค้นหาอุปกรณ์เพื่อยื่นคำขอใหม่ได้',
          actionHtml: '<a href="#/borrower/equipment" class="btn btn--primary">ค้นหาอุปกรณ์</a>'
        });
      } else {
        html += '<div class="grid">';
        filtered.forEach(function (r) {
          var eq = Store.getEquipmentById(r.equipmentId);
          var cardCls = r.status === 'เกินกำหนด' ? 'card card--danger' : (Store.isNearDue(r) ? 'card card--highlight' : 'card');
          var qtyDisplay = r.issuedQty > 0 ? r.issuedQty : r.requestedQty;

          html +=
            '<article class="' + cardCls + '">' +
            '  <div class="card__header">' +
            '    <div>' +
            '      <div class="text-xs text-muted">' + UI.escapeHtml(r.id) + (r.isSimulated ? ' (จำลอง)' : '') + '</div>' +
            '      <h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + ' × ' + qtyDisplay + '</h3>' +
            '    </div>' +
            UI.requestStatusBadge(r.status) +
            '  </div>' +
            '  <div class="text-sm text-secondary mb-2">' +
            '    วันที่ยืม: ' + UI.escapeHtml(Store.formatThaiDate(r.borrowDate)) + ' | กำหนดคืน: <strong>' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</strong>' +
            '  </div>' +
            (eq ? '<div class="text-xs text-muted mb-3">สถานะอุปกรณ์ล่าสุด: ' + UI.escapeHtml(eq.derivedStatus) + ' (แยกจากสถานะคำขอ)</div>' : '') +
            '  <div class="btn-group">' +
            '    <button type="button" class="btn btn--outline btn--sm" data-req-detail="' + UI.escapeHtml(r.id) + '">ดูรายละเอียด</button>' +
            (r.status === 'รอพิจารณา'
              ? '<button type="button" class="btn btn--danger btn--sm" data-cancel-req="' + UI.escapeHtml(r.id) + '">ยกเลิกคำขอ (จำลอง)</button>'
              : '') +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;

      container.querySelectorAll('[data-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          filter = btn.getAttribute('data-filter');
          draw();
        });
      });

      container.querySelectorAll('[data-req-detail]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          App.Router.navigate('#/borrower/requests/' + btn.getAttribute('data-req-detail'));
        });
      });

      container.querySelectorAll('[data-cancel-req]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var reqId = btn.getAttribute('data-cancel-req');
          App.Modal.confirm({
            title: 'ยืนยันการยกเลิกคำขอ (จำลอง)',
            bodyHtml: '<p>ต้องการยกเลิกคำขอ <strong>' + UI.escapeHtml(reqId) + '</strong> ในโหมดจำลองหรือไม่? (สามารถยกเลิกได้เฉพาะคำขอที่ยังรอพิจารณา)</p>',
            confirmLabel: 'ยืนยันยกเลิก (จำลอง)',
            confirmVariant: 'btn--danger',
            onConfirm: function () {
              var res = Store.simulateCancelRequest(reqId);
              if (!res.ok) {
                App.Modal.toast(res.error, 'danger');
                return;
              }
              App.Modal.toast('จำลองการยกเลิกคำขอ ' + reqId + ' บนหน้าจอแล้ว (ยังไม่บันทึกฐานข้อมูล)');
              draw();
            }
          });
        });
      });
    }

    draw();
  }

  /* SC-09: หน้ารายละเอียดรายการยืม */
  function renderRequestDetail(container, params) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var req = Store.getRequestById(params.id);

    if (!req) {
      container.innerHTML = UI.emptyState({
        title: 'ไม่พบรายละเอียดคำขอ',
        description: 'ไม่พบเลขที่คำขอนี้ หรือคุณไม่มีสิทธิ์เข้าถึงคำขอของผู้อื่น',
        actionHtml: '<a href="#/borrower/my-requests" class="btn btn--primary">กลับไปหน้ารายการของฉัน</a>'
      });
      return;
    }

    var eq = Store.getEquipmentById(req.equipmentId);
    var remaining = Math.max(0, req.issuedQty - req.returnedQty);

    var step1 = 'is-done';
    var step2 = req.status === 'ไม่อนุมัติ' ? 'is-rejected' : (req.status === 'รอพิจารณา' || req.status === 'ยกเลิก' ? '' : 'is-done');
    var step3 = (req.status === 'กำลังยืม' || req.status === 'คืนบางส่วน' || req.status === 'เกินกำหนด' || req.status === 'คืนแล้ว') ? 'is-done' : '';
    var step4 = req.status === 'คืนแล้ว' ? 'is-done' : (req.status === 'คืนบางส่วน' || req.status === 'เกินกำหนด' ? 'is-current' : '');

    var html =
      '<div class="card mb-4">' +
      '  <div class="card__header">' +
      '    <div>' +
      '      <div class="text-xs text-muted">เลขที่คำขอ</div>' +
      '      <h1 class="section-head__title">' + UI.escapeHtml(req.id) + (req.isSimulated ? ' (จำลอง)' : '') + '</h1>' +
      '    </div>' +
      UI.requestStatusBadge(req.status) +
      '  </div>' +
      '  <ul class="kv-list mt-3">' +
      '    <li class="kv-item"><span class="kv-item__label">อุปกรณ์</span><span class="kv-item__val">' + UI.escapeHtml(req.equipmentName) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">สถานะอุปกรณ์ปัจจุบัน (แยกส่วน)</span><span class="kv-item__val">' + (eq ? UI.equipmentStatusBadge(eq.derivedStatus) : '-') + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่ขอ / อนุมัติ</span><span class="kv-item__val">' + req.requestedQty + ' / ' + (req.approvedQty || '-') + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่จ่ายจริง</span><span class="kv-item__val">' + (req.issuedQty || '-') + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วันที่จ่ายจริง</span><span class="kv-item__val">' + UI.escapeHtml(req.issueDateTime || 'ยังไม่ได้รับอุปกรณ์') + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">สภาพก่อนยืม</span><span class="kv-item__val">' + UI.escapeHtml(req.conditionBefore || '-') + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วันกำหนดคืน</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(req.dueDate)) + '</span></li>' +
      (req.issuedQty > 0 ? '<li class="kv-item"><span class="kv-item__label">คืนแล้ว / คงเหลือต้องคืน</span><span class="kv-item__val">' + req.returnedQty + ' / ' + remaining + ' ชิ้น</span></li>' : '') +
      '  </ul>';

    if (req.status === 'ไม่อนุมัติ' && req.rejectReason) {
      html += '<div class="alert alert--danger mt-3">' + UI.ICONS.x + '<div><strong>เหตุผลที่ไม่อนุมัติ:</strong> ' + UI.escapeHtml(req.rejectReason) + '</div></div>';
    }
    html += '</div>';

    html +=
      '<div class="card mb-4">' +
      '  <h2 class="card__title mb-3">ลำดับขั้นตอนการยืม–คืน</h2>' +
      '  <ul class="timeline">' +
      '    <li class="timeline__item ' + step1 + '"><span class="timeline__dot">✓</span><div><div class="fw-semibold text-sm">ส่งคำขอยืม</div><div class="text-xs text-muted">วันที่ ' + UI.escapeHtml(Store.formatThaiDate(req.requestDate)) + '</div></div></li>' +
      '    <li class="timeline__item ' + step2 + '"><span class="timeline__dot">' + (req.status === 'ไม่อนุมัติ' ? '✕' : '✓') + '</span><div><div class="fw-semibold text-sm">' + (req.status === 'ไม่อนุมัติ' ? 'ไม่อนุมัติ' : 'อนุมัติคำขอ') + '</div><div class="text-xs text-muted">' + (req.status === 'รอพิจารณา' ? 'รอเจ้าหน้าที่พิจารณา' : 'พิจารณาแล้ว') + '</div></div></li>' +
      '    <li class="timeline__item ' + step3 + '"><span class="timeline__dot">✓</span><div><div class="fw-semibold text-sm">รับอุปกรณ์จริง (บันทึกจ่าย)</div><div class="text-xs text-muted">' + UI.escapeHtml(req.issueDateTime || 'รอเจ้าหน้าที่บันทึกส่งมอบ') + '</div></div></li>' +
      '    <li class="timeline__item ' + step4 + '"><span class="timeline__dot">' + (req.status === 'คืนแล้ว' ? '✓' : '○') + '</span><div><div class="fw-semibold text-sm">' + (req.status === 'คืนบางส่วน' ? 'คืนบางส่วนแล้ว (รอคืนส่วนที่เหลือ)' : 'คืนอุปกรณ์ครบถ้วน') + '</div><div class="text-xs text-muted">เจ้าหน้าที่ตรวจรับคืนตามสภาพจริง</div></div></li>' +
      '  </ul>' +
      '</div>';

    html +=
      '<div class="btn-group">' +
      '  <a href="#/notifications" class="btn btn--outline" style="flex:1;">ดูการแจ้งเตือนที่เกี่ยวข้อง</a>' +
      (req.status === 'รอพิจารณา'
        ? '<button type="button" id="btn-detail-cancel" class="btn btn--danger" style="flex:1;">ยกเลิกคำขอ (จำลอง)</button>'
        : '') +
      '</div>';

    container.innerHTML = html;

    var cancelBtn = document.getElementById('btn-detail-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        App.Modal.confirm({
          title: 'ยืนยันการยกเลิกคำขอ (จำลอง)',
          bodyHtml: '<p>ต้องการยกเลิกคำขอ <strong>' + UI.escapeHtml(req.id) + '</strong> ในโหมดจำลองหรือไม่?</p>',
          confirmLabel: 'ยืนยันยกเลิก (จำลอง)',
          confirmVariant: 'btn--danger',
          onConfirm: function () {
            Store.simulateCancelRequest(req.id);
            App.Modal.toast('จำลองการยกเลิกคำขอแล้ว (ยังไม่บันทึกฐานข้อมูล)');
            App.Router.refresh();
          }
        });
      });
    }
  }

  App.BorrowerViews = {
    renderHome: renderHome,
    renderEquipmentSearch: renderEquipmentSearch,
    renderEquipmentDetail: renderEquipmentDetail,
    renderRequestForm: renderRequestForm,
    renderRequestReview: renderRequestReview,
    renderRequestResult: renderRequestResult,
    renderMyRequests: renderMyRequests,
    renderRequestDetail: renderRequestDetail
  };
})(window);
