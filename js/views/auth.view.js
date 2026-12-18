(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function renderLogin(container) {
    var html =
      '<section class="auth-card" aria-labelledby="login-heading">' +
      '  <div class="auth-logo" aria-hidden="true">' +
      '    <svg viewBox="0 0 24 24"><path d="M4 7l8-4 8 4-8 4-8-4zm0 5l8 4 8-4m-16 5l8 4 8-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '  </div>' +
      '  <h1 id="login-heading" class="section-head__title" style="text-align:center;">ระบบยืม–คืนอุปกรณ์</h1>' +
      '  <p class="text-sm text-secondary mb-4" style="text-align:center;">ศูนย์บริการครุภัณฑ์และโสตทัศนูปกรณ์ (Mobile Web Prototype)</p>' +
      '  <div id="login-error-banner" class="alert alert--danger mb-4" hidden role="alert"></div>' +
      '  <form id="login-form" class="form-stack" novalidate>' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="login-username">ชื่อผู้ใช้ / รหัสผู้ใช้ <span class="form-label__req">*</span></label>' +
      '      <input id="login-username" name="username" type="text" class="form-control" autocomplete="username" placeholder="เช่น somchai.s" required />' +
      '    </div>' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="login-password">รหัสผ่าน <span class="form-label__req">*</span></label>' +
      '      <div class="input-with-action">' +
      '        <input id="login-password" name="password" type="password" class="form-control" autocomplete="current-password" placeholder="กรอกรหัสผ่าน" required />' +
      '        <button type="button" id="btn-toggle-pw" class="input-with-action__btn" aria-label="แสดงรหัสผ่าน" aria-pressed="false">' +
      '          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>' +
      '        </button>' +
      '      </div>' +
      '    </div>' +
      '    <button type="submit" class="btn btn--primary btn--full">เข้าสู่ระบบ</button>' +
      '  </form>' +
      '  <div class="mt-3" style="text-align:center;">' +
      '    <button type="button" id="btn-contact-admin" class="btn btn--ghost btn--sm">ติดต่อผู้ดูแลระบบ / ลืมรหัสผ่าน</button>' +
      '  </div>' +
      '  <div class="demo-accounts">' +
      '    <div class="text-xs fw-bold text-secondary mb-2">บัญชีจำลองสำหรับทดสอบ 3 บทบาท (รหัสผ่าน: 123456)</div>' +
      '    <div class="btn-group">' +
      '      <button type="button" class="btn btn--outline btn--sm" data-demo-login="somchai.s">ผู้ยืม (สมชาย)</button>' +
      '      <button type="button" class="btn btn--outline btn--sm" data-demo-login="kanokwan.p">เจ้าหน้าที่ (กนกวรรณ)</button>' +
      '      <button type="button" class="btn btn--outline btn--sm" data-demo-login="admin.sys">ผู้ดูแลระบบ (วิชัย)</button>' +
      '    </div>' +
      '    <p class="form-hint mt-2">หมายเหตุ: ไม่มีเมนูสมัครสมาชิกเอง บัญชีถูกกำหนดโดยหน่วยงาน (FR-01)</p>' +
      '  </div>' +
      '</section>';

    container.innerHTML = html;

    var form = document.getElementById('login-form');
    var pwInput = document.getElementById('login-password');
    var togglePw = document.getElementById('btn-toggle-pw');
    var errBanner = document.getElementById('login-error-banner');

    togglePw.addEventListener('click', function () {
      var isHidden = pwInput.type === 'password';
      pwInput.type = isHidden ? 'text' : 'password';
      togglePw.setAttribute('aria-pressed', String(isHidden));
      togglePw.setAttribute('aria-label', isHidden ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
    });

    document.getElementById('btn-contact-admin').addEventListener('click', function () {
      App.Modal.open({
        title: 'ติดต่อผู้ดูแลระบบ',
        bodyHtml:
          '<p>ระบบนี้ใช้บัญชีที่หน่วยงานกำหนดให้ (ไม่มีการสมัครสมาชิกด้วยตนเอง)</p>' +
          '<ul class="kv-list mt-2">' +
          '<li class="kv-item"><span class="kv-item__label">หน่วยงาน</span><span class="kv-item__val">ศูนย์เทคโนโลยีดิจิทัล</span></li>' +
          '<li class="kv-item"><span class="kv-item__label">อีเมลติดต่อ (ตัวอย่าง)</span><span class="kv-item__val">support-equip@example.ac.th</span></li>' +
          '<li class="kv-item"><span class="kv-item__label">โทรศัพท์ภายใน</span><span class="kv-item__val">1204 (ในเวลาราชการ)</span></li>' +
          '</ul>'
      });
    });

    container.querySelectorAll('[data-demo-login]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var username = btn.getAttribute('data-demo-login');
        document.getElementById('login-username').value = username;
        pwInput.value = '123456';
        var res = App.Store.login(username, '123456');
        if (res.ok) {
          App.Modal.toast('เข้าสู่ระบบจำลองในบทบาท: ' + res.user.roleLabel);
          App.Router.navigate(App.Router.roleHome(res.user.role));
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errBanner.hidden = true;
      var check = App.Validator.validateForm(form, [
        { field: 'username', checks: [App.Validator.required('กรุณากรอกชื่อผู้ใช้หรือรหัสผู้ใช้')] },
        { field: 'password', checks: [App.Validator.required('กรุณากรอกรหัสผ่าน')] }
      ]);
      if (!check.valid) return;

      var res = App.Store.login(
        form.querySelector('[name="username"]').value,
        form.querySelector('[name="password"]').value
      );
      if (!res.ok) {
        errBanner.innerHTML = App.LayoutUI.ICONS.warn + '<span>' + App.LayoutUI.escapeHtml(res.error) + '</span>';
        errBanner.hidden = false;
        return;
      }
      App.Router.navigate(App.Router.roleHome(res.user.role));
    });
  }

  function renderNotifications(container) {
    var UI = App.LayoutUI;
    var user = App.Store.getState().currentUser;
    var activeTab = 'all';

    function draw() {
      var list = App.Store.getNotificationsForCurrentUser();
      var filtered = activeTab === 'unread' ? list.filter(function (n) { return !n.read; }) : list;

      var html = UI.prototypeNotice('ข้อความแจ้งเตือนเป็นการจำลองภายในเว็บ (ยังไม่ได้เชื่อมต่ออีเมลหรือระบบแจ้งเตือนภายนอก)');
      html +=
        '<div class="chip-row">' +
        '  <button type="button" class="chip ' + (activeTab === 'all' ? 'is-active' : '') + '" data-tab="all">ทั้งหมด (' + list.length + ')</button>' +
        '  <button type="button" class="chip ' + (activeTab === 'unread' ? 'is-active' : '') + '" data-tab="unread">ยังไม่อ่าน (' + list.filter(function (n) { return !n.read; }).length + ')</button>' +
        '</div>';

      if (filtered.length === 0) {
        html += UI.emptyState({
          icon: UI.ICONS.bell,
          title: activeTab === 'unread' ? 'ไม่มีการแจ้งเตือนที่ยังไม่อ่าน' : 'ยังไม่มีการแจ้งเตือน',
          description: 'เมื่อมีผลการพิจารณาหรือใกล้ครบกำหนดคืน ระบบจะแสดงรายการที่นี่'
        });
      } else {
        html += '<div class="grid">';
        filtered.forEach(function (n) {
          var cardCls = 'card';
          if (n.severity === 'danger') cardCls += ' card--danger';
          else if (n.severity === 'warning') cardCls += ' card--highlight';

          html +=
            '<article class="' + cardCls + '">' +
            '  <div class="card__header">' +
            '    <div>' +
            '      <span class="fw-bold text-sm">' + (n.read ? '○ ' : '● ') + UI.escapeHtml(n.title) + '</span>' +
            (n.read ? '' : ' <span class="status-badge status-badge--info">ใหม่</span>') +
            '    </div>' +
            '    <span class="text-xs text-muted">' + UI.escapeHtml(n.createdAt) + '</span>' +
            '  </div>' +
            '  <p class="text-sm text-secondary mb-3">' + UI.escapeHtml(n.message) + '</p>' +
            '  <div class="btn-group">' +
            (n.relatedRequestId
              ? '<button type="button" class="btn btn--outline btn--sm" data-open-req="' + UI.escapeHtml(n.relatedRequestId) + '" data-ntf-id="' + UI.escapeHtml(n.id) + '">ดูรายการที่เกี่ยวข้อง</button>'
              : '') +
            (!n.read
              ? '<button type="button" class="btn btn--ghost btn--sm" data-mark-read="' + UI.escapeHtml(n.id) + '">ทำเครื่องหมายว่าอ่านแล้ว (จำลอง)</button>'
              : '') +
            '  </div>' +
            '</article>';
        });
        html += '</div>';
      }

      container.innerHTML = html;

      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-tab');
          draw();
        });
      });

      container.querySelectorAll('[data-mark-read]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          App.Store.markNotificationRead(btn.getAttribute('data-mark-read'));
          App.Router.refresh();
        });
      });

      container.querySelectorAll('[data-open-req]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          App.Store.markNotificationRead(btn.getAttribute('data-ntf-id'));
          var reqId = btn.getAttribute('data-open-req');
          if (user.role === 'borrower') {
            App.Router.navigate('#/borrower/requests/' + reqId);
          } else {
            var req = App.Store.getRequestById(reqId);
            if (req && req.status === 'รอพิจารณา') {
              App.Router.navigate('#/staff/requests/' + reqId);
            } else if (req && (req.status === 'กำลังยืม' || req.status === 'คืนบางส่วน' || req.status === 'เกินกำหนด')) {
              App.Router.navigate('#/staff/returns/' + reqId);
            } else {
              App.Router.navigate('#/staff/requests/' + reqId);
            }
          }
        });
      });
    }

    draw();
  }

  function renderMore(container) {
    var UI = App.LayoutUI;
    var user = App.Store.getState().currentUser;

    var shortcuts = '';
    if (user.role === 'borrower') {
      shortcuts =
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/borrower/history">ประวัติการยืม–คืนของฉัน</button>' +
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/notifications">การแจ้งเตือนทั้งหมด</button>';
    } else if (user.role === 'staff') {
      shortcuts =
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/staff/issue">จ่ายอุปกรณ์ (คำขออนุมัติแล้ว)</button>' +
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/staff/tracking">ติดตามกำหนดคืน (ใกล้ครบ / เกินกำหนด)</button>' +
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/staff/history">ประวัติการยืม–คืนทั้งหมด</button>' +
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/admin/equipment">จัดการข้อมูลอุปกรณ์ (ตามสิทธิ์)</button>' +
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/notifications">การแจ้งเตือน</button>';
    } else {
      shortcuts =
        '<button type="button" class="btn btn--outline btn--full mb-2" data-go="#/notifications">การแจ้งเตือนระบบ</button>';
    }

    container.innerHTML =
      '<div class="card mb-4">' +
      '  <h2 class="card__title mb-3">ข้อมูลบัญชีผู้ใช้งาน</h2>' +
      '  <ul class="kv-list">' +
      '    <li class="kv-item"><span class="kv-item__label">ชื่อ–นามสกุล</span><span class="kv-item__val">' + UI.escapeHtml(user.name) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">ชื่อผู้ใช้</span><span class="kv-item__val">' + UI.escapeHtml(user.username) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">บทบาท</span><span class="kv-item__val">' + UI.escapeHtml(user.roleLabel) + '</span></li>' +
      '    <li class="kv-item"><span class="kv-item__label">หน่วยงาน / สาขา</span><span class="kv-item__val">' + UI.escapeHtml(user.department) + '</span></li>' +
      '  </ul>' +
      '</div>' +
      '<div class="card mb-4">' +
      '  <h2 class="card__title mb-3">เมนูเพิ่มเติม</h2>' +
      shortcuts +
      '</div>' +
      '<div class="card">' +
      '  <h2 class="card__title mb-2">' + (App.Store.isDbMode() ? 'เครื่องมือสลับบทบาททดสอบ (ยังไม่มีระบบ Login จริง)' : 'เครื่องมือสำหรับผู้ทดสอบ (Prototype)') + '</h2>' +
      '  <p class="text-sm text-secondary mb-3">' + (App.Store.isDbMode() ? 'รีโหลดข้อมูลล่าสุดจากฐานข้อมูล MySQL/MariaDB หรือสลับบทบาทเพื่อทดสอบหน้าจอ' : 'สลับบทบาทหรือรีเซ็ตข้อมูลจำลองเพื่อทดสอบหน้าจอทุกบทบาท') + '</p>' +
      '  <div class="btn-group">' +
      '    <button type="button" class="btn btn--outline btn--sm" id="btn-more-reset">' + (App.Store.isDbMode() ? 'โหลดข้อมูลล่าสุด' : 'รีเซ็ตข้อมูลจำลอง') + '</button>' +
      '    <button type="button" class="btn btn--danger btn--sm" id="btn-more-logout">ออกจากระบบ</button>' +
      '  </div>' +
      '</div>';

    container.querySelectorAll('[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        App.Router.navigate(btn.getAttribute('data-go'));
      });
    });

    document.getElementById('btn-more-reset').addEventListener('click', function () {
      if (App.Store.isDbMode()) {
        App.Store.reloadFromServer(function (ok) {
          App.Modal.toast(ok ? 'โหลดข้อมูลล่าสุดจากฐานข้อมูลแล้ว' : 'ไม่สามารถโหลดข้อมูลจากฐานข้อมูลได้', ok ? 'info' : 'danger');
          App.Router.refresh();
        });
        return;
      }
      App.Store.resetDemo();
      App.Modal.toast('รีเซ็ตข้อมูลจำลองกลับสู่ค่าเริ่มต้นแล้ว');
      App.Router.refresh();
    });

    document.getElementById('btn-more-logout').addEventListener('click', function () {
      App.Store.logout();
      App.Router.navigate('#/login');
    });
  }

  App.AuthViews = {
    renderLogin: renderLogin,
    renderNotifications: renderNotifications,
    renderMore: renderMore
  };
})(window);
