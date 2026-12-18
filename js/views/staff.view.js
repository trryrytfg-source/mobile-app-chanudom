(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  /* SC-11: หน้าภาพรวมเจ้าหน้าที่ */
  function renderHome(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var all = Store.getVisibleRequests();

    var pending = all.filter(function (r) { return r.status === 'รอพิจารณา'; });
    var approved = all.filter(function (r) { return r.status === 'อนุมัติ'; });
    var active = all.filter(function (r) {
      return r.status === 'กำลังยืม' || r.status === 'คืนบางส่วน' || r.status === 'เกินกำหนด';
    });
    var nearDue = active.filter(function (r) { return Store.isNearDue(r); });
    var overdue = active.filter(function (r) { return r.status === 'เกินกำหนด'; });

    var html =
      '<section class="grid-2 grid-4-md mb-4" aria-label="สรุปงานเจ้าหน้าที่">' +
      '  <div class="kpi-card kpi-card--warning"><span class="kpi-card__label">รอพิจารณา</span><span class="kpi-card__value">' + String(pending.length).padStart(2, '0') + '</span></div>' +
      '  <div class="kpi-card kpi-card--warning"><span class="kpi-card__label">ใกล้ครบกำหนด</span><span class="kpi-card__value">' + String(nearDue.length).padStart(2, '0') + '</span></div>' +
      '  <div class="kpi-card kpi-card--danger"><span class="kpi-card__label">เกินกำหนด</span><span class="kpi-card__value">' + String(overdue.length).padStart(2, '0') + '</span></div>' +
      '  <div class="kpi-card"><span class="kpi-card__label">รอรับคืนทั้งหมด</span><span class="kpi-card__value">' + String(active.length).padStart(2, '0') + '</span></div>' +
      '</section>';

    html +=
      '<section class="mb-4">' +
      '  <div class="section-head">' +
      '    <h2 class="section-head__title">คำขอที่รอพิจารณา</h2>' +
      '    <a href="#/staff/requests" class="text-sm fw-semibold">ดูทั้งหมด</a>' +
      '  </div>';

    if (pending.length === 0) {
      html += '<div class="card text-sm text-secondary">ไม่มีคำขอรอพิจารณาในขณะนี้</div>';
    } else {
      html += '<div class="grid">';
      pending.slice(0, 3).forEach(function (r) {
        html +=
          '<article class="card">' +
          '  <div class="card__header">' +
          '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + ' × ' + r.requestedQty + '</h3></div>' +
          UI.requestStatusBadge(r.status) +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | ยืมวันที่ ' + UI.escapeHtml(Store.formatThaiDate(r.borrowDate)) + '</p>' +
          '  <button type="button" class="btn btn--primary btn--sm" data-review="' + UI.escapeHtml(r.id) + '">ตรวจสอบคำขอ</button>' +
          '</article>';
      });
      html += '</div>';
    }
    html += '</section>';

    html +=
      '<section class="mb-4">' +
      '  <div class="section-head">' +
      '    <h2 class="section-head__title">อนุมัติแล้ว รอส่งมอบ (จ่ายอุปกรณ์)</h2>' +
      '    <a href="#/staff/issue" class="text-sm fw-semibold">ดูทั้งหมด (' + approved.length + ')</a>' +
      '  </div>';

    if (approved.length === 0) {
      html += '<div class="card text-sm text-secondary">ไม่มีรายการรอส่งมอบ</div>';
    } else {
      html += '<div class="grid">';
      approved.slice(0, 2).forEach(function (r) {
        html +=
          '<article class="card">' +
          '  <div class="card__header">' +
          '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + ' × ' + r.approvedQty + '</h3></div>' +
          UI.requestStatusBadge(r.status) +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + '</p>' +
          '  <button type="button" class="btn btn--outline btn--sm" data-issue="' + UI.escapeHtml(r.id) + '">บันทึกการจ่าย</button>' +
          '</article>';
      });
      html += '</div>';
    }
    html += '</section>';

    html +=
      '<section>' +
      '  <div class="section-head">' +
      '    <h2 class="section-head__title">ติดตามใกล้ครบกำหนด / เกินกำหนด</h2>' +
      '    <a href="#/staff/tracking" class="text-sm fw-semibold">ดูทั้งหมด</a>' +
      '  </div>';
    var urgent = overdue.concat(nearDue);
    if (urgent.length === 0) {
      html += '<div class="card text-sm text-secondary">ไม่มีรายการเร่งด่วน</div>';
    } else {
      html += '<div class="grid">';
      urgent.slice(0, 3).forEach(function (r) {
        var isOver = r.status === 'เกินกำหนด';
        html +=
          '<article class="card ' + (isOver ? 'card--danger' : 'card--highlight') + '">' +
          '  <div class="card__header">' +
          '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
          (isOver ? UI.requestStatusBadge('เกินกำหนด', '(เกิน ' + Store.getOverdueDays(r) + ' วัน)') : '<span class="status-badge status-badge--warning">' + UI.ICONS.warn + '<span>ใกล้ครบกำหนด</span></span>') +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | กำหนดคืน ' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</p>' +
          '  <button type="button" class="btn btn--outline btn--sm" data-return="' + UI.escapeHtml(r.id) + '">บันทึกรับคืน</button>' +
          '</article>';
      });
      html += '</div>';
    }
    html += '</section>';

    container.innerHTML = html;

    container.querySelectorAll('[data-review]').forEach(function (b) {
      b.addEventListener('click', function () { App.Router.navigate('#/staff/requests/' + b.getAttribute('data-review')); });
    });
    container.querySelectorAll('[data-issue]').forEach(function (b) {
      b.addEventListener('click', function () { App.Router.navigate('#/staff/issue/' + b.getAttribute('data-issue')); });
    });
    container.querySelectorAll('[data-return]').forEach(function (b) {
      b.addEventListener('click', function () { App.Router.navigate('#/staff/returns/' + b.getAttribute('data-return')); });
    });
  }

  /* SC-12 List: คิวคำขอรอพิจารณา */
  function renderRequestQueue(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var filter = 'รอพิจารณา';

    function draw() {
      var list = Store.getVisibleRequests();
      var filtered = filter === 'ALL' ? list : list.filter(function (r) { return r.status === filter; });

      var html =
        '<div class="chip-row">' +
        ['รอพิจารณา', 'อนุมัติ', 'ไม่อนุมัติ', 'ALL'].map(function (st) {
          var label = st === 'ALL' ? 'ทั้งหมด' : (st === 'อนุมัติ' ? 'อนุมัติแล้ว (รอจ่าย)' : st);
          return '<button type="button" class="chip ' + (filter === st ? 'is-active' : '') + '" data-st="' + st + '">' + label + '</button>';
        }).join('') +
        '</div>';

      if (filtered.length === 0) {
        html += UI.emptyState({ title: 'ไม่มีคำขอในสถานะนี้', description: 'ลองสลับตัวกรองสถานะด้านบนเพื่อดูรายการอื่น' });
      } else {
        html += '<div class="grid">';
        filtered.forEach(function (r) {
          html +=
            '<article class="card">' +
            '  <div class="card__header">' +
            '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + ' × ' + r.requestedQty + '</h3></div>' +
            UI.requestStatusBadge(r.status) +
            '  </div>' +
            '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' (' + UI.escapeHtml(r.borrowerDepartment) + ')<br/>ช่วงวันที่: ' + UI.escapeHtml(Store.formatThaiDate(r.borrowDate)) + ' – ' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</p>' +
            '  <div class="btn-group">' +
            '    <button type="button" class="btn btn--primary btn--sm" data-open-req="' + UI.escapeHtml(r.id) + '">' + (r.status === 'รอพิจารณา' ? 'พิจารณาคำขอ' : 'ดูรายละเอียด') + '</button>' +
            (r.status === 'อนุมัติ' ? '<button type="button" class="btn btn--outline btn--sm" data-open-issue="' + UI.escapeHtml(r.id) + '">ไปหน้าจ่ายอุปกรณ์</button>' : '') +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;

      container.querySelectorAll('[data-st]').forEach(function (b) {
        b.addEventListener('click', function () { filter = b.getAttribute('data-st'); draw(); });
      });
      container.querySelectorAll('[data-open-req]').forEach(function (b) {
        b.addEventListener('click', function () { App.Router.navigate('#/staff/requests/' + b.getAttribute('data-open-req')); });
      });
      container.querySelectorAll('[data-open-issue]').forEach(function (b) {
        b.addEventListener('click', function () { App.Router.navigate('#/staff/issue/' + b.getAttribute('data-open-issue')); });
      });
    }

    draw();
  }

  /* SC-12 Detail: หน้าพิจารณาคำขอ */
  function renderRequestReviewDetail(container, params) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var req = Store.getRequestById(params.id);

    if (!req) {
      container.innerHTML = UI.emptyState({ title: 'ไม่พบคำขอ', actionHtml: '<a href="#/staff/requests" class="btn btn--primary">กลับคิวคำขอ</a>' });
      return;
    }

    var eq = Store.getEquipmentById(req.equipmentId);
    var avail = eq ? eq.availableQty : 0;
    var enoughStock = req.requestedQty <= avail;

    var html =
      UI.prototypeNotice('การอนุมัติ/ปฏิเสธจะจำลองเปลี่ยนสถานะในหน่วยความจำเท่านั้น (การอนุมัติจะกันยอดอุปกรณ์รอส่งมอบ แต่ยังไม่ถือว่าเริ่มยืมจนกว่าจะบันทึกการจ่าย)') +
      '<div class="card mb-4">' +
      '  <div class="card__header">' +
      '    <div><div class="text-xs text-muted">เลขที่คำขอ</div><h1 class="section-head__title">' + UI.escapeHtml(req.id) + '</h1></div>' +
      UI.requestStatusBadge(req.status) +
      '  </div>' +
      '  <ul class="kv-list mt-3">' +
      '    <li class="kv-item"><span class="kv-item__label">ผู้ยืม</span><span class="kv-item__val">' + UI.escapeHtml(req.borrowerName) + ' (' + UI.escapeHtml(req.borrowerDepartment) + ')</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">อุปกรณ์</span><span class="kv-item__val">' + UI.escapeHtml(req.equipmentName) + ' (' + UI.escapeHtml(req.equipmentCode) + ')</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่ขอ</span><span class="kv-item__val">' + req.requestedQty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนพร้อมให้ยืมปัจจุบัน</span><span class="kv-item__val">' + avail + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วันที่ต้องการยืม</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(req.borrowDate)) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">กำหนดคืน</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(req.dueDate)) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">วัตถุประสงค์</span><span class="kv-item__val">' + UI.escapeHtml(req.purpose) + '</span></li>' +
      '  </ul>' +
      '</div>';

    if (req.status === 'รอพิจารณา') {
      if (!enoughStock) {
        html += '<div class="alert alert--danger mb-4">' + UI.ICONS.warn + '<div>จำนวนพร้อมให้ยืมปัจจุบัน (' + avail + ') ไม่เพียงพอต่อจำนวนที่ขอ (' + req.requestedQty + ') ระบบป้องกันไม่ให้อนุมัติเกินจำนวนคงเหลือ</div></div>';
      }

      html +=
        '<div class="card mb-4">' +
        '  <h2 class="card__title mb-3">การพิจารณาคำขอ</h2>' +
        '  <button type="button" id="btn-approve-req" class="btn btn--success btn--full mb-4" ' + (enoughStock ? '' : 'disabled') + '>อนุมัติคำขอ (จำลอง)</button>' +
        '  <form id="reject-form" class="form-stack" novalidate>' +
        '    <div class="form-field">' +
        '      <label class="form-label" for="reject-reason">เหตุผลกรณีไม่อนุมัติ <span class="form-label__req">*</span></label>' +
        '      <textarea id="reject-reason" name="reason" class="form-textarea" placeholder="ระบุเหตุผลที่ไม่อนุมัติเพื่อแจ้งผู้ยืม"></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn--danger btn--full">ไม่อนุมัติ (จำลอง)</button>' +
        '  </form>' +
        '</div>';
    } else if (req.status === 'อนุมัติ') {
      html += '<a href="#/staff/issue/' + UI.escapeHtml(req.id) + '" class="btn btn--primary btn--full">ไปหน้าบันทึกการจ่ายอุปกรณ์</a>';
    } else if (req.status === 'ไม่อนุมัติ' && req.rejectReason) {
      html += '<div class="alert alert--danger">' + UI.ICONS.x + '<div><strong>เหตุผลที่ไม่อนุมัติ:</strong> ' + UI.escapeHtml(req.rejectReason) + '</div></div>';
    }

    container.innerHTML = html;

    var approveBtn = document.getElementById('btn-approve-req');
    if (approveBtn) {
      approveBtn.addEventListener('click', function () {
        App.Modal.confirm({
          title: 'ยืนยันอนุมัติคำขอ (จำลอง)',
          bodyHtml: '<p>อนุมัติคำขอ <strong>' + UI.escapeHtml(req.id) + '</strong> จำนวน ' + req.requestedQty + ' ชิ้น ในโหมดจำลอง?<br/><span class="text-xs text-muted">(หมายเหตุ: สถานะจะเป็น "อนุมัติแล้ว" และยังต้องบันทึกจ่ายเมื่อผู้ยืมมารับจริง)</span></p>',
          confirmLabel: 'ยืนยันอนุมัติ (จำลอง)',
          confirmVariant: 'btn--success',
          onConfirm: function () {
            var res = Store.simulateApproveRequest(req.id);
            if (!res.ok) {
              App.Modal.toast(res.error, 'danger');
              return;
            }
            App.Modal.toast('จำลองการอนุมัติคำขอ ' + req.id + ' บนหน้าจอแล้ว (ยังไม่บันทึกฐานข้อมูล)');
            App.Router.refresh();
          }
        });
      });
    }

    var rejectForm = document.getElementById('reject-form');
    if (rejectForm) {
      rejectForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var V = App.Validator;
        var check = V.validateForm(rejectForm, [
          { field: 'reason', checks: [V.required('กรุณาระบุเหตุผลกรณีไม่อนุมัติ'), V.minLength(4, 'กรุณาระบุเหตุผลให้ชัดเจนอย่างน้อย 4 ตัวอักษร')] }
        ]);
        if (!check.valid) return;

        var reason = rejectForm.querySelector('[name="reason"]').value.trim();
        App.Modal.confirm({
          title: 'ยืนยันปฏิเสธคำขอ (จำลอง)',
          bodyHtml: '<p>ปฏิเสธคำขอ <strong>' + UI.escapeHtml(req.id) + '</strong> ด้วยเหตุผล: "' + UI.escapeHtml(reason) + '"?</p>',
          confirmLabel: 'ยืนยันไม่อนุมัติ (จำลอง)',
          confirmVariant: 'btn--danger',
          onConfirm: function () {
            Store.simulateRejectRequest(req.id, reason);
            App.Modal.toast('จำลองการปฏิเสธคำขอแล้ว (ยังไม่บันทึกฐานข้อมูล)');
            App.Router.refresh();
          }
        });
      });
    }
  }

  /* SC-13: หน้าบันทึกการจ่ายอุปกรณ์ */
  function renderIssueList(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var approved = Store.getVisibleRequests().filter(function (r) { return r.status === 'อนุมัติ'; });

    if (approved.length === 0) {
      container.innerHTML = UI.emptyState({
        icon: UI.ICONS.send,
        title: 'ไม่มีรายการรอส่งมอบอุปกรณ์',
        description: 'คำขอที่ได้รับอนุมัติแล้วและรอผู้ยืมมารับอุปกรณ์จะแสดงที่นี่'
      });
      return;
    }

    var html = '<div class="grid">';
    approved.forEach(function (r) {
      html +=
        '<article class="card">' +
        '  <div class="card__header">' +
        '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
        UI.requestStatusBadge(r.status) +
        '  </div>' +
        '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | อนุมัติ: ' + r.approvedQty + ' ชิ้น | วันยืม: ' + UI.escapeHtml(Store.formatThaiDate(r.borrowDate)) + '</p>' +
        '  <a href="#/staff/issue/' + UI.escapeHtml(r.id) + '" class="btn btn--primary btn--sm">บันทึกการจ่ายอุปกรณ์</a>' +
        '</article>';
    });
    html += '</div>';
    container.innerHTML = html;
  }

  function renderIssueForm(container, params) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var req = Store.getRequestById(params.id);

    if (!req || req.status !== 'อนุมัติ') {
      container.innerHTML = UI.emptyState({
        title: 'ไม่พบคำขอที่พร้อมจ่ายอุปกรณ์',
        description: 'ต้องเป็นคำขอที่มีสถานะ "อนุมัติแล้ว" เท่านั้นจึงจะบันทึกการส่งมอบได้',
        actionHtml: '<a href="#/staff/issue" class="btn btn--primary">ดูรายการรอจ่าย</a>'
      });
      return;
    }

    var defaultNow = Store.getTodayIso() + 'T10:30';

    container.innerHTML =
      UI.prototypeNotice('การยืนยันการจ่ายเป็นการจำลองเปลี่ยนสถานะเป็น "กำลังยืม" ในหน่วยความจำ ยังไม่บันทึกลงฐานข้อมูล') +
      '<div class="card mb-4">' +
      '  <div class="card__header">' +
      '    <div><div class="text-xs text-muted">' + UI.escapeHtml(req.id) + '</div><h2 class="card__title">' + UI.escapeHtml(req.equipmentName) + '</h2></div>' +
      UI.requestStatusBadge(req.status) +
      '  </div>' +
      '  <ul class="kv-list mt-2">' +
      '    <li class="kv-item"><span class="kv-item__label">ผู้ยืม</span><span class="kv-item__val">' + UI.escapeHtml(req.borrowerName) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่อนุมัติ</span><span class="kv-item__val">' + req.approvedQty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">กำหนดคืน</span><span class="kv-item__val">' + UI.escapeHtml(Store.formatThaiDate(req.dueDate)) + '</span></li>' +
      '  </ul>' +
      '</div>' +
      '<form id="issue-form" class="card form-stack" novalidate>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="issue-dt">วันที่และเวลาจ่ายจริง <span class="form-label__req">*</span></label>' +
      '    <input id="issue-dt" name="dateTime" type="datetime-local" class="form-control" value="' + defaultNow + '" required />' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="issue-qty">จำนวนที่จ่ายจริง <span class="form-label__req">*</span></label>' +
      '    <input id="issue-qty" name="qty" type="number" min="1" max="' + req.approvedQty + '" class="form-control" value="' + req.approvedQty + '" required />' +
      '    <span class="form-hint">ต้องไม่เกินจำนวนที่อนุมัติ (' + req.approvedQty + ' ชิ้น)</span>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <span class="form-label">สภาพก่อนยืม <span class="form-label__req">*</span></span>' +
      '    <div class="radio-group">' +
      '      <label class="radio-label"><input type="radio" name="condition" value="ปกติ" checked /><span>ปกติ</span></label>' +
      '      <label class="radio-label"><input type="radio" name="condition" value="มีตำหนิ" /><span>มีตำหนิ</span></label>' +
      '    </div>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="issue-note">หมายเหตุเพิ่มเติม</label>' +
      '    <textarea id="issue-note" name="note" class="form-textarea" placeholder="เช่น รอยขีดข่วนเดิม หรืออุปกรณ์เสริมที่จ่ายร่วม"></textarea>' +
      '  </div>' +
      '  <button type="submit" class="btn btn--primary btn--full">ยืนยันการจ่าย (จำลอง)</button>' +
      '</form>';

    var form = document.getElementById('issue-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var V = App.Validator;
      var cond = V.getRadioValue(form, 'condition');
      var check = V.validateForm(form, [
        { field: 'dateTime', checks: [V.required('กรุณาระบุวันและเวลาที่จ่ายจริง')] },
        { field: 'qty', checks: [V.required('กรุณาระบุจำนวนที่จ่ายจริง'), V.positiveInt(), V.maxNumber(req.approvedQty, 'จำนวนที่จ่ายจริงต้องไม่เกินจำนวนที่อนุมัติ (' + req.approvedQty + ')')] },
        { field: 'note', checks: [function (val) { return cond === 'มีตำหนิ' && !val ? 'กรุณาระบุรายละเอียดตำหนิก่อนยืมในหมายเหตุ' : ''; }] }
      ]);
      if (!check.valid) return;

      var qty = parseInt(form.querySelector('[name="qty"]').value, 10);
      var dt = form.querySelector('[name="dateTime"]').value.replace('T', ' ');
      var note = form.querySelector('[name="note"]').value.trim();

      var res = Store.simulateIssueEquipment(req.id, { qty: qty, dateTime: dt, condition: cond, note: note });
      if (!res.ok) {
        App.Modal.toast(res.error, 'danger');
        return;
      }
      App.Modal.toast('จำลองการบันทึกจ่ายอุปกรณ์แล้ว สถานะคำขอเป็น "กำลังยืม" (ยังไม่บันทึกฐานข้อมูล)');
      App.Router.navigate('#/staff/home');
    });
  }

  /* SC-14: หน้ารับคืนและตรวจสภาพ */
  function renderReturnList(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var list = Store.getVisibleRequests().filter(function (r) {
      return r.status === 'กำลังยืม' || r.status === 'คืนบางส่วน' || r.status === 'เกินกำหนด';
    });

    if (list.length === 0) {
      container.innerHTML = UI.emptyState({
        icon: UI.ICONS.returnBox,
        title: 'ไม่มีรายการรอรับคืน',
        description: 'รายการที่กำลังยืม คืนบางส่วน หรือเกินกำหนดจะแสดงที่นี่'
      });
      return;
    }

    var html = '<div class="grid">';
    list.forEach(function (r) {
      var remaining = r.issuedQty - r.returnedQty;
      var cardCls = r.status === 'เกินกำหนด' ? 'card card--danger' : (r.status === 'คืนบางส่วน' ? 'card card--highlight' : 'card');
      html +=
        '<article class="' + cardCls + '">' +
        '  <div class="card__header">' +
        '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
        UI.requestStatusBadge(r.status) +
        '  </div>' +
        '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + '<br/>จ่ายแล้ว: ' + r.issuedQty + ' | คืนแล้ว: ' + r.returnedQty + ' | <strong>ค้างคืน: ' + remaining + ' ชิ้น</strong><br/>กำหนดคืน: ' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</p>' +
        '  <a href="#/staff/returns/' + UI.escapeHtml(r.id) + '" class="btn btn--primary btn--sm">บันทึกรับคืนและตรวจสภาพ</a>' +
        '</article>';
    });
    html += '</div>';
    container.innerHTML = html;
  }

  function renderReturnForm(container, params) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var req = Store.getRequestById(params.id);

    if (!req || (req.status !== 'กำลังยืม' && req.status !== 'คืนบางส่วน' && req.status !== 'เกินกำหนด')) {
      container.innerHTML = UI.emptyState({
        title: 'ไม่สามารถบันทึกรับคืนรายการนี้ได้',
        description: 'รายการนี้อาจถูกปิดเป็น "คืนแล้ว" หรือยังไม่ได้บันทึกการจ่ายอุปกรณ์',
        actionHtml: '<a href="#/staff/returns" class="btn btn--primary">กลับหน้ารายการรับคืน</a>'
      });
      return;
    }

    var remaining = req.issuedQty - req.returnedQty;
    var defaultNow = Store.getTodayIso() + 'T16:00';

    var html =
      UI.prototypeNotice('การบันทึกรับคืนเป็นโหมดจำลอง: หากคืนไม่ครบสถานะจะเปลี่ยนเป็น "คืนบางส่วน" (ไม่ปิดเป็นคืนแล้ว) และหากพบชำรุดจะไม่นำกลับเข้ายอดพร้อมให้ยืม') +
      '<div class="card mb-4">' +
      '  <div class="card__header">' +
      '    <div><div class="text-xs text-muted">' + UI.escapeHtml(req.id) + '</div><h2 class="card__title">' + UI.escapeHtml(req.equipmentName) + '</h2></div>' +
      UI.requestStatusBadge(req.status) +
      '  </div>' +
      '  <ul class="kv-list mt-2">' +
      '    <li class="kv-item"><span class="kv-item__label">ผู้ยืม</span><span class="kv-item__val">' + UI.escapeHtml(req.borrowerName) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่จ่าย</span><span class="kv-item__val">' + req.issuedQty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">จำนวนที่รับคืนก่อนหน้า</span><span class="kv-item__val">' + req.returnedQty + ' ชิ้น</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">คงเหลือที่ต้องคืน</span><span class="kv-item__val fw-bold">' + remaining + ' ชิ้น</span></li>' +
      '  </ul>' +
      '</div>' +
      '<form id="return-form" class="card form-stack" novalidate>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="ret-dt">วันที่และเวลารับคืน <span class="form-label__req">*</span></label>' +
      '    <input id="ret-dt" name="dateTime" type="datetime-local" class="form-control" value="' + defaultNow + '" required />' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="ret-qty">จำนวนที่รับคืนครั้งนี้ <span class="form-label__req">*</span></label>' +
      '    <input id="ret-qty" name="qty" type="number" min="1" max="' + remaining + '" class="form-control" value="' + remaining + '" required />' +
      '    <span class="form-hint">หากคืนน้อยกว่า ' + remaining + ' ชิ้น ระบบจะเปลี่ยนสถานะเป็น "คืนบางส่วน"</span>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <span class="form-label">สภาพหลังคืน <span class="form-label__req">*</span></span>' +
      '    <div class="radio-group">' +
      '      <label class="radio-label"><input type="radio" name="condition" value="ปกติ" checked /><span>ปกติ (กลับเข้ายอดพร้อมให้ยืม)</span></label>' +
      '      <label class="radio-label"><input type="radio" name="condition" value="ชำรุด" /><span>ชำรุด (แยกไปตรวจสอบ/ซ่อม)</span></label>' +
      '    </div>' +
      '  </div>' +
      '  <div class="form-field">' +
      '    <label class="form-label" for="ret-note">หมายเหตุ</label>' +
      '    <textarea id="ret-note" name="note" class="form-textarea" placeholder="ระบุรายละเอียดเมื่อคืนไม่ครบหรือพบอุปกรณ์ชำรุด"></textarea>' +
      '  </div>' +
      '  <button type="submit" class="btn btn--primary btn--full">บันทึกรับคืน (จำลอง)</button>' +
      '</form>';

    container.innerHTML = html;

    var form = document.getElementById('return-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var V = App.Validator;
      var cond = V.getRadioValue(form, 'condition');
      var qtyVal = Number(form.querySelector('[name="qty"]').value);
      var isPartial = qtyVal > 0 && qtyVal < remaining;

      var check = V.validateForm(form, [
        { field: 'dateTime', checks: [V.required('กรุณาระบุวันและเวลารับคืน')] },
        { field: 'qty', checks: [V.required('กรุณาระบุจำนวนที่รับคืน'), V.positiveInt(), V.maxNumber(remaining, 'ไม่สามารถรับคืนเกินยอดค้างคืน (' + remaining + ' ชิ้น)')] },
        {
          field: 'note',
          checks: [function (val) {
            if (cond === 'ชำรุด' && !val) return 'กรุณาระบุอาการชำรุดในช่องหมายเหตุ';
            if (isPartial && !val) return 'กรุณาระบุเหตุผล/กำหนดติดตามในหมายเหตุเมื่อคืนไม่ครบ';
            return '';
          }]
        }
      ]);
      if (!check.valid) return;

      var dt = form.querySelector('[name="dateTime"]').value.replace('T', ' ');
      var note = form.querySelector('[name="note"]').value.trim();

      var res = Store.simulateReturnEquipment(req.id, { qty: qtyVal, dateTime: dt, condition: cond, note: note });
      if (!res.ok) {
        App.Modal.toast(res.error, 'danger');
        return;
      }
      App.Modal.toast('จำลองการรับคืนแล้ว สถานะเป็น "' + res.request.status + '" (ยังไม่บันทึกฐานข้อมูล)');
      App.Router.navigate('#/staff/returns');
    });
  }

  /* Sitemap: ติดตามกำหนดคืน */
  function renderTracking(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var active = Store.getVisibleRequests().filter(function (r) {
      return r.status === 'กำลังยืม' || r.status === 'คืนบางส่วน' || r.status === 'เกินกำหนด';
    });

    var overdue = active.filter(function (r) { return r.status === 'เกินกำหนด'; });
    var nearDue = active.filter(function (r) { return Store.isNearDue(r); });

    var html = '<h2 class="section-head__title mb-3">เกินกำหนดคืน (' + overdue.length + ')</h2>';
    if (overdue.length === 0) {
      html += '<div class="card text-sm text-secondary mb-4">ไม่มีรายการเกินกำหนดคืน</div>';
    } else {
      html += '<div class="grid mb-4">';
      overdue.forEach(function (r) {
        html +=
          '<article class="card card--danger">' +
          '  <div class="card__header">' +
          '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
          UI.requestStatusBadge('เกินกำหนด', '(เกิน ' + Store.getOverdueDays(r) + ' วัน)') +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | กำหนดคืน: ' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</p>' +
          '  <a href="#/staff/returns/' + UI.escapeHtml(r.id) + '" class="btn btn--danger btn--sm">รับคืนรายการนี้</a>' +
          '</article>';
      });
      html += '</div>';
    }

    html += '<h2 class="section-head__title mb-3">ใกล้ครบกำหนดคืน (' + nearDue.length + ')</h2>';
    if (nearDue.length === 0) {
      html += '<div class="card text-sm text-secondary">ไม่มีรายการใกล้ครบกำหนดคืน</div>';
    } else {
      html += '<div class="grid">';
      nearDue.forEach(function (r) {
        html +=
          '<article class="card card--highlight">' +
          '  <div class="card__header">' +
          '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
          '<span class="status-badge status-badge--warning">' + UI.ICONS.warn + '<span>ใกล้ครบกำหนด</span></span>' +
          '  </div>' +
          '  <p class="text-sm text-secondary mb-3">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | กำหนดคืน: ' + UI.escapeHtml(Store.formatThaiDate(r.dueDate)) + '</p>' +
          '  <a href="#/staff/returns/' + UI.escapeHtml(r.id) + '" class="btn btn--outline btn--sm">ดู/รับคืน</a>' +
          '</article>';
      });
      html += '</div>';
    }

    container.innerHTML = html;
  }

  /* Sitemap: ประวัติการยืม-คืนสำหรับเจ้าหน้าที่ */
  function renderHistory(container) {
    var UI = App.LayoutUI;
    var Store = App.Store;
    var keyword = '';

    function draw() {
      var list = Store.getVisibleRequests().filter(function (r) {
        if (!keyword) return true;
        var k = keyword.toLowerCase();
        return r.id.toLowerCase().indexOf(k) !== -1 ||
          r.borrowerName.toLowerCase().indexOf(k) !== -1 ||
          r.equipmentName.toLowerCase().indexOf(k) !== -1;
      });

      var html =
        '<div class="card mb-4">' +
        '  <div class="form-field">' +
        '    <label class="form-label" for="staff-history-q">ค้นหาตามเลขที่คำขอ ชื่อผู้ยืม หรืออุปกรณ์</label>' +
        '    <input id="staff-history-q" type="search" class="form-control" value="' + UI.escapeHtml(keyword) + '" placeholder="เช่น BR-00020 หรือ สมชาย" />' +
        '  </div>' +
        '</div>';

      if (list.length === 0) {
        html += UI.emptyState({ title: 'ไม่พบประวัติที่ตรงเงื่อนไข', actionHtml: '<button type="button" id="btn-clear-hist" class="btn btn--outline">ล้างคำค้นหา</button>' });
      } else {
        html += '<div class="grid">';
        list.forEach(function (r) {
          html +=
            '<article class="card">' +
            '  <div class="card__header">' +
            '    <div><div class="text-xs text-muted">' + UI.escapeHtml(r.id) + '</div><h3 class="card__title">' + UI.escapeHtml(r.equipmentName) + '</h3></div>' +
            UI.requestStatusBadge(r.status) +
            '  </div>' +
            '  <p class="text-sm text-secondary mb-2">ผู้ยืม: ' + UI.escapeHtml(r.borrowerName) + ' | ยื่นเมื่อ: ' + UI.escapeHtml(Store.formatThaiDate(r.requestDate)) + '</p>' +
            '  <a href="#/staff/requests/' + UI.escapeHtml(r.id) + '" class="btn btn--outline btn--sm">ดูรายละเอียด</a>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;

      var inp = document.getElementById('staff-history-q');
      inp.addEventListener('input', function () {
        keyword = inp.value.trim();
        draw();
        var el = document.getElementById('staff-history-q');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      });

      var clr = document.getElementById('btn-clear-hist');
      if (clr) clr.addEventListener('click', function () { keyword = ''; draw(); });
    }

    draw();
  }

  App.StaffViews = {
    renderHome: renderHome,
    renderRequestQueue: renderRequestQueue,
    renderRequestReviewDetail: renderRequestReviewDetail,
    renderIssueList: renderIssueList,
    renderIssueForm: renderIssueForm,
    renderReturnList: renderReturnList,
    renderReturnForm: renderReturnForm,
    renderTracking: renderTracking,
    renderHistory: renderHistory
  };
})(window);
