<?php
declare(strict_types=1);

/**
 * ฟังก์ชันกลางสำหรับเชื่อมต่อและจัดการข้อมูลกับ MySQL/MariaDB ด้วย PDO Prepared Statements
 * ------------------------------------------------------------------------------------
 * ขอบเขตสัปดาห์นี้:
 * - เฉพาะการอ่านข้อมูล (SELECT) และการสร้างคำขอยืมใหม่ (INSERT)
 * - ยังไม่พัฒนา Login/Authentication และยังไม่พัฒนาคำสั่ง UPDATE/DELETE
 */

/**
 * ป้องกัน XSS (Cross-Site Scripting) ด้วยการ Escape อักขระพิเศษก่อนแสดงผลใน HTML
 */
function e(mixed $value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES, 'UTF-8');
}

/**
 * ตรวจสอบรูปแบบวันที่ ISO (YYYY-MM-DD) ที่ถูกต้องตามปฏิทินจริง
 */
function isValidIsoDate(string $value): bool
{
    if ($value === '') {
        return false;
    }
    $dt = DateTime::createFromFormat('Y-m-d', $value);
    return $dt !== false && $dt->format('Y-m-d') === $value;
}

/**
 * แปลงวันที่รูปแบบ ISO (YYYY-MM-DD) เป็นวันที่ภาษาไทย (พ.ศ.)
 */
function formatThaiDate(?string $isoDate): string
{
    if ($isoDate === null || $isoDate === '') {
        return '-';
    }

    $dateObj = DateTime::createFromFormat('Y-m-d', $isoDate);
    if (!$dateObj || $dateObj->format('Y-m-d') !== $isoDate) {
        return $isoDate;
    }

    $thaiMonths = [
        1 => 'ม.ค.', 2 => 'ก.พ.', 3 => 'มี.ค.', 4 => 'เม.ย.',
        5 => 'พ.ค.', 6 => 'มิ.ย.', 7 => 'ก.ค.', 8 => 'ส.ค.',
        9 => 'ก.ย.', 10 => 'ต.ค.', 11 => 'พ.ย.', 12 => 'ธ.ค.',
    ];

    $day = (int) $dateObj->format('j');
    $month = (int) $dateObj->format('n');
    $yearBE = (int) $dateObj->format('Y') + 543;

    return $day . ' ' . ($thaiMonths[$month] ?? $dateObj->format('m')) . ' ' . $yearBE;
}

/**
 * แปลงวันเวลา MySQL (YYYY-MM-DD HH:MM:SS) เป็นรูปแบบไทย
 */
function formatThaiDateTime(?string $dateTime): string
{
    if ($dateTime === null || $dateTime === '') {
        return '';
    }

    $dt = DateTime::createFromFormat('Y-m-d H:i:s', $dateTime)
        ?: DateTime::createFromFormat('Y-m-d H:i', $dateTime);

    if (!$dt) {
        return $dateTime;
    }

    $thaiMonths = [
        1 => 'ม.ค.', 2 => 'ก.พ.', 3 => 'มี.ค.', 4 => 'เม.ย.',
        5 => 'พ.ค.', 6 => 'มิ.ย.', 7 => 'ก.ค.', 8 => 'ส.ค.',
        9 => 'ก.ย.', 10 => 'ต.ค.', 11 => 'พ.ย.', 12 => 'ธ.ค.',
    ];

    $day = (int) $dt->format('j');
    $month = (int) $dt->format('n');
    $yearBE = (int) $dt->format('Y') + 543;

    return sprintf('%02d %s %d %s น.', $day, $thaiMonths[$month] ?? $dt->format('m'), $yearBE, $dt->format('H:i'));
}

function mapRoleThai(string $role): string
{
    return match ($role) {
        'borrower' => 'ผู้ยืม',
        'staff'    => 'เจ้าหน้าที่ดูแลอุปกรณ์',
        'admin'    => 'ผู้ดูแลระบบ',
        default    => 'ผู้ใช้งาน',
    };
}

function mapEquipmentStatusThai(string $status): string
{
    return match ($status) {
        'available'   => 'พร้อมให้ยืม',
        'borrowed'    => 'ถูกยืม',
        'maintenance' => 'อยู่ระหว่างซ่อมบำรุง',
        'damaged'     => 'ชำรุด',
        'disabled'    => 'งดให้บริการ',
        default       => $status,
    };
}

function mapRequestStatusThai(string $status): string
{
    return match ($status) {
        'pending'          => 'รอพิจารณา',
        'approved'         => 'อนุมัติ',
        'rejected'         => 'ไม่อนุมัติ',
        'cancelled'        => 'ยกเลิก',
        'borrowing'        => 'กำลังยืม',
        'partial_returned' => 'คืนบางส่วน',
        'returned'         => 'คืนแล้ว',
        'overdue'          => 'เกินกำหนด',
        default            => $status,
    };
}

function mapConditionAfterThai(string $condition): string
{
    return match ($condition) {
        'normal'  => 'ปกติ',
        'damaged' => 'ชำรุด',
        'lost'    => 'สูญหาย',
        default   => $condition,
    };
}

function mapAuditActionThai(string $action): string
{
    return match ($action) {
        'CREATE_REQUEST'    => 'สร้างคำขอยืม',
        'APPROVE_REQUEST'   => 'อนุมัติคำขอ',
        'REJECT_REQUEST'    => 'ปฏิเสธคำขอ',
        'ISSUE_EQUIPMENT'   => 'บันทึกการจ่ายอุปกรณ์',
        'PARTIAL_RETURN'    => 'บันทึกคืนบางส่วน',
        'RETURN_EQUIPMENT'  => 'บันทึกรับคืน',
        'DISABLE_EQUIPMENT' => 'ปิดใช้งานชั่วคราว',
        default             => $action,
    };
}

function inferEquipmentIconType(string $code, string $name, string $categoryCode): string
{
    $haystack = mb_strtolower($code . ' ' . $name, 'UTF-8');
    if (str_contains($haystack, 'โปรเจกเตอร์') || str_contains($haystack, 'projector') || $categoryCode === 'CAT-01') {
        return 'projector';
    }
    if (str_contains($haystack, 'ไมโครโฟน') || str_contains($haystack, 'mic')) {
        return 'mic';
    }
    if (str_contains($haystack, 'ลำโพง') || str_contains($haystack, 'speaker')) {
        return 'speaker';
    }
    if (str_contains($haystack, 'กล้อง') || str_contains($haystack, 'camera') || $categoryCode === 'CAT-04') {
        return 'camera';
    }
    if ($categoryCode === 'CAT-03' || str_contains($haystack, 'โน้ตบุ๊ก') || str_contains($haystack, 'แท็บเล็ต')) {
        return 'laptop';
    }
    return 'tool';
}

/**
 * ดึงข้อมูลทั้งหมดสำหรับหน้าแสดงรายการจากฐานข้อมูลจริง (Prepared Statements)
 */
function fetchAppBootstrapData(PDO $pdo): array
{
    // 1. ประเภทอุปกรณ์ (categories)
    $catStmt = $pdo->prepare(
        'SELECT category_id, category_code, category_name, is_active
         FROM categories
         WHERE is_active IN (0, 1)
         ORDER BY category_code ASC'
    );
    $catStmt->execute();
    $categories = [];
    foreach ($catStmt->fetchAll() as $row) {
        $categories[] = [
            'dbId'   => (int) $row['category_id'],
            'id'     => (string) $row['category_code'],
            'name'   => (string) $row['category_name'],
            'active' => (int) $row['is_active'] === 1,
        ];
    }

    // 2. ผู้ใช้งาน (users) — ไม่ดึง password_hash ออกไปยัง Frontend
    $userStmt = $pdo->prepare(
        'SELECT user_id, user_code, username, full_name, department, role, is_active
         FROM users
         WHERE is_active IN (0, 1)
         ORDER BY user_id ASC'
    );
    $userStmt->execute();
    $users = [];
    foreach ($userStmt->fetchAll() as $row) {
        $role = (string) $row['role'];
        $users[] = [
            'dbId'       => (int) $row['user_id'],
            'id'         => (string) $row['user_code'],
            'username'   => (string) $row['username'],
            'name'       => (string) $row['full_name'],
            'department' => (string) $row['department'],
            'role'       => $role,
            'roleLabel'  => mapRoleThai($role),
            'active'     => (int) $row['is_active'] === 1,
        ];
    }

    // 3. รายการอุปกรณ์พร้อมยอดคำนวณคงเหลือจริง (v_equipment_availability)
    $eqStmt = $pdo->prepare(
        'SELECT v.equipment_id, v.equipment_code, v.equipment_name,
                v.category_id, c.category_code, v.category_name,
                v.total_qty, v.maintenance_qty, v.damaged_qty,
                v.reserved_qty, v.active_issued_qty, v.available_qty,
                v.location, v.condition_note, v.status, v.is_active, v.description
         FROM v_equipment_availability v
         INNER JOIN categories c ON c.category_id = v.category_id
         WHERE v.is_active IN (0, 1)
         ORDER BY v.equipment_code ASC'
    );
    $eqStmt->execute();
    $equipment = [];
    foreach ($eqStmt->fetchAll() as $row) {
        $active = (int) $row['is_active'] === 1;
        $totalQty = (int) $row['total_qty'];
        $maintQty = (int) $row['maintenance_qty'];
        $damagedQty = (int) $row['damaged_qty'];
        $reservedQty = (int) $row['reserved_qty'];
        $activeIssuedQty = (int) $row['active_issued_qty'];
        $availableQty = (int) $row['available_qty'];
        $rawStatusThai = mapEquipmentStatusThai((string) $row['status']);

        $derivedStatus = $rawStatusThai;
        if (!$active || $row['status'] === 'disabled') {
            $derivedStatus = 'งดให้บริการ';
        } elseif ($totalQty > 0 && $maintQty >= $totalQty) {
            $derivedStatus = 'อยู่ระหว่างซ่อมบำรุง';
        } elseif ($totalQty > 0 && $damagedQty >= $totalQty) {
            $derivedStatus = 'ชำรุด';
        } elseif ($availableQty === 0 && $activeIssuedQty > 0) {
            $derivedStatus = 'ถูกยืม';
        } elseif ($availableQty > 0) {
            $derivedStatus = 'พร้อมให้ยืม';
        }

        $equipment[] = [
            'dbId'           => (int) $row['equipment_id'],
            'id'             => (string) $row['equipment_code'],
            'code'           => (string) $row['equipment_code'],
            'name'           => (string) $row['equipment_name'],
            'categoryDbId'   => (int) $row['category_id'],
            'categoryId'     => (string) $row['category_code'],
            'categoryName'   => (string) $row['category_name'],
            'totalQty'       => $totalQty,
            'maintenanceQty' => $maintQty,
            'damagedQty'     => $damagedQty,
            'reservedQty'    => $reservedQty,
            'issuedQty'      => $activeIssuedQty,
            'availableQty'   => $availableQty,
            'location'       => (string) $row['location'],
            'condition'      => (string) $row['condition_note'],
            'status'         => $rawStatusThai,
            'derivedStatus'  => $derivedStatus,
            'active'         => $active,
            'iconType'       => inferEquipmentIconType(
                (string) $row['equipment_code'],
                (string) $row['equipment_name'],
                (string) $row['category_code']
            ),
            'description'    => (string) ($row['description'] ?? ''),
        ];
    }

    // 4. ประวัติการรับคืน (borrow_returns) จัดกลุ่มตาม request_id
    $retStmt = $pdo->prepare(
        'SELECT r.request_id, r.returned_at, r.returned_qty, r.condition_after, r.return_note, u.full_name AS staff_name
         FROM borrow_returns r
         INNER JOIN users u ON u.user_id = r.received_by
         WHERE r.returned_qty >= 1
         ORDER BY r.returned_at ASC, r.return_id ASC'
    );
    $retStmt->execute();
    $returnsByRequest = [];
    foreach ($retStmt->fetchAll() as $row) {
        $reqId = (int) $row['request_id'];
        $dt = substr((string) $row['returned_at'], 0, 16);
        $returnsByRequest[$reqId][] = [
            'dateTime'  => $dt,
            'qty'       => (int) $row['returned_qty'],
            'condition' => mapConditionAfterThai((string) $row['condition_after']),
            'note'      => (string) ($row['return_note'] ?? '-'),
            'staffName' => (string) $row['staff_name'],
        ];
    }

    // 5. รายการคำขอยืม (v_borrow_request_summary)
    $reqStmt = $pdo->prepare(
        'SELECT request_id, request_code, borrower_id, borrower_code, borrower_name, borrower_department,
                equipment_id, equipment_code, equipment_name,
                requested_qty, approved_qty, issued_qty, returned_qty, damaged_return_qty,
                purpose, request_date, borrow_date, due_date, status,
                reject_reason, issued_at, condition_before, issue_note
         FROM v_borrow_request_summary
         WHERE requested_qty >= 1
         ORDER BY request_id DESC'
    );
    $reqStmt->execute();
    $requests = [];
    foreach ($reqStmt->fetchAll() as $row) {
        $dbId = (int) $row['request_id'];
        $requests[] = [
            'dbId'               => $dbId,
            'id'                 => (string) $row['request_code'],
            'borrowerDbId'       => (int) $row['borrower_id'],
            'borrowerId'         => (string) $row['borrower_code'],
            'borrowerName'       => (string) $row['borrower_name'],
            'borrowerDepartment' => (string) $row['borrower_department'],
            'equipmentDbId'      => (int) $row['equipment_id'],
            'equipmentId'        => (string) $row['equipment_code'],
            'equipmentCode'      => (string) $row['equipment_code'],
            'equipmentName'      => (string) $row['equipment_name'],
            'requestedQty'       => (int) $row['requested_qty'],
            'approvedQty'        => (int) $row['approved_qty'],
            'issuedQty'          => (int) $row['issued_qty'],
            'returnedQty'        => (int) $row['returned_qty'],
            'damagedReturnQty'   => (int) $row['damaged_return_qty'],
            'purpose'            => (string) $row['purpose'],
            'requestDate'        => (string) $row['request_date'],
            'borrowDate'         => (string) $row['borrow_date'],
            'dueDate'            => (string) $row['due_date'],
            'status'             => mapRequestStatusThai((string) $row['status']),
            'rejectReason'       => (string) ($row['reject_reason'] ?? ''),
            'issueDateTime'      => $row['issued_at'] ? substr((string) $row['issued_at'], 0, 16) : '',
            'conditionBefore'    => (string) ($row['condition_before'] ?? ''),
            'issueNote'          => (string) ($row['issue_note'] ?? ''),
            'returnHistory'      => $returnsByRequest[$dbId] ?? [],
        ];
    }

    // 6. การแจ้งเตือน (notifications)
    $ntfStmt = $pdo->prepare(
        'SELECT n.notification_id, u.role AS target_role, u.user_code,
                n.title, n.message, n.created_at, n.is_read, r.request_code, n.severity
         FROM notifications n
         INNER JOIN users u ON u.user_id = n.user_id
         LEFT JOIN borrow_requests r ON r.request_id = n.request_id
         WHERE n.is_read IN (0, 1)
         ORDER BY n.created_at DESC, n.notification_id DESC'
    );
    $ntfStmt->execute();
    $notifications = [];
    foreach ($ntfStmt->fetchAll() as $row) {
        $notifications[] = [
            'id'               => sprintf('NTF-%03d', (int) $row['notification_id']),
            'targetRole'       => (string) $row['target_role'],
            'userId'           => (string) $row['user_code'],
            'title'            => (string) $row['title'],
            'message'          => (string) $row['message'],
            'createdAt'        => formatThaiDateTime((string) $row['created_at']),
            'read'             => (int) $row['is_read'] === 1,
            'relatedRequestId' => (string) ($row['request_code'] ?? ''),
            'severity'         => (string) $row['severity'],
        ];
    }

    // 7. บันทึกประวัติการดำเนินการ (audit_logs)
    $logStmt = $pdo->prepare(
        'SELECT log_id, actor_name_snapshot, actor_role_snapshot, action, target_code, detail, created_at
         FROM audit_logs
         WHERE log_id >= 1
         ORDER BY created_at DESC, log_id DESC'
    );
    $logStmt->execute();
    $auditLogs = [];
    foreach ($logStmt->fetchAll() as $row) {
        $auditLogs[] = [
            'id'        => 'LOG-' . (int) $row['log_id'],
            'actorName' => (string) $row['actor_name_snapshot'],
            'actorRole' => (string) $row['actor_role_snapshot'],
            'action'    => mapAuditActionThai((string) $row['action']),
            'target'    => (string) $row['target_code'],
            'detail'    => (string) $row['detail'],
            'timestamp' => formatThaiDateTime((string) $row['created_at']),
        ];
    }

    // 8. การตั้งค่าระบบ (system_settings)
    $setStmt = $pdo->prepare(
        'SELECT setting_key, setting_value
         FROM system_settings
         WHERE setting_key <> :exclude_key'
    );
    $setStmt->execute([':exclude_key' => '']);
    $settingsMap = [];
    foreach ($setStmt->fetchAll() as $row) {
        $settingsMap[(string) $row['setting_key']] = (string) $row['setting_value'];
    }

    $notifyChannels = [];
    if (($settingsMap['notify_web_enabled'] ?? '1') === '1') {
        $notifyChannels[] = 'แจ้งเตือนภายในระบบเว็บ (MySQL)';
    }
    if (($settingsMap['notify_email_enabled'] ?? '0') === '1') {
        $notifyChannels[] = 'อีเมลสถาบัน (เปิดใช้งาน)';
    } else {
        $notifyChannels[] = 'อีเมลสถาบัน (ยังไม่เปิดใช้งาน)';
    }

    $systemSettings = [
        'orgName'                      => $settingsMap['org_name'] ?? 'ศูนย์บริการครุภัณฑ์และโสตทัศนูปกรณ์',
        'maxDaysPerRequest'            => (int) ($settingsMap['max_borrow_days'] ?? 7),
        'nearDueAlertDays'             => (int) ($settingsMap['near_due_alert_days'] ?? 1),
        'allowMultiEquipmentPerRequest' => false,
        'reserveStockOn'               => ($settingsMap['reserve_stock_on'] ?? 'approved') === 'approved' ? 'อนุมัติแล้ว' : (string) $settingsMap['reserve_stock_on'],
        'allowCancelWhen'              => ($settingsMap['allow_cancel_status'] ?? 'pending') === 'pending' ? 'รอพิจารณา' : (string) $settingsMap['allow_cancel_status'],
        'notifyChannels'               => $notifyChannels,
    ];

    return [
        'dbConnected'    => true,
        'referenceToday' => date('Y-m-d'),
        'categories'     => $categories,
        'users'          => $users,
        'equipment'      => $equipment,
        'requests'       => $requests,
        'notifications'  => $notifications,
        'auditLogs'      => $auditLogs,
        'systemSettings' => $systemSettings,
    ];
}

/**
 * ค้นหาอุปกรณ์จาก v_equipment_availability ด้วย equipment_id (ตัวเลข) หรือ equipment_code (เช่น EQ-001)
 */
function findEquipmentAvailabilityByIdentifier(PDO $pdo, string $identifier): ?array
{
    $identifier = trim($identifier);
    if ($identifier === '') {
        return null;
    }

    if (ctype_digit($identifier)) {
        $stmt = $pdo->prepare(
            'SELECT equipment_id, equipment_code, equipment_name, category_id, category_name,
                    total_qty, maintenance_qty, damaged_qty, reserved_qty, active_issued_qty,
                    available_qty, location, condition_note, status, is_active
             FROM v_equipment_availability
             WHERE equipment_id = :id
             LIMIT 1'
        );
        $stmt->execute([':id' => (int) $identifier]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT equipment_id, equipment_code, equipment_name, category_id, category_name,
                    total_qty, maintenance_qty, damaged_qty, reserved_qty, active_issued_qty,
                    available_qty, location, condition_note, status, is_active
             FROM v_equipment_availability
             WHERE equipment_code = :code
             LIMIT 1'
        );
        $stmt->execute([':code' => $identifier]);
    }

    $row = $stmt->fetch();
    return $row ?: null;
}

/**
 * ค้นหาผู้ใช้งานที่ยังเปิดใช้งานอยู่ด้วย user_id หรือ user_code
 */
function findActiveUserByIdentifier(PDO $pdo, string $identifier): ?array
{
    $identifier = trim($identifier);
    if ($identifier === '') {
        return null;
    }

    if (ctype_digit($identifier)) {
        $stmt = $pdo->prepare(
            'SELECT user_id, user_code, username, full_name, department, role, is_active
             FROM users
             WHERE user_id = :id AND is_active = 1
             LIMIT 1'
        );
        $stmt->execute([':id' => (int) $identifier]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT user_id, user_code, username, full_name, department, role, is_active
             FROM users
             WHERE user_code = :code AND is_active = 1
             LIMIT 1'
        );
        $stmt->execute([':code' => $identifier]);
    }

    $row = $stmt->fetch();
    return $row ?: null;
}

/**
 * บันทึกคำขอยืมใหม่ลงฐานข้อมูลด้วย Transaction + Prepared Statements (INSERT)
 *
 * @throws RuntimeException หากยอดคงเหลือไม่พอหรือข้อมูลอ้างอิงไม่พร้อมให้ยืม
 */
function createBorrowRequest(PDO $pdo, array $input): array
{
    $borrowerDbId = (int) $input['borrower_id'];
    $equipmentDbId = (int) $input['equipment_id'];
    $qty = (int) $input['requested_qty'];
    $purpose = (string) $input['purpose'];
    $borrowDate = (string) $input['borrow_date'];
    $dueDate = (string) $input['due_date'];
    $requestDate = date('Y-m-d');

    $pdo->beginTransaction();

    try {
        // ล็อกแถวอุปกรณ์ระหว่างตรวจสอบยอดเพื่อป้องกันการส่งคำขอเกินจำนวนพร้อมกัน
        $lockStmt = $pdo->prepare(
            'SELECT equipment_id, is_active, status
             FROM equipment
             WHERE equipment_id = :equipment_id
             FOR UPDATE'
        );
        $lockStmt->execute([':equipment_id' => $equipmentDbId]);
        $lockedEq = $lockStmt->fetch();

        if (!$lockedEq || (int) $lockedEq['is_active'] !== 1 || $lockedEq['status'] !== 'available') {
            throw new RuntimeException('อุปกรณ์รายการนี้ไม่พร้อมให้ยืมในขณะนี้');
        }

        // ตรวจสอบยอดพร้อมให้ยืมล่าสุดจาก View
        $availStmt = $pdo->prepare(
            'SELECT available_qty, equipment_code, equipment_name
             FROM v_equipment_availability
             WHERE equipment_id = :equipment_id
             LIMIT 1'
        );
        $availStmt->execute([':equipment_id' => $equipmentDbId]);
        $availRow = $availStmt->fetch();

        $availableQty = $availRow ? (int) $availRow['available_qty'] : 0;
        if ($availableQty < 1 || $qty > $availableQty) {
            throw new RuntimeException(
                sprintf('จำนวนที่ขอยืม (%d ชิ้น) เกินยอดพร้อมให้ยืมในฐานข้อมูลขณะนี้ (%d ชิ้น)', $qty, $availableQty)
            );
        }

        // สร้างเลขที่คำขอถัดไปในรูปแบบ BR-00001
        $seqStmt = $pdo->prepare(
            "SELECT COALESCE(MAX(CAST(SUBSTRING(request_code, 4) AS UNSIGNED)), 0) AS max_seq
             FROM borrow_requests
             WHERE request_code REGEXP :pattern"
        );
        $seqStmt->execute([':pattern' => '^BR-[0-9]+$']);
        $maxSeq = (int) ($seqStmt->fetch()['max_seq'] ?? 0);
        $requestCode = sprintf('BR-%05d', $maxSeq + 1);

        // บันทึกคำขอยืมลงตาราง borrow_requests
        $insertStmt = $pdo->prepare(
            'INSERT INTO borrow_requests (
                request_code, borrower_id, equipment_id,
                requested_qty, approved_qty, issued_qty,
                purpose, request_date, borrow_date, due_date, status
             ) VALUES (
                :request_code, :borrower_id, :equipment_id,
                :requested_qty, 0, 0,
                :purpose, :request_date, :borrow_date, :due_date, :status
             )'
        );
        $insertStmt->execute([
            ':request_code'  => $requestCode,
            ':borrower_id'   => $borrowerDbId,
            ':equipment_id'  => $equipmentDbId,
            ':requested_qty' => $qty,
            ':purpose'       => $purpose,
            ':request_date'  => $requestDate,
            ':borrow_date'   => $borrowDate,
            ':due_date'      => $dueDate,
            ':status'        => 'pending',
        ]);

        $newRequestId = (int) $pdo->lastInsertId();

        // บันทึก Audit Log (FR-12)
        $auditStmt = $pdo->prepare(
            'INSERT INTO audit_logs (
                actor_id, actor_name_snapshot, actor_role_snapshot,
                action, target_type, target_code, detail
             ) VALUES (
                :actor_id, :actor_name, :actor_role,
                :action, :target_type, :target_code, :detail
             )'
        );
        $auditStmt->execute([
            ':actor_id'    => $borrowerDbId,
            ':actor_name'  => (string) $input['borrower_name'],
            ':actor_role'  => mapRoleThai((string) ($input['borrower_role'] ?? 'borrower')),
            ':action'      => 'CREATE_REQUEST',
            ':target_type' => 'borrow_request',
            ':target_code' => $requestCode,
            ':detail'      => sprintf(
                'ส่งคำขอยืม %s (%s) จำนวน %d ชิ้น (ยืม %s ถึง %s)',
                (string) $availRow['equipment_name'],
                (string) $availRow['equipment_code'],
                $qty,
                $borrowDate,
                $dueDate
            ),
        ]);

        // สร้างแจ้งเตือนให้เจ้าหน้าที่ที่เปิดใช้งานอยู่ (FR-10)
        $staffStmt = $pdo->prepare(
            'SELECT user_id FROM users WHERE role = :role AND is_active = 1'
        );
        $staffStmt->execute([':role' => 'staff']);
        $staffUsers = $staffStmt->fetchAll();

        if (!empty($staffUsers)) {
            $ntfStmt = $pdo->prepare(
                'INSERT INTO notifications (
                    user_id, request_id, title, message, severity, is_read
                 ) VALUES (
                    :user_id, :request_id, :title, :message, :severity, 0
                 )'
            );
            foreach ($staffUsers as $staff) {
                $ntfStmt->execute([
                    ':user_id'    => (int) $staff['user_id'],
                    ':request_id' => $newRequestId,
                    ':title'      => 'มีคำขอใหม่รอพิจารณา',
                    ':message'    => sprintf(
                        '%s ส่งคำขอ %s ยืม%s จำนวน %d ชิ้น',
                        (string) $input['borrower_name'],
                        $requestCode,
                        (string) $availRow['equipment_name'],
                        $qty
                    ),
                    ':severity'   => 'info',
                ]);
            }
        }

        $pdo->commit();

        // ดึงข้อมูลคำขอที่บันทึกจริงกลับมาจาก View เพื่อยืนยันผล
        $fetchStmt = $pdo->prepare(
            'SELECT request_id, request_code, borrower_code, borrower_name, borrower_department,
                    equipment_id, equipment_code, equipment_name,
                    requested_qty, purpose, request_date, borrow_date, due_date, status
             FROM v_borrow_request_summary
             WHERE request_id = :request_id
             LIMIT 1'
        );
        $fetchStmt->execute([':request_id' => $newRequestId]);
        $saved = $fetchStmt->fetch();

        return $saved ?: [
            'request_id'   => $newRequestId,
            'request_code' => $requestCode,
        ];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}
