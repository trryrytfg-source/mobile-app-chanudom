<?php
declare(strict_types=1);

/**
 * ตัวอย่างไฟล์ Override ค่าเชื่อมต่อฐานข้อมูลสำหรับสภาพแวดล้อมจริง/เฉพาะเครื่อง
 * วิธีใช้งาน:
 * 1. คัดลอกไฟล์นี้เป็น config/database.local.php
 * 2. กรอกข้อมูลเชื่อมต่อของเครื่องหรือเซิร์ฟเวอร์จริง
 * 3. ห้ามนำไฟล์ config/database.local.php ขึ้น Git หรือเผยแพร่ต่อสาธารณะ
 */
return [
    'host'     => '127.0.0.1',
    'port'     => '3306',
    'dbname'   => 'chanudom_equipment_db',
    'charset'  => 'utf8mb4',
    'username' => 'YOUR_DB_USERNAME',
    'password' => 'YOUR_DB_PASSWORD',
];
