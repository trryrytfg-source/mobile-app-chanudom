(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function registerRoutes() {
    var R = App.Router;

    /* SC-01: เข้าสู่ระบบ */
    R.register({
      pattern: '/login',
      title: 'เข้าสู่ระบบ',
      guestOnly: true,
      render: App.AuthViews.renderLogin
    });

    /* Borrower (SC-02 to SC-09) */
    R.register({
      pattern: '/borrower/home',
      title: 'ระบบยืม–คืนอุปกรณ์',
      roles: ['borrower'],
      activeNav: 'home',
      render: App.BorrowerViews.renderHome
    });
    R.register({
      pattern: '/borrower/equipment',
      title: 'ค้นหาอุปกรณ์',
      roles: ['borrower'],
      activeNav: 'equipment',
      render: App.BorrowerViews.renderEquipmentSearch
    });
    R.register({
      pattern: '/borrower/equipment/:id',
      title: 'รายละเอียดอุปกรณ์',
      roles: ['borrower'],
      activeNav: 'equipment',
      showBack: true,
      render: App.BorrowerViews.renderEquipmentDetail
    });
    R.register({
      pattern: '/borrower/request/new/:id',
      title: 'ส่งคำขอยืมอุปกรณ์',
      roles: ['borrower'],
      activeNav: 'equipment',
      showBack: true,
      render: App.BorrowerViews.renderRequestForm
    });
    R.register({
      pattern: '/borrower/request/review',
      title: 'ตรวจสอบคำขอ',
      roles: ['borrower'],
      activeNav: 'equipment',
      showBack: true,
      render: App.BorrowerViews.renderRequestReview
    });
    R.register({
      pattern: '/borrower/request/result',
      title: 'ผลลัพธ์คำขอ (จำลอง)',
      roles: ['borrower'],
      activeNav: 'my',
      render: App.BorrowerViews.renderRequestResult
    });
    R.register({
      pattern: '/borrower/my-requests',
      title: 'รายการของฉัน',
      roles: ['borrower'],
      activeNav: 'my',
      render: function (el) { App.BorrowerViews.renderMyRequests(el, 'all'); }
    });
    R.register({
      pattern: '/borrower/history',
      title: 'ประวัติการยืม–คืนของฉัน',
      roles: ['borrower'],
      activeNav: 'history',
      showBack: true,
      render: function (el) { App.BorrowerViews.renderMyRequests(el, 'history'); }
    });
    R.register({
      pattern: '/borrower/requests/:id',
      title: 'รายละเอียดการยืม',
      roles: ['borrower'],
      activeNav: 'my',
      showBack: true,
      render: App.BorrowerViews.renderRequestDetail
    });

    /* SC-10 & More (All authenticated roles) */
    R.register({
      pattern: '/notifications',
      title: 'การแจ้งเตือน',
      roles: ['borrower', 'staff', 'admin'],
      activeNav: 'notify',
      showBack: true,
      render: App.AuthViews.renderNotifications
    });
    R.register({
      pattern: '/more',
      title: 'บัญชีและเมนูเพิ่มเติม',
      roles: ['borrower', 'staff', 'admin'],
      activeNav: 'more',
      render: App.AuthViews.renderMore
    });

    /* Staff (SC-11 to SC-14 + Tracking & History) */
    R.register({
      pattern: '/staff/home',
      title: 'ภาพรวมเจ้าหน้าที่',
      roles: ['staff'],
      activeNav: 'home',
      render: App.StaffViews.renderHome
    });
    R.register({
      pattern: '/staff/requests',
      title: 'คำขอยืมอุปกรณ์',
      roles: ['staff'],
      activeNav: 'requests',
      render: App.StaffViews.renderRequestQueue
    });
    R.register({
      pattern: '/staff/requests/:id',
      title: 'รายละเอียดคำขอ',
      roles: ['staff'],
      activeNav: 'requests',
      showBack: true,
      render: App.StaffViews.renderRequestReviewDetail
    });
    R.register({
      pattern: '/staff/issue',
      title: 'รายการรอจ่ายอุปกรณ์',
      roles: ['staff'],
      activeNav: 'issue',
      render: App.StaffViews.renderIssueList
    });
    R.register({
      pattern: '/staff/issue/:id',
      title: 'บันทึกการจ่ายอุปกรณ์',
      roles: ['staff'],
      activeNav: 'issue',
      showBack: true,
      render: App.StaffViews.renderIssueForm
    });
    R.register({
      pattern: '/staff/returns',
      title: 'รับคืนอุปกรณ์',
      roles: ['staff'],
      activeNav: 'returns',
      render: App.StaffViews.renderReturnList
    });
    R.register({
      pattern: '/staff/returns/:id',
      title: 'บันทึกคืนและตรวจสภาพ',
      roles: ['staff'],
      activeNav: 'returns',
      showBack: true,
      render: App.StaffViews.renderReturnForm
    });
    R.register({
      pattern: '/staff/tracking',
      title: 'ติดตามกำหนดคืน',
      roles: ['staff'],
      activeNav: 'tracking',
      showBack: true,
      render: App.StaffViews.renderTracking
    });
    R.register({
      pattern: '/staff/history',
      title: 'ประวัติการยืม–คืน',
      roles: ['staff'],
      activeNav: 'history',
      showBack: true,
      render: App.StaffViews.renderHistory
    });

    /* Admin (SC-15 to SC-17 + Admin Home) */
    R.register({
      pattern: '/admin/home',
      title: 'ภาพรวมระบบ (ผู้ดูแล)',
      roles: ['admin'],
      activeNav: 'home',
      render: App.AdminViews.renderHome
    });
    R.register({
      pattern: '/admin/equipment',
      title: 'จัดการอุปกรณ์',
      roles: ['admin', 'staff'],
      activeNav: 'equipment-admin',
      render: App.AdminViews.renderEquipmentManager
    });
    R.register({
      pattern: '/admin/reports',
      title: 'รายงานและสรุปข้อมูล',
      roles: ['admin'],
      activeNav: 'reports',
      render: App.AdminViews.renderReports
    });
    R.register({
      pattern: '/admin/system',
      title: 'จัดการระบบ',
      roles: ['admin'],
      activeNav: 'system',
      render: App.AdminViews.renderSystemAdmin
    });
  }

  function bindGlobalEvents() {
    document.addEventListener('click', function (e) {
      var navBtn = e.target.closest('[data-nav-hash]');
      if (navBtn) {
        App.LayoutUI.closeDrawer();
        App.Router.navigate(navBtn.getAttribute('data-nav-hash'));
      }
    });

    document.getElementById('btn-back').addEventListener('click', function () {
      if (global.history.length > 1) {
        global.history.back();
      } else {
        var user = App.Store.getState().currentUser;
        App.Router.navigate(user ? App.Router.roleHome(user.role) : '#/login');
      }
    });

    document.getElementById('btn-menu-toggle').addEventListener('click', function () {
      var sidebar = document.getElementById('app-sidebar');
      if (sidebar.classList.contains('is-open')) {
        App.LayoutUI.closeDrawer();
      } else {
        App.LayoutUI.openDrawer();
      }
    });

    document.getElementById('sidebar-backdrop').addEventListener('click', App.LayoutUI.closeDrawer);

    document.getElementById('btn-header-notify').addEventListener('click', function () {
      App.Router.navigate('#/notifications');
    });

    document.getElementById('btn-sidebar-logout').addEventListener('click', function () {
      App.Store.logout();
      App.Router.navigate('#/login');
    });

    document.getElementById('quick-role-select').addEventListener('change', function (e) {
      var newUser = App.Store.switchDemoRole(e.target.value);
      if (newUser) {
        App.Modal.toast('สลับบทบาททดสอบเป็น: ' + newUser.roleLabel);
        App.Router.navigate(App.Router.roleHome(newUser.role));
      }
    });

    document.getElementById('btn-reset-demo').addEventListener('click', function () {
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
  }

  document.addEventListener('DOMContentLoaded', function () {
    registerRoutes();
    bindGlobalEvents();
    if (!App.Store.isDbMode() && global.location && String(global.location.protocol).indexOf('http') === 0) {
      App.Store.loadFromApi(function () {
        App.Router.start();
      });
      return;
    }
    App.Router.start();
  });
})(window);
