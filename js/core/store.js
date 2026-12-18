(function (global) {
  'use strict';

  var App = (global.ChanudomApp = global.ChanudomApp || {});

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  var DEMO_USER_KEY = 'chanudom_demo_user_code';

  var state = {
    dbMode: false,
    hasSimulatedMutation: false,
    referenceToday: '2026-11-12',
    currentUser: null,
    categories: [],
    users: [],
    equipment: [],
    requests: [],
    notifications: [],
    auditLogs: [],
    systemSettings: {},
    lastDbSnapshot: null,
    draftRequest: null,
    lastSimulatedResult: null,
    nextRequestSeq: 26,
    nextEquipSeq: 8,
    nextLogSeq: 105
  };

  function getSavedDemoUserCode() {
    try {
      return global.sessionStorage ? global.sessionStorage.getItem(DEMO_USER_KEY) : null;
    } catch (e) {
      return null;
    }
  }

  function setSavedDemoUserCode(code) {
    try {
      if (!global.sessionStorage) return;
      if (code) global.sessionStorage.setItem(DEMO_USER_KEY, code);
      else global.sessionStorage.removeItem(DEMO_USER_KEY);
    } catch (e) {
      /* ignore storage access errors */
    }
  }

  function restoreCurrentUser(preferredCode) {
    var code = preferredCode || getSavedDemoUserCode();
    if (!code) return;
    var found = state.users.find(function (u) {
      return u.id === code && u.active;
    });
    state.currentUser = found ? deepClone(found) : null;
  }

  function applyDataPayload(payload, isLiveDb) {
    var data = deepClone(payload || {});
    var prevUserCode = state.currentUser ? state.currentUser.id : getSavedDemoUserCode();

    state.dbMode = !!isLiveDb;
    state.hasSimulatedMutation = false;
    state.referenceToday = data.referenceToday || '2026-11-12';
    state.categories = data.categories || [];
    state.users = data.users || [];
    state.equipment = data.equipment || [];
    state.requests = data.requests || [];
    state.notifications = data.notifications || [];
    state.auditLogs = data.auditLogs || [];
    state.systemSettings = data.systemSettings || {};
    state.lastDbSnapshot = isLiveDb ? deepClone(data) : null;
    state.draftRequest = null;
    state.lastSimulatedResult = null;
    state.nextRequestSeq = state.requests.length + 26;
    state.nextEquipSeq = state.equipment.length + 1;
    state.nextLogSeq = state.auditLogs.length + 101;

    restoreCurrentUser(prevUserCode);
  }

  function initData() {
    if (global.__CHANUDOM_DB_DATA__ && global.__CHANUDOM_DB_DATA__.dbConnected) {
      applyDataPayload(global.__CHANUDOM_DB_DATA__, true);
      return;
    }
    if (App.MockSeed) {
      applyDataPayload(App.MockSeed, false);
    }
  }

  initData();

  function formatThaiDate(isoDate) {
    if (!isoDate) return '-';
    var parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    var months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    var yearBE = parseInt(parts[0], 10) + 543;
    var monthIdx = parseInt(parts[1], 10) - 1;
    var day = parseInt(parts[2], 10);
    return day + ' ' + (months[monthIdx] || parts[1]) + ' ' + yearBE;
  }

  function nowThaiStamp() {
    var d = new Date();
    var months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + (d.getFullYear() + 543) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' น.';
  }

  function computeEquipmentStats(eq) {
    if (state.dbMode && !state.hasSimulatedMutation && typeof eq.availableQty === 'number') {
      return {
        availableQty: eq.availableQty,
        reservedQty: eq.reservedQty || 0,
        issuedQty: eq.issuedQty || 0,
        derivedStatus: eq.derivedStatus || eq.status
      };
    }

    var reserved = 0;
    var activeIssued = 0;

    state.requests.forEach(function (req) {
      if (req.equipmentId !== eq.id) return;
      if (req.status === 'อนุมัติ') {
        reserved += req.approvedQty || req.requestedQty;
      } else if (req.status === 'กำลังยืม' || req.status === 'คืนบางส่วน' || req.status === 'เกินกำหนด') {
        activeIssued += Math.max(0, req.issuedQty - req.returnedQty);
      }
    });

    var blocked = (eq.maintenanceQty || 0) + (eq.damagedQty || 0) + reserved + activeIssued;
    var isDisabled = !eq.active || eq.status === 'งดให้บริการ' || eq.status === 'อยู่ระหว่างซ่อมบำรุง' || eq.status === 'ชำรุด';
    var available = isDisabled ? 0 : Math.max(0, eq.totalQty - blocked);

    var derivedStatus = eq.status;
    if (!eq.active || eq.status === 'งดให้บริการ') {
      derivedStatus = 'งดให้บริการ';
    } else if (eq.totalQty > 0 && eq.maintenanceQty >= eq.totalQty) {
      derivedStatus = 'อยู่ระหว่างซ่อมบำรุง';
    } else if (eq.totalQty > 0 && eq.damagedQty >= eq.totalQty) {
      derivedStatus = 'ชำรุด';
    } else if (available === 0 && activeIssued > 0) {
      derivedStatus = 'ถูกยืม';
    } else if (available > 0) {
      derivedStatus = 'พร้อมให้ยืม';
    }

    return {
      availableQty: available,
      reservedQty: reserved,
      issuedQty: activeIssued,
      derivedStatus: derivedStatus
    };
  }

  function getEquipmentList() {
    return state.equipment.map(function (eq) {
      var stats = computeEquipmentStats(eq);
      return Object.assign({}, eq, stats);
    });
  }

  function getEquipmentById(id) {
    var list = getEquipmentList();
    return list.find(function (item) { return item.id === id; }) || null;
  }

  function getDaysDiff(fromIso, toIso) {
    var a = new Date(fromIso + 'T00:00:00');
    var b = new Date(toIso + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }

  function isNearDue(req) {
    if (req.status !== 'กำลังยืม' && req.status !== 'คืนบางส่วน') return false;
    var diff = getDaysDiff(state.referenceToday, req.dueDate);
    return diff >= 0 && diff <= (state.systemSettings.nearDueAlertDays || 1);
  }

  function getOverdueDays(req) {
    if (req.status !== 'เกินกำหนด') return 0;
    return Math.max(1, getDaysDiff(req.dueDate, state.referenceToday));
  }

  function appendAuditLog(action, target, detail) {
    if (!state.currentUser) return;
    var id = 'LOG-' + state.nextLogSeq++;
    state.auditLogs.unshift({
      id: id,
      actorName: state.currentUser.name,
      actorRole: state.currentUser.roleLabel,
      action: action + ' (จำลอง)',
      target: target,
      detail: detail,
      timestamp: nowThaiStamp()
    });
  }

  function pushNotification(targetRole, userId, title, message, relatedRequestId, severity) {
    state.notifications.unshift({
      id: 'NTF-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      targetRole: targetRole,
      userId: userId,
      title: title + ' (จำลอง)',
      message: message,
      createdAt: nowThaiStamp(),
      read: false,
      relatedRequestId: relatedRequestId || '',
      severity: severity || 'info'
    });
  }

  App.Store = {
    getState: function () { return state; },
    isDbMode: function () { return state.dbMode; },
    getTodayIso: function () { return state.referenceToday; },
    formatThaiDate: formatThaiDate,
    isNearDue: isNearDue,
    getOverdueDays: getOverdueDays,
    getEquipmentList: getEquipmentList,
    getEquipmentById: getEquipmentById,

    loadFromApi: function (done) {
      if (typeof global.fetch !== 'function') {
        if (done) done(false);
        return;
      }
      global.fetch('php/api/bootstrap.php', { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (payload) {
          if (payload && payload.dbConnected) {
            applyDataPayload(payload, true);
            if (done) done(true);
          } else {
            if (done) done(false);
          }
        })
        .catch(function () {
          if (done) done(false);
        });
    },

    reloadFromServer: function (done) {
      this.loadFromApi(done);
    },

    login: function (username, password) {
      var u = state.users.find(function (item) {
        if (item.username.toLowerCase() !== String(username).trim().toLowerCase()) return false;
        if (state.dbMode) return true;
        return item.password === password;
      });
      if (!u) return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
      if (!u.active) return { ok: false, error: 'บัญชีผู้ใช้นี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' };
      state.currentUser = deepClone(u);
      setSavedDemoUserCode(u.id);
      return { ok: true, user: state.currentUser };
    },

    switchDemoRole: function (role) {
      var target = state.users.find(function (u) { return u.role === role && u.active; });
      if (target) {
        state.currentUser = deepClone(target);
        setSavedDemoUserCode(target.id);
        state.draftRequest = null;
      }
      return state.currentUser;
    },

    logout: function () {
      state.currentUser = null;
      setSavedDemoUserCode(null);
      state.draftRequest = null;
      state.lastSimulatedResult = null;
    },

    resetDemo: function () {
      var activeRole = state.currentUser ? state.currentUser.role : null;
      if (state.dbMode && state.lastDbSnapshot) {
        applyDataPayload(state.lastDbSnapshot, true);
      } else {
        initData();
      }
      if (activeRole) {
        var target = state.users.find(function (u) { return u.role === activeRole; });
        if (target) {
          state.currentUser = deepClone(target);
          setSavedDemoUserCode(target.id);
        }
      }
    },

    getVisibleRequests: function () {
      if (!state.currentUser) return [];
      if (state.currentUser.role === 'borrower') {
        return state.requests.filter(function (r) { return r.borrowerId === state.currentUser.id; });
      }
      return state.requests.slice();
    },

    getRequestById: function (id) {
      var req = state.requests.find(function (r) { return r.id === id; }) || null;
      if (!req || !state.currentUser) return null;
      if (state.currentUser.role === 'borrower' && req.borrowerId !== state.currentUser.id) return null;
      return req;
    },

    getNotificationsForCurrentUser: function () {
      if (!state.currentUser) return [];
      return state.notifications.filter(function (n) {
        if (state.currentUser.role === 'borrower') return n.userId === state.currentUser.id;
        return n.targetRole === state.currentUser.role;
      });
    },

    getUnreadNotificationCount: function () {
      return this.getNotificationsForCurrentUser().filter(function (n) { return !n.read; }).length;
    },

    markNotificationRead: function (id) {
      var n = state.notifications.find(function (item) { return item.id === id; });
      if (n) n.read = true;
    },

    setDraftRequest: function (draft) {
      state.draftRequest = draft;
    },

    /* Simulated Prototype Actions (Never claim persistent backend storage) */
    simulateSubmitRequest: function () {
      state.hasSimulatedMutation = true;
      if (!state.draftRequest || !state.currentUser) return { ok: false, error: 'ไม่พบข้อมูลคำขอสำหรับจำลอง' };
      var eq = getEquipmentById(state.draftRequest.equipmentId);
      if (!eq || state.draftRequest.qty > eq.availableQty) {
        return { ok: false, error: 'จำนวนอุปกรณ์พร้อมให้ยืมไม่เพียงพอในขณะนี้ กรุณาตรวจสอบอีกครั้ง' };
      }

      var seq = String(state.nextRequestSeq++);
      while (seq.length < 5) seq = '0' + seq;
      var reqId = 'BR-' + seq;

      var newReq = {
        id: reqId,
        borrowerId: state.currentUser.id,
        borrowerName: state.currentUser.name,
        borrowerDepartment: state.currentUser.department,
        equipmentId: eq.id,
        equipmentCode: eq.code,
        equipmentName: eq.name,
        requestedQty: state.draftRequest.qty,
        approvedQty: 0,
        issuedQty: 0,
        returnedQty: 0,
        damagedReturnQty: 0,
        purpose: state.draftRequest.purpose,
        requestDate: state.referenceToday,
        borrowDate: state.draftRequest.borrowDate,
        dueDate: state.draftRequest.dueDate,
        status: 'รอพิจารณา',
        rejectReason: '',
        issueDateTime: '',
        conditionBefore: '',
        issueNote: '',
        returnHistory: [],
        isSimulated: true
      };

      state.requests.unshift(newReq);
      state.lastSimulatedResult = newReq;
      state.draftRequest = null;

      pushNotification('staff', 'USR-003', 'คำขอใหม่รอพิจารณา', currentUserName() + ' ยื่นคำขอ ' + reqId + ' (' + eq.name + ' ' + newReq.requestedQty + ' ชิ้น)', reqId, 'info');
      appendAuditLog('สร้างคำขอยืม', reqId, 'จำลองการส่งคำขอ ' + eq.name + ' จำนวน ' + newReq.requestedQty);
      return { ok: true, request: newReq };
    },

    simulateCancelRequest: function (reqId) {
      var req = this.getRequestById(reqId);
      if (!req) return { ok: false, error: 'ไม่พบคำขอที่ต้องการยกเลิก' };
      if (req.status !== 'รอพิจารณา') {
        return { ok: false, error: 'สามารถยกเลิกได้เฉพาะคำขอที่อยู่ในสถานะ "รอพิจารณา" เท่านั้น' };
      }
      req.status = 'ยกเลิก';
      appendAuditLog('ยกเลิกคำขอ', req.id, 'ผู้ยืมยกเลิกคำขอในโหมดจำลอง');
      return { ok: true, request: req };
    },

    simulateApproveRequest: function (reqId) {
      var req = state.requests.find(function (r) { return r.id === reqId; });
      if (!req || req.status !== 'รอพิจารณา') return { ok: false, error: 'คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา' };
      var eq = getEquipmentById(req.equipmentId);
      if (!eq || req.requestedQty > eq.availableQty) {
        return { ok: false, error: 'จำนวนพร้อมให้ยืมปัจจุบัน (' + (eq ? eq.availableQty : 0) + ') น้อยกว่าจำนวนที่ขอ (' + req.requestedQty + ') ไม่สามารถอนุมัติได้' };
      }
      req.status = 'อนุมัติ';
      req.approvedQty = req.requestedQty;
      pushNotification('borrower', req.borrowerId, 'ผลการอนุมัติคำขอ', 'คำขอ ' + req.id + ' ได้รับอนุมัติแล้ว (รอติดต่อรับอุปกรณ์)', req.id, 'success');
      appendAuditLog('อนุมัติคำขอ', req.id, 'อนุมัติ ' + req.equipmentName + ' จำนวน ' + req.approvedQty + ' (กันยอดรอส่งมอบ)');
      return { ok: true, request: req };
    },

    simulateRejectRequest: function (reqId, reason) {
      var req = state.requests.find(function (r) { return r.id === reqId; });
      if (!req || req.status !== 'รอพิจารณา') return { ok: false, error: 'คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา' };
      req.status = 'ไม่อนุมัติ';
      req.rejectReason = reason;
      pushNotification('borrower', req.borrowerId, 'คำขอไม่อนุมัติ', 'คำขอ ' + req.id + ' ไม่ได้รับอนุมัติ: ' + reason, req.id, 'danger');
      appendAuditLog('ปฏิเสธคำขอ', req.id, 'เหตุผล: ' + reason);
      return { ok: true, request: req };
    },

    simulateIssueEquipment: function (reqId, payload) {
      var req = state.requests.find(function (r) { return r.id === reqId; });
      if (!req || req.status !== 'อนุมัติ') return { ok: false, error: 'คำขอนี้ยังไม่ได้รับอนุมัติหรือถูกจ่ายแล้ว' };
      if (payload.qty < 1 || payload.qty > req.approvedQty) {
        return { ok: false, error: 'จำนวนที่จ่ายจริงต้องอยู่ระหว่าง 1 ถึง ' + req.approvedQty };
      }
      req.status = 'กำลังยืม';
      req.issuedQty = payload.qty;
      req.issueDateTime = payload.dateTime;
      req.conditionBefore = payload.condition;
      req.issueNote = payload.note || '';
      pushNotification('borrower', req.borrowerId, 'บันทึกการจ่ายอุปกรณ์แล้ว', 'รับอุปกรณ์ตามคำขอ ' + req.id + ' แล้ว กำหนดคืน ' + formatThaiDate(req.dueDate), req.id, 'info');
      appendAuditLog('บันทึกการจ่ายอุปกรณ์', req.id, 'จ่ายจริง ' + payload.qty + ' ชิ้น สภาพก่อนยืม: ' + payload.condition);
      return { ok: true, request: req };
    },

    simulateReturnEquipment: function (reqId, payload) {
      var req = state.requests.find(function (r) { return r.id === reqId; });
      if (!req || (req.status !== 'กำลังยืม' && req.status !== 'คืนบางส่วน' && req.status !== 'เกินกำหนด')) {
        return { ok: false, error: 'รายการนี้ไม่สามารถบันทึกรับคืนซ้ำได้' };
      }
      var remaining = req.issuedQty - req.returnedQty;
      if (payload.qty < 1 || payload.qty > remaining) {
        return { ok: false, error: 'จำนวนที่รับคืนครั้งนี้ต้องอยู่ระหว่าง 1 ถึง ' + remaining };
      }

      req.returnedQty += payload.qty;
      if (payload.condition === 'ชำรุด') {
        req.damagedReturnQty = (req.damagedReturnQty || 0) + payload.qty;
        var eq = state.equipment.find(function (e) { return e.id === req.equipmentId; });
        if (eq) {
          eq.damagedQty = (eq.damagedQty || 0) + payload.qty;
          eq.condition = 'พบรายการชำรุด ' + eq.damagedQty + ' ชิ้น (รอตรวจสอบ/ซ่อม)';
        }
      }

      req.returnHistory.push({
        dateTime: payload.dateTime,
        qty: payload.qty,
        condition: payload.condition,
        note: payload.note || '-',
        staffName: state.currentUser ? state.currentUser.name : 'เจ้าหน้าที่'
      });

      if (req.returnedQty < req.issuedQty) {
        req.status = 'คืนบางส่วน';
      } else {
        req.status = 'คืนแล้ว';
      }

      appendAuditLog('บันทึกรับคืน', req.id, 'คืน ' + payload.qty + ' ชิ้น (' + payload.condition + ') สถานะเป็น ' + req.status);
      return { ok: true, request: req };
    },

    simulateSaveEquipment: function (payload, editId) {
      var cat = state.categories.find(function (c) { return c.id === payload.categoryId; });
      if (editId) {
        var existing = state.equipment.find(function (e) { return e.id === editId; });
        if (!existing) return { ok: false, error: 'ไม่พบข้อมูลอุปกรณ์' };
        existing.code = payload.code;
        existing.name = payload.name;
        existing.categoryId = payload.categoryId;
        existing.categoryName = cat ? cat.name : existing.categoryName;
        existing.totalQty = payload.totalQty;
        existing.location = payload.location;
        existing.status = payload.status;
        existing.condition = payload.condition;
        existing.description = payload.description;
        existing.active = payload.status !== 'งดให้บริการ';
        appendAuditLog('แก้ไขข้อมูลอุปกรณ์', existing.code, 'ปรับปรุงข้อมูล ' + existing.name);
        return { ok: true, equipment: existing };
      }

      var newId = 'EQ-' + String(state.nextEquipSeq++).padStart(3, '0');
      var created = {
        id: newId,
        code: payload.code,
        name: payload.name,
        categoryId: payload.categoryId,
        categoryName: cat ? cat.name : '-',
        totalQty: payload.totalQty,
        maintenanceQty: payload.status === 'อยู่ระหว่างซ่อมบำรุง' ? payload.totalQty : 0,
        damagedQty: payload.status === 'ชำรุด' ? payload.totalQty : 0,
        location: payload.location,
        condition: payload.condition,
        status: payload.status,
        active: payload.status !== 'งดให้บริการ',
        iconType: 'tool',
        description: payload.description || '-'
      };
      state.equipment.unshift(created);
      appendAuditLog('เพิ่มอุปกรณ์ใหม่', created.code, 'เพิ่ม ' + created.name + ' จำนวน ' + created.totalQty);
      return { ok: true, equipment: created };
    },

    simulateToggleEquipmentActive: function (equipId) {
      var eq = getEquipmentById(equipId);
      if (!eq) return { ok: false, error: 'ไม่พบอุปกรณ์' };
      if (eq.active && (eq.issuedQty > 0 || eq.reservedQty > 0)) {
        return {
          ok: false,
          error: 'ไม่สามารถปิดใช้งานได้ เนื่องจากมีรายการยืมค้างอยู่ ' + eq.issuedQty + ' ชิ้น และรออนุมัติส่งมอบ ' + eq.reservedQty + ' ชิ้น'
        };
      }
      var raw = state.equipment.find(function (e) { return e.id === equipId; });
      raw.active = !raw.active;
      raw.status = raw.active ? 'พร้อมให้ยืม' : 'งดให้บริการ';
      appendAuditLog(raw.active ? 'เปิดใช้งานอุปกรณ์' : 'ปิดใช้งานอุปกรณ์', raw.code, raw.name + ' (' + raw.status + ')');
      return { ok: true, equipment: raw };
    },

    simulateUpdateUserRole: function (userId, newRole, newActive) {
      var u = state.users.find(function (item) { return item.id === userId; });
      if (!u) return { ok: false, error: 'ไม่พบผู้ใช้งาน' };
      var roleLabels = {
        borrower: 'ผู้ยืม',
        staff: 'เจ้าหน้าที่ดูแลอุปกรณ์',
        admin: 'ผู้ดูแลระบบ'
      };
      u.role = newRole;
      u.roleLabel = roleLabels[newRole] || 'ผู้ยืม';
      u.active = newActive;
      appendAuditLog('ปรับปรุงสิทธิ์ผู้ใช้', u.username, 'บทบาท: ' + u.roleLabel + ', สถานะ: ' + (u.active ? 'ใช้งาน' : 'ระงับ'));
      return { ok: true, user: u };
    }
  };

  function currentUserName() {
    return state.currentUser ? state.currentUser.name : 'ผู้ใช้งาน';
  }
})(window);
