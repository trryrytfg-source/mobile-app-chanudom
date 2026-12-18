(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    box: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 12h6M9 16h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 9l-6 6M9 9l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>',
    returnBox: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14l-4-4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 10h11a4 4 0 110 8h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    history: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 103-6.7L3 8M3 3v5h5M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 16v-4M12 8h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  function equipmentIcon(type) {
    var map = {
      projector: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="8" width="20" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="15.5" cy="12.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 12h4M6 17v2M18 17v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 11a7 7 0 0014 0M12 18v3M8 21h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      laptop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2 18h20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
      speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="14" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/></svg>',
      tool: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
    };
    return map[type] || map.tool;
  }

  function requestStatusBadge(status, extraText) {
    var config = {
      'รอพิจารณา': { cls: 'status-badge--warning', icon: ICONS.clock, text: 'รอพิจารณา' },
      'อนุมัติ': { cls: 'status-badge--info', icon: ICONS.check, text: 'อนุมัติแล้ว' },
      'ไม่อนุมัติ': { cls: 'status-badge--danger', icon: ICONS.x, text: 'ไม่อนุมัติ' },
      'ยกเลิก': { cls: 'status-badge--neutral', icon: ICONS.x, text: 'ยกเลิก' },
      'กำลังยืม': { cls: 'status-badge--purple', icon: ICONS.clock, text: 'กำลังยืม' },
      'คืนบางส่วน': { cls: 'status-badge--warning', icon: ICONS.warn, text: 'คืนบางส่วน' },
      'เกินกำหนด': { cls: 'status-badge--danger', icon: ICONS.warn, text: 'เกินกำหนด' },
      'คืนแล้ว': { cls: 'status-badge--success', icon: ICONS.check, text: 'คืนแล้ว' }
    }[status] || { cls: 'status-badge--neutral', icon: ICONS.info, text: status };

    var label = extraText ? config.text + ' ' + extraText : config.text;
    return '<span class="status-badge ' + config.cls + '">' + config.icon + '<span>' + escapeHtml(label) + '</span></span>';
  }

  function equipmentStatusBadge(status) {
    var config = {
      'พร้อมให้ยืม': { cls: 'status-badge--success', icon: ICONS.check },
      'ถูกยืม': { cls: 'status-badge--purple', icon: ICONS.clock },
      'อยู่ระหว่างซ่อมบำรุง': { cls: 'status-badge--warning', icon: ICONS.warn },
      'ชำรุด': { cls: 'status-badge--danger', icon: ICONS.warn },
      'งดให้บริการ': { cls: 'status-badge--neutral', icon: ICONS.x }
    }[status] || { cls: 'status-badge--neutral', icon: ICONS.info };

    return '<span class="status-badge ' + config.cls + '">' + config.icon + '<span>' + escapeHtml(status) + '</span></span>';
  }

  function prototypeNotice(message) {
    return (
      '<div class="alert alert--info mb-4" role="note">' +
      ICONS.info +
      '<div><strong>โหมดจำลอง (Prototype):</strong> ' + escapeHtml(message) + '</div>' +
      '</div>'
    );
  }

  function emptyState(opts) {
    return (
      '<div class="empty-state">' +
      '<div class="empty-state__icon">' + (opts.icon || ICONS.box) + '</div>' +
      '<h3 class="card__title mb-2">' + escapeHtml(opts.title) + '</h3>' +
      '<p class="text-sm text-secondary mb-4">' + escapeHtml(opts.description || '') + '</p>' +
      (opts.actionHtml || '') +
      '</div>'
    );
  }

  function getNavConfig(role) {
    var unread = App.Store.getUnreadNotificationCount();
    if (role === 'borrower') {
      return {
        bottom: [
          { id: 'home', label: 'หน้าหลัก', hash: '#/borrower/home', icon: ICONS.home },
          { id: 'equipment', label: 'อุปกรณ์', hash: '#/borrower/equipment', icon: ICONS.box },
          { id: 'my', label: 'ของฉัน', hash: '#/borrower/my-requests', icon: ICONS.list },
          { id: 'notify', label: 'แจ้งเตือน', hash: '#/notifications', icon: ICONS.bell, badge: unread }
        ],
        sidebar: [
          { group: 'เมนูผู้ยืม', id: 'home', label: 'หน้าหลัก', hash: '#/borrower/home', icon: ICONS.home },
          { id: 'equipment', label: 'ค้นหาอุปกรณ์', hash: '#/borrower/equipment', icon: ICONS.box },
          { id: 'my', label: 'รายการของฉัน', hash: '#/borrower/my-requests', icon: ICONS.list },
          { id: 'history', label: 'ประวัติการยืม–คืน', hash: '#/borrower/history', icon: ICONS.history },
          { id: 'notify', label: 'การแจ้งเตือน', hash: '#/notifications', icon: ICONS.bell, badge: unread },
          { id: 'more', label: 'บัญชีผู้ใช้', hash: '#/more', icon: ICONS.more }
        ]
      };
    }

    if (role === 'staff') {
      return {
        bottom: [
          { id: 'home', label: 'ภาพรวม', hash: '#/staff/home', icon: ICONS.home },
          { id: 'requests', label: 'คำขอ', hash: '#/staff/requests', icon: ICONS.list },
          { id: 'returns', label: 'รับคืน', hash: '#/staff/returns', icon: ICONS.returnBox },
          { id: 'more', label: 'เพิ่มเติม', hash: '#/more', icon: ICONS.more }
        ],
        sidebar: [
          { group: 'งานเจ้าหน้าที่ดูแลอุปกรณ์', id: 'home', label: 'ภาพรวมเจ้าหน้าที่', hash: '#/staff/home', icon: ICONS.home },
          { id: 'requests', label: 'พิจารณาคำขอยืม', hash: '#/staff/requests', icon: ICONS.list },
          { id: 'issue', label: 'จ่ายอุปกรณ์ (รอส่งมอบ)', hash: '#/staff/issue', icon: ICONS.send },
          { id: 'returns', label: 'รับคืนและตรวจสภาพ', hash: '#/staff/returns', icon: ICONS.returnBox },
          { id: 'tracking', label: 'ติดตามกำหนดคืน', hash: '#/staff/tracking', icon: ICONS.clock },
          { id: 'history', label: 'ประวัติการยืม–คืน', hash: '#/staff/history', icon: ICONS.history },
          { group: 'จัดการและแจ้งเตือน', id: 'equipment-admin', label: 'ข้อมูลอุปกรณ์ (ตามสิทธิ์)', hash: '#/admin/equipment', icon: ICONS.box },
          { id: 'notify', label: 'การแจ้งเตือน', hash: '#/notifications', icon: ICONS.bell, badge: unread },
          { id: 'more', label: 'บัญชีผู้ใช้', hash: '#/more', icon: ICONS.more }
        ]
      };
    }

    return {
      bottom: [
        { id: 'home', label: 'ภาพรวม', hash: '#/admin/home', icon: ICONS.home },
        { id: 'equipment-admin', label: 'อุปกรณ์', hash: '#/admin/equipment', icon: ICONS.box },
        { id: 'reports', label: 'รายงาน', hash: '#/admin/reports', icon: ICONS.chart },
        { id: 'system', label: 'ระบบ', hash: '#/admin/system', icon: ICONS.settings }
      ],
      sidebar: [
        { group: 'ภาพรวมระบบ', id: 'home', label: 'หน้าภาพรวมระบบ', hash: '#/admin/home', icon: ICONS.home },
        { group: 'จัดการข้อมูล', id: 'equipment-admin', label: 'จัดการอุปกรณ์และประเภท', hash: '#/admin/equipment', icon: ICONS.box },
        { id: 'system', label: 'ผู้ใช้และ Audit Log', hash: '#/admin/system', icon: ICONS.settings },
        { group: 'รายงานและติดตาม', id: 'reports', label: 'รายงานและสรุปข้อมูล', hash: '#/admin/reports', icon: ICONS.chart },
        { id: 'notify', label: 'การแจ้งเตือน', hash: '#/notifications', icon: ICONS.bell, badge: unread },
        { id: 'more', label: 'บัญชีผู้ใช้', hash: '#/more', icon: ICONS.more }
      ]
    };
  }

  function closeDrawer() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var menuBtn = document.getElementById('btn-menu-toggle');
    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) backdrop.hidden = true;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  function openDrawer() {
    var sidebar = document.getElementById('app-sidebar');
    var backdrop = document.getElementById('sidebar-backdrop');
    var menuBtn = document.getElementById('btn-menu-toggle');
    if (sidebar) sidebar.classList.add('is-open');
    if (backdrop) backdrop.hidden = false;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  }

  function updateChrome(opts) {
    var shell = document.getElementById('app-shell');
    var header = document.getElementById('app-header');
    var sidebar = document.getElementById('app-sidebar');
    var bottomNav = document.getElementById('bottom-nav');
    var switcher = document.getElementById('demo-role-switcher');
    var roleSelect = document.getElementById('quick-role-select');

    closeDrawer();

    if (!opts.user) {
      shell.classList.add('app-shell--guest');
      header.hidden = true;
      sidebar.hidden = true;
      bottomNav.hidden = true;
      switcher.hidden = true;
      return;
    }

    shell.classList.remove('app-shell--guest');
    header.hidden = false;
    sidebar.hidden = false;
    bottomNav.hidden = false;
    switcher.hidden = false;
    roleSelect.value = opts.user.role;

    document.getElementById('header-page-title').textContent = opts.title || 'ระบบยืม–คืนอุปกรณ์';
    document.getElementById('header-user-meta').textContent = opts.user.name + ' (' + opts.user.roleLabel + ')';

    var btnBack = document.getElementById('btn-back');
    var btnMenu = document.getElementById('btn-menu-toggle');
    btnBack.hidden = !opts.showBack;
    btnMenu.hidden = !!opts.showBack;

    var unread = App.Store.getUnreadNotificationCount();
    var badge = document.getElementById('header-notify-count');
    badge.hidden = unread === 0;
    badge.textContent = unread > 9 ? '9+' : String(unread);

    document.getElementById('sidebar-user-card').innerHTML =
      '<div class="fw-bold text-sm">' + escapeHtml(opts.user.name) + '</div>' +
      '<div class="text-xs text-secondary">' + escapeHtml(opts.user.roleLabel) + '</div>' +
      '<div class="text-xs text-muted">' + escapeHtml(opts.user.department) + '</div>';

    var nav = getNavConfig(opts.user.role);

    var sidebarHtml = '';
    nav.sidebar.forEach(function (item) {
      if (item.group) {
        sidebarHtml += '<div class="sidebar-nav__group">' + escapeHtml(item.group) + '</div>';
      }
      var activeCls = opts.activeNav === item.id ? ' is-active' : '';
      sidebarHtml +=
        '<button type="button" class="sidebar-nav__link' + activeCls + '" data-nav-hash="' + item.hash + '">' +
        item.icon +
        '<span>' + escapeHtml(item.label) + '</span>' +
        (item.badge ? '<span class="sidebar-nav__count">' + item.badge + '</span>' : '') +
        '</button>';
    });
    document.getElementById('sidebar-nav').innerHTML = sidebarHtml;

    var bottomHtml = '';
    nav.bottom.forEach(function (item) {
      var activeCls = opts.activeNav === item.id ? ' is-active' : '';
      bottomHtml +=
        '<button type="button" class="bottom-nav__item' + activeCls + '" data-nav-hash="' + item.hash + '">' +
        item.icon +
        '<span>' + escapeHtml(item.label) + '</span>' +
        (item.badge ? '<span class="bottom-nav__badge">' + item.badge + '</span>' : '') +
        '</button>';
    });
    bottomNav.innerHTML = bottomHtml;
  }

  App.LayoutUI = {
    escapeHtml: escapeHtml,
    ICONS: ICONS,
    equipmentIcon: equipmentIcon,
    requestStatusBadge: requestStatusBadge,
    equipmentStatusBadge: equipmentStatusBadge,
    prototypeNotice: prototypeNotice,
    emptyState: emptyState,
    updateChrome: updateChrome,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer
  };
})(window);
