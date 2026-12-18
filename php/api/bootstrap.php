<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Bangkok');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../db-repository.php';

try {
    $pdo = getDbConnection();
    $payload = fetchAppBootstrapData($pdo);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'dbConnected' => false,
        'error'       => 'ไม่สามารถเชื่อมต่อหรือดึงข้อมูลจากฐานข้อมูล MySQL/MariaDB ได้ กรุณาตรวจสอบบริการ MySQL และการตั้งค่าฐานข้อมูล',
    ], JSON_UNESCAPED_UNICODE);
}
