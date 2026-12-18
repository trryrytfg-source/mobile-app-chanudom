<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Bangkok');

/**
 * PHP Form Handler สำหรับรับข้อมูลคำขอยืมอุปกรณ์และบันทึกลง MySQL/MariaDB ด้วย PDO
 * ------------------------------------------------------------------------------------
 * หน้าที่หลัก:
 * 1. รับข้อมูลคำขอผ่าน POST ($_POST)
 * 2. ตรวจสอบความถูกต้องของข้อมูลฝั่ง Server (Server-side Validation)
 * 3. ตรวจสอบตัวตนผู้ยืมและยอดอุปกรณ์พร้อมให้ยืมจากฐานข้อมูลจริง
 * 4. บันทึกคำขอยืมใหม่ (INSERT) ด้วย PDO Transaction และ Prepared Statements
 * 5. แสดงผลลัพธ์อย่างปลอดภัยด้วย htmlspecialchars() ผ่านฟังก์ชัน e()
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/db-repository.php';

/**
 * ตรวจสอบความถูกต้องของข้อมูลฟอร์มฝั่ง Server ร่วมกับข้อมูลจริงในฐานข้อมูล
 *
 * @return array{data: array<string,mixed>, errors: array<int,string>}
 */
function validateBorrowRequestWithDb(PDO $pdo, array $post): array
{
    $errors = [];
    $todayIso = date('Y-m-d');

    $data = [
        'borrowerIdRaw'   => trim((string) ($post['borrowerId'] ?? '')),
        'equipmentIdRaw'  => trim((string) ($post['equipmentId'] ?? ($post['equipmentCode'] ?? ''))),
        'qtyRaw'          => trim((string) ($post['qty'] ?? '')),
        'purpose'         => trim((string) ($post['purpose'] ?? '')),
        'borrowDate'      => trim((string) ($post['borrowDate'] ?? '')),
        'dueDate'         => trim((string) ($post['dueDate'] ?? '')),
        'confirmedRaw'    => trim((string) ($post['confirmed'] ?? '')),
        'borrower'        => null,
        'equipment'       => null,
        'qty'             => 0,
        'confirmed'       => false,
    ];

    // 1. ตรวจสอบข้อมูลผู้ยืมในฐานข้อมูล (รองรับ user_id หรือ user_code; หากไม่ส่งมาให้ใช้บัญชีผู้ยืมทดสอบ USR-001 เฉพาะกรณีไม่ระบุในโหมดที่ยังไม่เปิด Login)
    $borrowerIdentifier = $data['borrowerIdRaw'] !== '' ? $data['borrowerIdRaw'] : 'USR-001';
    $borrower = findActiveUserByIdentifier($pdo, $borrowerIdentifier);
    if (!$borrower) {
        $errors[] = 'ไม่พบข้อมูลผู้ใช้งานที่เปิดใช้งานอยู่ในฐานข้อมูล';
    } else {
        $data['borrower'] = $borrower;
    }

    // 2. ตรวจสอบข้อมูลอุปกรณ์และยอดคงเหลือจริงจากฐานข้อมูล (ไม่เชื่อค่า availableQty ที่ส่งมาจากฟอร์ม)
    if ($data['equipmentIdRaw'] === '') {
        $errors[] = 'กรุณาเลือกอุปกรณ์ที่ต้องการยืม';
    } else {
        $equipment = findEquipmentAvailabilityByIdentifier($pdo, $data['equipmentIdRaw']);
        if (!$equipment) {
            $errors[] = 'ไม่พบข้อมูลอุปกรณ์ที่ระบุในฐานข้อมูล';
        } elseif ((int) $equipment['is_active'] !== 1 || $equipment['status'] !== 'available') {
            $errors[] = 'อุปกรณ์ "' . (string) $equipment['equipment_name'] . '" ไม่อยู่ในสถานะพร้อมให้ยืม (' . mapEquipmentStatusThai((string) $equipment['status']) . ')';
        } elseif ((int) $equipment['available_qty'] < 1) {
            $errors[] = 'อุปกรณ์ "' . (string) $equipment['equipment_name'] . '" ไม่มีจำนวนคงเหลือพร้อมให้ยืมในขณะนี้';
        } else {
            $data['equipment'] = $equipment;
        }
    }

    // 3. ตรวจสอบจำนวนที่ขอยืม
    $qty = filter_var($data['qtyRaw'], FILTER_VALIDATE_INT);
    if ($data['qtyRaw'] === '' || $qty === false || $qty < 1) {
        $errors[] = 'จำนวนที่ต้องการยืมต้องเป็นตัวเลขจำนวนเต็มตั้งแต่ 1 ชิ้นขึ้นไป';
    } elseif ($data['equipment'] !== null && $qty > (int) $data['equipment']['available_qty']) {
        $errors[] = 'จำนวนที่ขอยืม (' . $qty . ' ชิ้น) เกินยอดพร้อมให้ยืมในฐานข้อมูล (' . (int) $data['equipment']['available_qty'] . ' ชิ้น)';
    }
    $data['qty'] = $qty !== false ? (int) $qty : 0;

    // 4. ตรวจสอบวัตถุประสงค์การใช้งาน
    $purposeLen = mb_strlen($data['purpose'], 'UTF-8');
    if ($data['purpose'] === '') {
        $errors[] = 'กรุณาระบุวัตถุประสงค์การใช้งาน';
    } elseif ($purposeLen < 5) {
        $errors[] = 'กรุณาระบุวัตถุประสงค์การใช้งานอย่างน้อย 5 ตัวอักษร';
    } elseif ($purposeLen > 500) {
        $errors[] = 'วัตถุประสงค์การใช้งานต้องไม่เกิน 500 ตัวอักษร';
    }

    // 5. ตรวจสอบวันที่ต้องการยืม และวันที่กำหนดคืนเทียบกับวันที่ปัจจุบันของเซิร์ฟเวอร์
    $borrowDateValid = isValidIsoDate($data['borrowDate']);
    $dueDateValid = isValidIsoDate($data['dueDate']);

    if (!$borrowDateValid) {
        $errors[] = 'รูปแบบวันที่ต้องการยืมไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)';
    } elseif ($data['borrowDate'] < $todayIso) {
        $errors[] = 'วันที่ต้องการยืมต้องไม่ย้อนหลังกว่าวันที่ปัจจุบัน (' . formatThaiDate($todayIso) . ')';
    }

    if (!$dueDateValid) {
        $errors[] = 'รูปแบบวันที่กำหนดคืนไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)';
    } elseif ($borrowDateValid && $data['dueDate'] < $data['borrowDate']) {
        $errors[] = 'วันที่กำหนดคืนต้องไม่อยู่ก่อนวันที่ต้องการยืม';
    }

    // 6. ตรวจสอบการติ๊กยืนยันตรวจสอบข้อมูล
    $confirmed = in_array(strtolower($data['confirmedRaw']), ['1', 'on', 'true'], true);
    if (!$confirmed) {
        $errors[] = 'กรุณายืนยันว่าได้ตรวจสอบข้อมูลและวันกำหนดคืนแล้ว';
    }
    $data['confirmed'] = $confirmed;

    return [
        'data'   => $data,
        'errors' => $errors,
    ];
}

// =========================================================================
// จุดเริ่มต้นการทำงานหลัก (Main Execution)
// =========================================================================
$requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$isPost = ($requestMethod === 'POST');
$errors = [];
$savedRequest = null;
$dbFatalError = '';

if ($isPost) {
    try {
        $pdo = getDbConnection();
        $validation = validateBorrowRequestWithDb($pdo, $_POST);
        $formData = $validation['data'];
        $errors = $validation['errors'];

        if (empty($errors)) {
            $savedRequest = createBorrowRequest($pdo, [
                'borrower_id'   => (int) $formData['borrower']['user_id'],
                'borrower_name' => (string) $formData['borrower']['full_name'],
                'borrower_role' => (string) $formData['borrower']['role'],
                'equipment_id'  => (int) $formData['equipment']['equipment_id'],
                'requested_qty' => (int) $formData['qty'],
                'purpose'       => (string) $formData['purpose'],
                'borrow_date'   => (string) $formData['borrowDate'],
                'due_date'      => (string) $formData['dueDate'],
            ]);
        } else {
            http_response_code(400);
        }
    } catch (RuntimeException $e) {
        $errors[] = $e->getMessage();
        http_response_code(400);
    } catch (Throwable $e) {
        $dbFatalError = 'ไม่สามารถบันทึกคำขอยืมลงฐานข้อมูลได้ในขณะนี้ กรุณาตรวจสอบการเชื่อมต่อ MySQL/MariaDB และลองใหม่อีกครั้ง';
        http_response_code(500);
    }
} else {
    http_response_code(405);
}

$submittedAt = date('d/m/Y H:i:s');
?>
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ผลการบันทึกคำขอยืม | ระบบยืม–คืนอุปกรณ์</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Orbitron:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../css/tokens.css" />
  <link rel="stylesheet" href="../css/base.css" />
  <link rel="stylesheet" href="../css/layout.css" />
  <link rel="stylesheet" href="../css/components.css" />
</head>
<body>
  <div class="prototype-banner" role="status" aria-live="polite">
    <div class="prototype-banner__inner">
      <span class="prototype-banner__badge">PHP + PDO</span>
      <span class="prototype-banner__text">
        ประมวลผลคำขอยืมด้วย Vanilla PHP และบันทึกข้อมูลลงฐานข้อมูล MySQL/MariaDB ผ่าน PDO Prepared Statements
      </span>
    </div>
  </div>

  <div class="app-shell app-shell--guest">
    <main class="main-content" style="max-width: 720px; width: 100%; margin: 24px auto;">
      <?php if (!$isPost): ?>
        <section class="card">
          <div class="alert alert--warning mb-4" role="alert">
            <div>
              <strong>ไม่พบการส่งข้อมูลแบบ POST:</strong>
              หน้านี้ใช้สำหรับรับข้อมูลจากแบบฟอร์มคำขอยืมอุปกรณ์เท่านั้น (Method ปัจจุบัน: <code><?= e($requestMethod) ?></code>)
            </div>
          </div>
          <h1 class="section-head__title mb-2">PHP Form Handler พร้อมใช้งาน</h1>
          <p class="text-sm text-secondary mb-4">
            กรุณากลับไปยังหน้าแบบฟอร์มของระบบ เพื่อเลือกอุปกรณ์ กรอกข้อมูล และส่งคำขอผ่าน <code>POST</code> มายังหน้านี้
          </p>
          <div class="btn-group">
            <a href="../index.php" class="btn btn--primary">กลับไปหน้าแรกของระบบ</a>
          </div>
        </section>

      <?php elseif ($dbFatalError !== ''): ?>
        <section class="card">
          <div class="alert alert--danger mb-4" role="alert">
            <div>
              <strong>เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล:</strong>
              <?= e($dbFatalError) ?>
            </div>
          </div>
          <div class="btn-group">
            <button type="button" onclick="history.back()" class="btn btn--outline">ย้อนกลับ</button>
            <a href="../index.php#/borrower/equipment" class="btn btn--primary">กลับหน้ารายการอุปกรณ์</a>
          </div>
        </section>

      <?php elseif (!empty($errors)): ?>
        <section class="card">
          <div class="alert alert--danger mb-4" role="alert">
            <div>
              <strong>ตรวจสอบข้อมูลไม่ผ่าน (Server-side Validation):</strong>
              พบข้อผิดพลาด <?= count($errors) ?> รายการ กรุณาตรวจสอบและแก้ไขข้อมูลก่อนส่งใหม่
            </div>
          </div>

          <h1 class="section-head__title mb-3">ไม่สามารถบันทึกคำขอยืมได้</h1>
          <ul class="kv-list mb-4">
            <?php foreach ($errors as $idx => $errorMsg): ?>
              <li class="kv-item">
                <span class="kv-item__label">ข้อผิดพลาดที่ <?= $idx + 1 ?></span>
                <span class="kv-item__val" style="color: var(--color-danger-text);"><?= e($errorMsg) ?></span>
              </li>
            <?php endforeach; ?>
          </ul>

          <div class="btn-group">
            <button type="button" onclick="history.back()" class="btn btn--outline">ย้อนกลับไปแก้ไข</button>
            <a href="../index.php#/borrower/equipment" class="btn btn--primary">เลือกอุปกรณ์ใหม่</a>
          </div>
        </section>

      <?php else: ?>
        <section class="card">
          <div class="alert alert--success mb-4" role="status">
            <div>
              <strong>บันทึกคำขอยืมลงฐานข้อมูลเรียบร้อยแล้ว:</strong>
              สร้างเลขที่คำขอ <strong><?= e($savedRequest['request_code'] ?? '') ?></strong> ในฐานข้อมูลจริงเรียบร้อย
              ขั้นตอนถัดไปรอเจ้าหน้าที่ดูแลอุปกรณ์พิจารณาอนุมัติและส่งมอบอุปกรณ์
            </div>
          </div>

          <div class="card__header">
            <div>
              <div class="text-xs text-muted">บันทึกเมื่อ: <?= e($submittedAt) ?></div>
              <h1 class="section-head__title">เลขที่คำขอ: <?= e($savedRequest['request_code'] ?? '') ?></h1>
            </div>
            <span class="status-badge status-badge--warning">
              <span><?= e(mapRequestStatusThai((string) ($savedRequest['status'] ?? 'pending'))) ?></span>
            </span>
          </div>

          <ul class="kv-list mb-4">
            <li class="kv-item">
              <span class="kv-item__label">ผู้ยืม</span>
              <span class="kv-item__val">
                <?= e($savedRequest['borrower_name'] ?? '') ?>
                <span class="text-xs text-muted">(<?= e($savedRequest['borrower_code'] ?? '') ?>)</span>
              </span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">หน่วยงาน / สาขา</span>
              <span class="kv-item__val"><?= e($savedRequest['borrower_department'] ?? '-') ?></span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">อุปกรณ์ที่ขอยืม</span>
              <span class="kv-item__val">
                <?= e($savedRequest['equipment_name'] ?? '') ?> (<?= e($savedRequest['equipment_code'] ?? '') ?>)
              </span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">จำนวนที่ขอยืม</span>
              <span class="kv-item__val"><?= e((string) ($savedRequest['requested_qty'] ?? 0)) ?> ชิ้น</span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">วัตถุประสงค์การใช้งาน</span>
              <span class="kv-item__val"><?= nl2br(e($savedRequest['purpose'] ?? '')) ?></span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">วันที่ส่งคำขอ</span>
              <span class="kv-item__val"><?= e(formatThaiDate((string) ($savedRequest['request_date'] ?? ''))) ?></span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">วันที่ต้องการยืม</span>
              <span class="kv-item__val">
                <?= e(formatThaiDate((string) ($savedRequest['borrow_date'] ?? ''))) ?>
                <span class="text-xs text-muted">(<?= e($savedRequest['borrow_date'] ?? '') ?>)</span>
              </span>
            </li>
            <li class="kv-item">
              <span class="kv-item__label">วันที่กำหนดคืน</span>
              <span class="kv-item__val">
                <?= e(formatThaiDate((string) ($savedRequest['due_date'] ?? ''))) ?>
                <span class="text-xs text-muted">(<?= e($savedRequest['due_date'] ?? '') ?>)</span>
              </span>
            </li>
          </ul>

          <div class="btn-group">
            <a href="../index.php#/borrower/my-requests" class="btn btn--primary">ดูรายการคำขอของฉัน</a>
            <a href="../index.php#/borrower/equipment" class="btn btn--outline">ค้นหาอุปกรณ์เพิ่ม</a>
            <a href="../index.php#/borrower/home" class="btn btn--ghost">กลับหน้าหลัก</a>
          </div>
        </section>
      <?php endif; ?>
    </main>
  </div>
</body>
</html>
