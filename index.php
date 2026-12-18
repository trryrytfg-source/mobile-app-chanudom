<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Bangkok');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/php/db-repository.php';

$dbData = null;
$dbError = '';

try {
    $pdo = getDbConnection();
    $dbData = fetchAppBootstrapData($pdo);
} catch (Throwable $e) {
    $dbError = 'ไม่สามารถเชื่อมต่อฐานข้อมูล MySQL/MariaDB ได้ในขณะนี้ กรุณาตรวจสอบว่าเปิดบริการ MySQL ใน XAMPP และนำเข้าไฟล์ schema.sql แล้ว';
}

$orgName = $dbData['systemSettings']['orgName'] ?? 'ศูนย์บริการครุภัณฑ์และโสตฯ';
$jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE;
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="description" content="ระบบยืม–คืนอุปกรณ์ (Equipment Borrowing and Returning System) เชื่อมต่อ MySQL/MariaDB ด้วย Vanilla PHP และ PDO แบบ Mobile-first Responsive" />
  <title>ระบบยืม–คืนอุปกรณ์ | <?= e($orgName) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Orbitron:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/tokens.css" />
  <link rel="stylesheet" href="css/base.css" />
  <link rel="stylesheet" href="css/layout.css" />
  <link rel="stylesheet" href="css/components.css" />
</head>
<body>
  <a class="skip-link" href="#main-content">ข้ามไปยังเนื้อหาหลัก</a>

  <!-- Database Connection Status Banner -->
  <div class="prototype-banner" role="status" aria-live="polite">
    <div class="prototype-banner__inner">
      <span class="prototype-banner__badge"><?= $dbData !== null ? 'LIVE DB (PDO)' : 'DB ERROR' ?></span>
      <span class="prototype-banner__text">
        <?php if ($dbData !== null): ?>
          เชื่อมต่อ MySQL/MariaDB ด้วย PDO แล้ว — รายการอุปกรณ์และคำขอเรียกจากฐานข้อมูลจริง พร้อมบันทึกคำขอยืมลงฐานข้อมูล (ยังไม่เปิดใช้ Login/Update/Delete)
        <?php else: ?>
          <?= e($dbError) ?>
        <?php endif; ?>
      </span>
      <div class="prototype-banner__actions" id="demo-role-switcher" hidden>
        <label for="quick-role-select" class="sr-only">สลับบทบาททดสอบ</label>
        <select id="quick-role-select" class="prototype-banner__select" aria-label="สลับบทบาททดสอบ">
          <option value="borrower">ทดสอบ: ผู้ยืม (นักศึกษา)</option>
          <option value="staff">ทดสอบ: เจ้าหน้าที่ดูแลอุปกรณ์</option>
          <option value="admin">ทดสอบ: ผู้ดูแลระบบ</option>
        </select>
        <button type="button" id="btn-reset-demo" class="prototype-banner__reset" title="ดึงข้อมูลล่าสุดจากฐานข้อมูล">
          รีโหลดข้อมูลล่าสุด
        </button>
      </div>
    </div>
  </div>

  <?php if ($dbData === null): ?>
    <div class="app-shell app-shell--guest">
      <main id="main-content" class="main-content" style="max-width: 720px; width: 100%; margin: 24px auto;">
        <section class="card">
          <div class="alert alert--danger mb-4" role="alert">
            <div>
              <strong>เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล:</strong>
              <?= e($dbError) ?>
            </div>
          </div>
          <h1 class="section-head__title mb-2">ไม่พบการเชื่อมต่อ MySQL/MariaDB</h1>
          <p class="text-sm text-secondary mb-4">
            กรุณาตรวจสอบการตั้งค่าใน <code>config/database.php</code> และตรวจสอบว่าฐานข้อมูล <code>chanudom_equipment_db</code> ถูกสร้างและนำเข้าข้อมูลจาก <code>schema.sql</code> แล้ว
          </p>
          <div class="btn-group">
            <a href="index.php" class="btn btn--primary">ลองเชื่อมต่อใหม่อีกครั้ง</a>
          </div>
        </section>
      </main>
    </div>
  <?php else: ?>
    <!-- App Shell -->
    <div id="app-shell" class="app-shell app-shell--guest">
      <!-- Top Header -->
      <header id="app-header" class="app-header" hidden>
        <div class="app-header__left">
          <button type="button" id="btn-back" class="icon-btn app-header__back" aria-label="ย้อนกลับ" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button type="button" id="btn-menu-toggle" class="icon-btn app-header__menu-btn" aria-label="เปิดเมนู" aria-expanded="false" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
          <div class="app-header__brand">
            <span class="app-header__title" id="header-page-title">ระบบยืม–คืนอุปกรณ์</span>
            <span class="app-header__subtitle" id="header-user-meta"></span>
          </div>
        </div>
        <div class="app-header__right">
          <button type="button" id="btn-header-notify" class="icon-btn notify-btn" aria-label="การแจ้งเตือน">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span class="notify-btn__badge" id="header-notify-count" hidden>0</span>
          </button>
        </div>
      </header>

      <!-- Desktop / Drawer Sidebar Navigation -->
      <aside id="app-sidebar" class="app-sidebar" aria-label="เมนูนำทางหลัก" hidden>
        <div class="app-sidebar__brand">
          <div class="brand-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 7l8-4 8 4-8 4-8-4zm0 5l8 4 8-4m-16 5l8 4 8-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </div>
          <div>
            <div class="brand-name">ระบบยืม–คืนอุปกรณ์</div>
            <div class="brand-org"><?= e($orgName) ?></div>
          </div>
        </div>
        <div id="sidebar-user-card" class="sidebar-user-card"></div>
        <nav id="sidebar-nav" class="sidebar-nav"></nav>
        <div class="app-sidebar__footer">
          <button type="button" id="btn-sidebar-logout" class="btn btn--outline btn--full btn--sm">
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <div id="sidebar-backdrop" class="sidebar-backdrop" hidden></div>

      <!-- Main View Container -->
      <main id="main-content" class="main-content" tabindex="-1"></main>

      <!-- Mobile Bottom Navigation -->
      <nav id="bottom-nav" class="bottom-nav" aria-label="เมนูหลักบนมือถือ" hidden></nav>
    </div>

    <!-- Modal Container -->
    <div id="modal-root" class="modal-root" hidden role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-backdrop" data-modal-close></div>
      <div class="modal-dialog" role="document">
        <div class="modal-header">
          <h2 id="modal-title" class="modal-title"></h2>
          <button type="button" class="icon-btn" data-modal-close aria-label="ปิดหน้าต่าง">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div id="modal-body" class="modal-body"></div>
        <div id="modal-footer" class="modal-footer"></div>
      </div>
    </div>

    <!-- Toast Container -->
    <div id="toast-container" class="toast-container" aria-live="polite" aria-atomic="true"></div>

    <script>
      window.__CHANUDOM_DB_DATA__ = <?= json_encode($dbData, $jsonFlags) ?>;
    </script>
    <script defer src="js/core/store.js"></script>
    <script defer src="js/core/validator.js"></script>
    <script defer src="js/core/router.js"></script>
    <script defer src="js/components/modal.js"></script>
    <script defer src="js/components/layout-ui.js"></script>
    <script defer src="js/views/auth.view.js"></script>
    <script defer src="js/views/borrower.view.js"></script>
    <script defer src="js/views/staff.view.js"></script>
    <script defer src="js/views/admin.view.js"></script>
    <script defer src="js/app.js"></script>
  <?php endif; ?>
</body>
</html>
