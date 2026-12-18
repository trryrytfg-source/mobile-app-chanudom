-- ============================================================================
-- ระบบยืม–คืนอุปกรณ์ (Equipment Borrowing and Returning System)
-- ไฟล์: schema.sql
-- เป้าหมาย: MySQL 5.7+ / MariaDB 10.4+ (รองรับ XAMPP โดยสมบูรณ์)
-- ชุดอักขระ: utf8mb4 / utf8mb4_unicode_ci (รองรับภาษาไทยเต็มรูปแบบ)
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- 1. สร้างฐานข้อมูล (Database)
CREATE DATABASE IF NOT EXISTS `chanudom_equipment_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `chanudom_equipment_db`;

-- ปิดการตรวจสอบ FK ชั่วคราวเพื่อให้สามารถ Re-import ไฟล์นี้ซ้ำได้สะอาด
SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS `v_equipment_availability`;
DROP VIEW IF EXISTS `v_borrow_request_summary`;

DROP TABLE IF EXISTS `system_settings`;
DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `borrow_returns`;
DROP TABLE IF EXISTS `borrow_requests`;
DROP TABLE IF EXISTS `equipment`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 2. โครงสร้างตาราง (Tables)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- ตารางที่ 1: users (ผู้ใช้งานระบบ)
-- รองรับ: FR-01 (เข้าสู่ระบบและจัดการสิทธิ์), NFR-03 (รหัสผ่านแบบแฮช), NFR-07
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
  `user_id`       INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงผู้ใช้ภายในระบบ (PK)',
  `user_code`     VARCHAR(20)  NOT NULL COMMENT 'รหัสผู้ใช้งานสำหรับแสดงผล เช่น USR-001',
  `username`      VARCHAR(50)  NOT NULL COMMENT 'ชื่อบัญชีผู้ใช้สำหรับเข้าสู่ระบบ',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'รหัสผ่านแบบแฮช (รองรับ password_hash() ของ PHP)',
  `full_name`     VARCHAR(120) NOT NULL COMMENT 'ชื่อ-นามสกุลผู้ใช้งาน',
  `department`    VARCHAR(120) NOT NULL DEFAULT '-' COMMENT 'สาขา / หน่วยงาน / แผนก',
  `email`         VARCHAR(150) NULL     COMMENT 'อีเมลสำหรับแจ้งเตือน (ถ้ามี)',
  `role`          ENUM('borrower', 'staff', 'admin') NOT NULL DEFAULT 'borrower'
                  COMMENT 'บทบาท: borrower=ผู้ยืม, staff=เจ้าหน้าที่ดูแลอุปกรณ์, admin=ผู้ดูแลระบบ',
  `is_active`     TINYINT(1)   NOT NULL DEFAULT 1 COMMENT 'สถานะบัญชี: 1=ใช้งาน, 0=ระงับการใช้งาน',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_user_code` (`user_code`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role_active` (`role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ข้อมูลบัญชีผู้ใช้และสิทธิ์ตามบทบาท';

-- ----------------------------------------------------------------------------
-- ตารางที่ 2: categories (ประเภทอุปกรณ์)
-- รองรับ: FR-02, FR-03, FR-11 (จัดกลุ่มและกรองรายงานตามประเภทอุปกรณ์)
-- ----------------------------------------------------------------------------
CREATE TABLE `categories` (
  `category_id`   INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงประเภทอุปกรณ์ (PK)',
  `category_code` VARCHAR(20)  NOT NULL COMMENT 'รหัสประเภท เช่น CAT-01',
  `category_name` VARCHAR(100) NOT NULL COMMENT 'ชื่อประเภทอุปกรณ์',
  `is_active`     TINYINT(1)   NOT NULL DEFAULT 1 COMMENT 'สถานะการใช้งาน: 1=ใช้งาน, 0=ปิดใช้งาน',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_categories_code` (`category_code`),
  UNIQUE KEY `uq_categories_name` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='หมวดหมู่/ประเภทของอุปกรณ์';

-- ----------------------------------------------------------------------------
-- ตารางที่ 3: equipment (รายการอุปกรณ์)
-- รองรับ: FR-02, FR-03, US-01, NFR-04
-- หมายเหตุ: ไม่เก็บ available_qty แบบคอลัมน์ถาวร เพื่อป้องกันข้อมูลไม่ตรงกัน (3NF)
--          โดยคำนวณผ่าน VIEW v_equipment_availability หรือ Transaction ใน Backend
-- ----------------------------------------------------------------------------
CREATE TABLE `equipment` (
  `equipment_id`    INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงอุปกรณ์ภายในระบบ (PK)',
  `equipment_code`  VARCHAR(30)  NOT NULL COMMENT 'รหัสอุปกรณ์สำหรับค้นหา/แสดงผล เช่น EQ-001',
  `equipment_name`  VARCHAR(150) NOT NULL COMMENT 'ชื่ออุปกรณ์',
  `category_id`     INT UNSIGNED NOT NULL COMMENT 'รหัสประเภทอุปกรณ์ (FK -> categories)',
  `total_qty`       INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนอุปกรณ์ทั้งหมดในคลัง',
  `maintenance_qty` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนที่อยู่ระหว่างซ่อมบำรุง',
  `damaged_qty`     INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนที่ชำรุดใช้งานไม่ได้',
  `location`        VARCHAR(150) NOT NULL COMMENT 'สถานที่จัดเก็บ',
  `condition_note`  VARCHAR(255) NOT NULL DEFAULT 'ปกติ' COMMENT 'รายละเอียดสภาพอุปกรณ์โดยรวม',
  `status`          ENUM('available', 'borrowed', 'maintenance', 'damaged', 'disabled')
                    NOT NULL DEFAULT 'available'
                    COMMENT 'สถานะอุปกรณ์: available=พร้อมให้ยืม, borrowed=ถูกยืม, maintenance=อยู่ระหว่างซ่อมบำรุง, damaged=ชำรุด, disabled=งดให้บริการ',
  `description`     TEXT         NULL     COMMENT 'คำอธิบายและอุปกรณ์ประกอบ',
  `is_active`       TINYINT(1)   NOT NULL DEFAULT 1 COMMENT 'สถานะเปิดใช้งาน: 1=เปิดใช้งาน, 0=ปิดใช้งาน (Soft Disable)',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`equipment_id`),
  UNIQUE KEY `uq_equipment_code` (`equipment_code`),
  KEY `idx_equipment_category` (`category_id`),
  KEY `idx_equipment_status_active` (`status`, `is_active`),
  KEY `idx_equipment_name` (`equipment_name`),
  CONSTRAINT `fk_equipment_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `chk_equipment_qty`
    CHECK (`maintenance_qty` + `damaged_qty` <= `total_qty`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ทะเบียนอุปกรณ์และจำนวนคงคลัง';

-- ----------------------------------------------------------------------------
-- ตารางที่ 4: borrow_requests (คำขอยืมและการจ่ายอุปกรณ์)
-- รองรับ: FR-04, FR-05, FR-06, FR-08, FR-09, US-02, US-03, US-05
-- ----------------------------------------------------------------------------
CREATE TABLE `borrow_requests` (
  `request_id`       INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงคำขอยืม (PK)',
  `request_code`     VARCHAR(20)  NOT NULL COMMENT 'เลขที่คำขอสำหรับแสดงผล เช่น BR-00025',
  `borrower_id`      INT UNSIGNED NOT NULL COMMENT 'ผู้ยืม (FK -> users)',
  `equipment_id`     INT UNSIGNED NOT NULL COMMENT 'อุปกรณ์ที่ขอยืม (FK -> equipment)',
  `requested_qty`    INT UNSIGNED NOT NULL COMMENT 'จำนวนที่ผู้ยืมร้องขอ',
  `approved_qty`     INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนที่เจ้าหน้าที่อนุมัติ (กันยอดรอส่งมอบ)',
  `issued_qty`       INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนที่จ่ายมอบจริงในวันรับอุปกรณ์',
  `purpose`          VARCHAR(500) NOT NULL COMMENT 'วัตถุประสงค์การใช้งาน',
  `request_date`     DATE         NOT NULL COMMENT 'วันที่ส่งคำขอ',
  `borrow_date`      DATE         NOT NULL COMMENT 'วันที่ต้องการยืม',
  `due_date`         DATE         NOT NULL COMMENT 'วันที่กำหนดคืน',
  `status`           ENUM('pending', 'approved', 'rejected', 'cancelled', 'borrowing', 'partial_returned', 'returned', 'overdue')
                     NOT NULL DEFAULT 'pending'
                     COMMENT 'สถานะคำขอ: pending=รอพิจารณา, approved=อนุมัติ, rejected=ไม่อนุมัติ, cancelled=ยกเลิก, borrowing=กำลังยืม, partial_returned=คืนบางส่วน, returned=คืนแล้ว, overdue=เกินกำหนด',
  `reviewed_by`      INT UNSIGNED NULL     COMMENT 'เจ้าหน้าที่ผู้พิจารณาอนุมัติ/ปฏิเสธ (FK -> users)',
  `reviewed_at`      DATETIME     NULL     COMMENT 'วันเวลาที่พิจารณาคำขอ',
  `reject_reason`    VARCHAR(500) NULL     COMMENT 'เหตุผลกรณีไม่อนุมัติคำขอ',
  `issued_by`        INT UNSIGNED NULL     COMMENT 'เจ้าหน้าที่ผู้บันทึกการจ่ายอุปกรณ์ (FK -> users)',
  `issued_at`        DATETIME     NULL     COMMENT 'วันเวลาที่ส่งมอบอุปกรณ์จริง',
  `condition_before` VARCHAR(100) NULL     COMMENT 'สภาพอุปกรณ์ก่อนยืม ณ เวลาจ่าย',
  `issue_note`       VARCHAR(500) NULL     COMMENT 'หมายเหตุประกอบการจ่ายอุปกรณ์',
  `created_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `uq_borrow_requests_code` (`request_code`),
  KEY `idx_req_borrower_status` (`borrower_id`, `status`),
  KEY `idx_req_equipment_status` (`equipment_id`, `status`),
  KEY `idx_req_due_date_status` (`due_date`, `status`),
  KEY `idx_req_request_date` (`request_date`),
  CONSTRAINT `fk_req_borrower`
    FOREIGN KEY (`borrower_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_req_equipment`
    FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`equipment_id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_req_reviewed_by`
    FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_req_issued_by`
    FOREIGN KEY (`issued_by`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `chk_req_qty`
    CHECK (`requested_qty` >= 1 AND `approved_qty` <= `requested_qty` AND `issued_qty` <= `approved_qty`),
  CONSTRAINT `chk_req_dates`
    CHECK (`due_date` >= `borrow_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='คำขอยืมอุปกรณ์ การพิจารณาอนุมัติ และการส่งมอบ';

-- ----------------------------------------------------------------------------
-- ตารางที่ 5: borrow_returns (ประวัติการรับคืนอุปกรณ์แต่ละครั้ง)
-- รองรับ: FR-07, FR-09, US-04, NFR-04 (รองรับการคืนบางส่วนหลายครั้งต่อ 1 คำขอ)
-- ----------------------------------------------------------------------------
CREATE TABLE `borrow_returns` (
  `return_id`       INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงรายการรับคืน (PK)',
  `request_id`      INT UNSIGNED NOT NULL COMMENT 'อ้างอิงคำขอยืม (FK -> borrow_requests)',
  `received_by`     INT UNSIGNED NOT NULL COMMENT 'เจ้าหน้าที่ผู้ตรวจรับคืน (FK -> users)',
  `returned_at`     DATETIME     NOT NULL COMMENT 'วันเวลาที่รับคืนอุปกรณ์',
  `returned_qty`    INT UNSIGNED NOT NULL COMMENT 'จำนวนที่รับคืนในครั้งนี้',
  `condition_after` ENUM('normal', 'damaged', 'lost') NOT NULL DEFAULT 'normal'
                    COMMENT 'สภาพหลังคืน: normal=ปกติ, damaged=ชำรุด, lost=สูญหาย',
  `return_note`     VARCHAR(500) NULL     COMMENT 'หมายเหตุการรับคืน/ความเสียหาย',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`return_id`),
  KEY `idx_returns_request` (`request_id`),
  KEY `idx_returns_received_by` (`received_by`),
  KEY `idx_returns_returned_at` (`returned_at`),
  CONSTRAINT `fk_returns_request`
    FOREIGN KEY (`request_id`) REFERENCES `borrow_requests` (`request_id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_returns_received_by`
    FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `chk_returns_qty`
    CHECK (`returned_qty` >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='รายการรับคืนอุปกรณ์และผลการตรวจสภาพหลังคืน';

-- ----------------------------------------------------------------------------
-- ตารางที่ 6: notifications (การแจ้งเตือนภายในระบบ)
-- รองรับ: FR-10, US-05
-- ----------------------------------------------------------------------------
CREATE TABLE `notifications` (
  `notification_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสอ้างอิงการแจ้งเตือน (PK)',
  `user_id`         INT UNSIGNED NOT NULL COMMENT 'ผู้รับการแจ้งเตือน (FK -> users)',
  `request_id`      INT UNSIGNED NULL     COMMENT 'คำขอยืมที่เกี่ยวข้อง (FK -> borrow_requests, ถ้ามี)',
  `title`           VARCHAR(150) NOT NULL COMMENT 'หัวข้อการแจ้งเตือน',
  `message`         TEXT         NOT NULL COMMENT 'ข้อความรายละเอียดแจ้งเตือน',
  `severity`        ENUM('info', 'success', 'warning', 'danger', 'neutral') NOT NULL DEFAULT 'info'
                    COMMENT 'ระดับความสำคัญสำหรับแสดงผลใน UI',
  `is_read`         TINYINT(1)   NOT NULL DEFAULT 0 COMMENT 'สถานะการอ่าน: 0=ยังไม่อ่าน, 1=อ่านแล้ว',
  `read_at`         DATETIME     NULL     COMMENT 'วันเวลาที่ผู้ใช้อ่านแจ้งเตือน',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `idx_notif_user_read` (`user_id`, `is_read`, `created_at`),
  KEY `idx_notif_request` (`request_id`),
  CONSTRAINT `fk_notif_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_notif_request`
    FOREIGN KEY (`request_id`) REFERENCES `borrow_requests` (`request_id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='กล่องแจ้งเตือนภายในเว็บไซต์สำหรับผู้ใช้งาน';

-- ----------------------------------------------------------------------------
-- ตารางที่ 7: audit_logs (บันทึกประวัติการดำเนินการเพื่อตรวจสอบย้อนหลัง)
-- รองรับ: FR-12, NFR-03
-- ----------------------------------------------------------------------------
CREATE TABLE `audit_logs` (
  `log_id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'รหัสบันทึกกิจกรรม (PK)',
  `actor_id`            INT UNSIGNED NULL     COMMENT 'รหัสผู้ดำเนินการ (FK -> users)',
  `actor_name_snapshot` VARCHAR(120) NOT NULL COMMENT 'ชื่อผู้ดำเนินการ ณ เวลาที่เกิดเหตุการณ์',
  `actor_role_snapshot` VARCHAR(50)  NOT NULL COMMENT 'บทบาท ณ เวลาที่เกิดเหตุการณ์',
  `action`              VARCHAR(80)  NOT NULL COMMENT 'ชื่อการกระทำ เช่น APPROVE_REQUEST, ISSUE_EQUIPMENT',
  `target_type`         ENUM('user', 'category', 'equipment', 'borrow_request', 'borrow_return', 'system_setting')
                        NOT NULL COMMENT 'ประเภทข้อมูลที่ถูกกระทำ',
  `target_code`         VARCHAR(50)  NOT NULL COMMENT 'รหัสอ้างอิงเป้าหมาย เช่น BR-00024, EQ-007',
  `detail`              TEXT         NOT NULL COMMENT 'รายละเอียดการเปลี่ยนแปลง',
  `created_at`          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `idx_audit_actor` (`actor_id`),
  KEY `idx_audit_target` (`target_type`, `target_code`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor`
    FOREIGN KEY (`actor_id`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='บันทึกประวัติการดำเนินการสำคัญในระบบ (Audit Trail)';

-- ----------------------------------------------------------------------------
-- ตารางที่ 8: system_settings (การตั้งค่าระบบ)
-- รองรับ: บทบาทผู้ดูแลระบบ (กำหนดค่าระบบ), FR-10, US-05
-- ----------------------------------------------------------------------------
CREATE TABLE `system_settings` (
  `setting_key`   VARCHAR(60)  NOT NULL COMMENT 'คีย์การตั้งค่า (PK)',
  `setting_value` VARCHAR(255) NOT NULL COMMENT 'ค่าที่กำหนด',
  `description`   VARCHAR(255) NULL     COMMENT 'คำอธิบายการตั้งค่า',
  `updated_by`    INT UNSIGNED NULL     COMMENT 'ผู้แก้ไขล่าสุด (FK -> users)',
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`),
  KEY `idx_settings_updated_by` (`updated_by`),
  CONSTRAINT `fk_settings_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='ค่าพารามิเตอร์และกฎการทำงานของระบบ';

-- ============================================================================
-- 3. Views ช่วยคำนวณยอดคงเหลือและสรุปการคืน (ลดความซ้ำซ้อนและป้องกันค่าผิดพลาด)
-- ============================================================================

-- สรุปคำขอยืมพร้อมยอดคืนสะสมและยอดค้างคืน
CREATE OR REPLACE VIEW `v_borrow_request_summary` AS
SELECT
  br.`request_id`,
  br.`request_code`,
  br.`borrower_id`,
  u.`user_code` AS `borrower_code`,
  u.`full_name` AS `borrower_name`,
  u.`department` AS `borrower_department`,
  br.`equipment_id`,
  eq.`equipment_code`,
  eq.`equipment_name`,
  br.`requested_qty`,
  br.`approved_qty`,
  br.`issued_qty`,
  COALESCE(SUM(ret.`returned_qty`), 0) AS `returned_qty`,
  COALESCE(SUM(CASE WHEN ret.`condition_after` = 'damaged' THEN ret.`returned_qty` ELSE 0 END), 0) AS `damaged_return_qty`,
  COALESCE(SUM(CASE WHEN ret.`condition_after` = 'lost' THEN ret.`returned_qty` ELSE 0 END), 0) AS `lost_return_qty`,
  GREATEST(0, CAST(br.`issued_qty` AS SIGNED) - CAST(COALESCE(SUM(ret.`returned_qty`), 0) AS SIGNED)) AS `remaining_qty`,
  br.`purpose`,
  br.`request_date`,
  br.`borrow_date`,
  br.`due_date`,
  br.`status`,
  br.`reviewed_by`,
  br.`reviewed_at`,
  br.`reject_reason`,
  br.`issued_by`,
  br.`issued_at`,
  br.`condition_before`,
  br.`issue_note`
FROM `borrow_requests` br
INNER JOIN `users` u ON u.`user_id` = br.`borrower_id`
INNER JOIN `equipment` eq ON eq.`equipment_id` = br.`equipment_id`
LEFT JOIN `borrow_returns` ret ON ret.`request_id` = br.`request_id`
GROUP BY
  br.`request_id`, br.`request_code`, br.`borrower_id`, u.`user_code`, u.`full_name`, u.`department`,
  br.`equipment_id`, eq.`equipment_code`, eq.`equipment_name`,
  br.`requested_qty`, br.`approved_qty`, br.`issued_qty`,
  br.`purpose`, br.`request_date`, br.`borrow_date`, br.`due_date`, br.`status`,
  br.`reviewed_by`, br.`reviewed_at`, br.`reject_reason`,
  br.`issued_by`, br.`issued_at`, br.`condition_before`, br.`issue_note`;

-- สรุปจำนวนพร้อมให้ยืม (Available), กันยอดรอมอบ (Reserved) และกำลังถูกยืม (Active Issued)
CREATE OR REPLACE VIEW `v_equipment_availability` AS
SELECT
  eq.`equipment_id`,
  eq.`equipment_code`,
  eq.`equipment_name`,
  eq.`category_id`,
  c.`category_name`,
  eq.`total_qty`,
  eq.`maintenance_qty`,
  eq.`damaged_qty`,
  COALESCE(SUM(CASE WHEN vbr.`status` = 'approved' THEN vbr.`approved_qty` ELSE 0 END), 0) AS `reserved_qty`,
  COALESCE(SUM(CASE WHEN vbr.`status` IN ('borrowing', 'partial_returned', 'overdue') THEN vbr.`remaining_qty` ELSE 0 END), 0) AS `active_issued_qty`,
  CASE
    WHEN eq.`is_active` = 0 OR eq.`status` IN ('disabled', 'maintenance', 'damaged') THEN 0
    ELSE GREATEST(
      0,
      CAST(eq.`total_qty` AS SIGNED)
      - CAST(eq.`maintenance_qty` AS SIGNED)
      - CAST(eq.`damaged_qty` AS SIGNED)
      - CAST(COALESCE(SUM(CASE WHEN vbr.`status` = 'approved' THEN vbr.`approved_qty` ELSE 0 END), 0) AS SIGNED)
      - CAST(COALESCE(SUM(CASE WHEN vbr.`status` IN ('borrowing', 'partial_returned', 'overdue') THEN vbr.`remaining_qty` ELSE 0 END), 0) AS SIGNED)
    )
  END AS `available_qty`,
  eq.`location`,
  eq.`condition_note`,
  eq.`status`,
  eq.`is_active`,
  eq.`description`
FROM `equipment` eq
INNER JOIN `categories` c ON c.`category_id` = eq.`category_id`
LEFT JOIN `v_borrow_request_summary` vbr ON vbr.`equipment_id` = eq.`equipment_id`
GROUP BY
  eq.`equipment_id`, eq.`equipment_code`, eq.`equipment_name`, eq.`category_id`, c.`category_name`,
  eq.`total_qty`, eq.`maintenance_qty`, eq.`damaged_qty`,
  eq.`location`, eq.`condition_note`, eq.`status`, eq.`is_active`, eq.`description`;

-- ============================================================================
-- 4. ข้อมูลจำลองสำหรับทดสอบ (Seed / Sample Data)
-- หมายเหตุ: รหัสผ่านของบัญชีทดสอบทุกบัญชีคือ "123456" (แฮชด้วย bcrypt)
-- ============================================================================

INSERT INTO `categories` (`category_id`, `category_code`, `category_name`, `is_active`) VALUES
(1, 'CAT-01', 'อุปกรณ์โสตทัศนูปกรณ์', 1),
(2, 'CAT-02', 'อุปกรณ์เสียงและประชุม', 1),
(3, 'CAT-03', 'คอมพิวเตอร์และแท็บเล็ต', 1),
(4, 'CAT-04', 'กล้องและอุปกรณ์ถ่ายภาพ', 1),
(5, 'CAT-05', 'เครื่องมือวัดและห้องปฏิบัติการ', 1);

INSERT INTO `users` (`user_id`, `user_code`, `username`, `password_hash`, `full_name`, `department`, `email`, `role`, `is_active`) VALUES
(1, 'USR-001', 'somchai.s',  '$2y$10$0.utksheYZVrFcDMNIXUpu8u8mARJrrg4l6kwq6dPuvDclS15Whg.', 'สมชาย ใจดี',       'สาขาเทคโนโลยีสารสนเทศ',    'somchai.s@chanudom.ac.th',  'borrower', 1),
(2, 'USR-002', 'nattapong.k','$2y$10$0.utksheYZVrFcDMNIXUpu8u8mARJrrg4l6kwq6dPuvDclS15Whg.', 'ณัฐพงษ์ กิตติคุณ',  'สาขาบริหารธุรกิจ',          'nattapong.k@chanudom.ac.th','borrower', 1),
(3, 'USR-003', 'kanokwan.p', '$2y$10$0.utksheYZVrFcDMNIXUpu8u8mARJrrg4l6kwq6dPuvDclS15Whg.', 'กนกวรรณ พัสดุ',    'งานบริการอุปกรณ์และโสตฯ',   'kanokwan.p@chanudom.ac.th', 'staff',    1),
(4, 'USR-004', 'admin.sys',  '$2y$10$0.utksheYZVrFcDMNIXUpu8u8mARJrrg4l6kwq6dPuvDclS15Whg.', 'วิชัย ผู้ดูแลระบบ', 'ศูนย์เทคโนโลยีดิจิทัล',     'admin.sys@chanudom.ac.th',  'admin',    1);

INSERT INTO `equipment` (
  `equipment_id`, `equipment_code`, `equipment_name`, `category_id`,
  `total_qty`, `maintenance_qty`, `damaged_qty`,
  `location`, `condition_note`, `status`, `description`, `is_active`
) VALUES
(1, 'EQ-001', 'โปรเจกเตอร์ Epson EB-X51',      1, 5, 0, 0, 'ห้องพัสดุ อาคาร 2 ชั้น 1',    'ปกติ',                      'available',   'โปรเจกเตอร์ความสว่าง 3,800 Lumens พร้อมสาย HDMI และรีโมต เหมาะสำหรับการบรรยายในห้องเรียนและประชุมกลุ่ม', 1),
(2, 'EQ-002', 'ไมโครโฟนไร้สาย Shure BLX',       2, 2, 0, 0, 'ห้องโสตฯ อาคาร 1 ชั้น 2',    'ปกติ',                      'borrowed',    'ชุดไมโครโฟนไร้สายแบบถือ 1 ตัว พร้อมเครื่องรับสัญญาณและถ่านสำรอง 2 ก้อน', 1),
(3, 'EQ-003', 'โน้ตบุ๊ก Dell Latitude 5430',   3, 4, 1, 0, 'ศูนย์คอมพิวเตอร์ ชั้น 3',      'ปกติ (ส่งซ่อม 1 เครื่อง)',    'available',   'โน้ตบุ๊กสำหรับนำเสนองานและสอบปฏิบัติ มีพอร์ต HDMI และ USB-C ครบชุด', 1),
(4, 'EQ-004', 'กล้องถ่ายภาพ Canon EOS R50',     4, 3, 0, 0, 'ห้องสื่อการสอน อาคาร 4',      'ปกติ',                      'available',   'กล้องมิเรอร์เลสพร้อมเลนส์ 18-45mm เมมโมรี่การ์ด 64GB และกระเป๋ากล้อง', 1),
(5, 'EQ-005', 'ชุดลำโพงพกพา JBL EON One',      2, 2, 2, 0, 'ห้องโสตฯ อาคาร 1 ชั้น 2',    'อยู่ระหว่างตรวจเช็กแบตเตอรี่', 'maintenance', 'ลำโพงพร้อมแบตเตอรี่ในตัวสำหรับกิจกรรมกลางแจ้งและห้องประชุมขนาดกลาง', 1),
(6, 'EQ-006', 'เครื่องวัดระยะเลเซอร์ Bosch GLM', 5, 3, 0, 1, 'ห้องปฏิบัติการวิศวกรรม 104',   'ปกติ (ชำรุด 1 ชิ้น)',       'available',   'เครื่องวัดระยะดิจิทัลระยะ 50 เมตร สำหรับงานสำรวจและโครงงานนักศึกษา', 1),
(7, 'EQ-007', 'แท็บเล็ต iPad Air พร้อมปากกา',  3, 2, 0, 0, 'ห้องสื่อการสอน อาคาร 4',      'ปกติ',                      'disabled',    'แท็บเล็ตสำหรับฝึกอบรมเชิงปฏิบัติการ (อยู่ระหว่างปรับปรุงซอฟต์แวร์)', 0);

INSERT INTO `borrow_requests` (
  `request_id`, `request_code`, `borrower_id`, `equipment_id`,
  `requested_qty`, `approved_qty`, `issued_qty`, `purpose`,
  `request_date`, `borrow_date`, `due_date`, `status`,
  `reviewed_by`, `reviewed_at`, `reject_reason`,
  `issued_by`, `issued_at`, `condition_before`, `issue_note`
) VALUES
(1, 'BR-00017', 1, 5, 1, 0, 0, 'กิจกรรมชมรมนักศึกษา',
 '2026-11-03', '2026-11-05', '2026-11-06', 'rejected',
 3, '2026-11-03 14:20:00', 'อุปกรณ์อยู่ระหว่างตรวจเช็กแบตเตอรี่และซ่อมบำรุงทั้ง 2 ชุด',
 NULL, NULL, NULL, NULL),

(2, 'BR-00018', 1, 3, 1, 1, 1, 'สอบปฏิบัติเขียนโปรแกรม',
 '2026-11-01', '2026-11-02', '2026-11-04', 'returned',
 3, '2026-11-01 16:00:00', NULL,
 3, '2026-11-02 09:00:00', 'ปกติ', NULL),

(3, 'BR-00020', 2, 4, 2, 2, 2, 'บันทึกภาพกิจกรรมสัปดาห์วิชาการ',
 '2026-11-07', '2026-11-08', '2026-11-13', 'partial_returned',
 3, '2026-11-07 15:10:00', NULL,
 3, '2026-11-08 09:00:00', 'ปกติ', 'จ่าย 2 ชุด'),

(4, 'BR-00021', 2, 2, 1, 1, 1, 'เสวนาวิชาการหอประชุมย่อย',
 '2026-11-09', '2026-11-10', '2026-11-13', 'borrowing',
 3, '2026-11-09 11:30:00', NULL,
 3, '2026-11-10 13:20:00', 'ปกติ', NULL),

(5, 'BR-00022', 1, 2, 1, 1, 1, 'พิธีกรกิจกรรมปฐมนิเทศนักศึกษาใหม่',
 '2026-11-08', '2026-11-09', '2026-11-10', 'overdue',
 3, '2026-11-08 14:00:00', NULL,
 3, '2026-11-09 08:40:00', 'ปกติ', 'รับพร้อมกล่องเก็บอุปกรณ์'),

(6, 'BR-00023', 1, 1, 1, 1, 1, 'ซ้อมนำเสนอโปรเจกต์ประจำภาคการศึกษา',
 '2026-11-10', '2026-11-11', '2026-11-13', 'borrowing',
 3, '2026-11-10 15:00:00', NULL,
 3, '2026-11-11 09:15:00', 'ปกติ', 'ครบชุดพร้อมสาย HDMI'),

(7, 'BR-00024', 2, 1, 1, 1, 0, 'จัดอบรมสัมมนากลุ่มย่อยห้อง 302',
 '2026-11-11', '2026-11-13', '2026-11-14', 'approved',
 3, '2026-11-11 13:45:00', NULL,
 NULL, NULL, NULL, NULL),

(8, 'BR-00025', 1, 1, 1, 0, 0, 'ใช้ประกอบการนำเสนอโครงงานในชั้นเรียนวิชาการวิเคราะห์ระบบ',
 '2026-11-12', '2026-11-14', '2026-11-15', 'pending',
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL);

INSERT INTO `borrow_returns` (`return_id`, `request_id`, `received_by`, `returned_at`, `returned_qty`, `condition_after`, `return_note`) VALUES
(1, 2, 3, '2026-11-04 16:10:00', 1, 'normal', 'ตรวจรับครบถ้วนพร้อมสายชาร์จ'),
(2, 3, 3, '2026-11-11 15:30:00', 1, 'normal', 'คืนก่อน 1 ชุด อีก 1 ชุดกำลังตัดต่อไฟล์ภาพ');

INSERT INTO `notifications` (`notification_id`, `user_id`, `request_id`, `title`, `message`, `severity`, `is_read`, `read_at`, `created_at`) VALUES
(1, 1, 5, 'เกินกำหนดคืนอุปกรณ์',       'คำขอ BR-00022 (ไมโครโฟนไร้สาย Shure BLX) เกินกำหนดคืน 10 พ.ย. 2569 แล้ว กรุณานำมาคืนโดยเร็ว', 'danger',  0, NULL,                  '2026-11-12 08:30:00'),
(2, 1, 6, 'ใกล้ครบกำหนดคืน',          'คำขอ BR-00023 (โปรเจกเตอร์ Epson EB-X51) มีกำหนดคืนในวันที่ 13 พ.ย. 2569',                    'warning', 0, NULL,                  '2026-11-12 09:00:00'),
(3, 1, 1, 'คำขอไม่อนุมัติ',             'คำขอ BR-00017 ไม่ได้รับการอนุมัติ เนื่องจากอุปกรณ์อยู่ระหว่างซ่อมบำรุง',                  'neutral', 1, '2026-11-03 15:00:00', '2026-11-03 14:20:00'),
(4, 3, 8, 'มีคำขอใหม่รอพิจารณา',       'สมชาย ใจดี ส่งคำขอ BR-00025 ยืมโปรเจกเตอร์ Epson EB-X51 จำนวน 1 เครื่อง',                    'info',    0, NULL,                  '2026-11-12 10:15:00'),
(5, 3, 5, 'แจ้งเตือนรายการเกินกำหนดคืน', 'BR-00022 ไมโครโฟนไร้สาย Shure BLX เกินกำหนดคืนแล้ว 2 วัน',                                  'danger',  0, NULL,                  '2026-11-12 08:30:00'),
(6, 4, NULL, 'อุปกรณ์ส่งซ่อมบำรุง',    'ชุดลำโพงพกพา JBL EON One (EQ-005) ถูกปรับสถานะเป็นอยู่ระหว่างซ่อมบำรุง',                   'warning', 0, NULL,                  '2026-11-10 11:00:00');

INSERT INTO `audit_logs` (`log_id`, `actor_id`, `actor_name_snapshot`, `actor_role_snapshot`, `action`, `target_type`, `target_code`, `detail`, `created_at`) VALUES
(101, 4, 'วิชัย ผู้ดูแลระบบ', 'ผู้ดูแลระบบ',          'DISABLE_EQUIPMENT', 'equipment',      'EQ-007',   'ปรับสถานะแท็บเล็ต iPad Air เป็น งดให้บริการ เพื่อปรับปรุงซอฟต์แวร์', '2026-11-09 16:00:00'),
(102, 3, 'กนกวรรณ พัสดุ',    'เจ้าหน้าที่ดูแลอุปกรณ์', 'ISSUE_EQUIPMENT',   'borrow_request', 'BR-00023', 'จ่ายโปรเจกเตอร์ Epson EB-X51 จำนวน 1 เครื่อง สภาพก่อนยืม: ปกติ',     '2026-11-11 09:15:00'),
(103, 3, 'กนกวรรณ พัสดุ',    'เจ้าหน้าที่ดูแลอุปกรณ์', 'APPROVE_REQUEST',   'borrow_request', 'BR-00024', 'อนุมัติยืมโปรเจกเตอร์ Epson EB-X51 จำนวน 1 เครื่อง (รอส่งมอบ)',       '2026-11-11 13:45:00'),
(104, 3, 'กนกวรรณ พัสดุ',    'เจ้าหน้าที่ดูแลอุปกรณ์', 'PARTIAL_RETURN',    'borrow_request', 'BR-00020', 'รับคืนกล้อง Canon EOS R50 จำนวน 1 ชุด (สภาพปกติ) ค้างคืน 1 ชุด',        '2026-11-11 15:30:00');

INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`, `updated_by`) VALUES
('org_name',               'ศูนย์บริการครุภัณฑ์และโสตทัศนูปกรณ์', 'ชื่อหน่วยงานที่แสดงในระบบ', 4),
('max_borrow_days',        '7',                                      'จำนวนวันที่อนุญาตให้ยืมได้สูงสุดต่อคำขอ', 4),
('near_due_alert_days',    '1',                                      'จำนวนวันล่วงหน้าก่อนแจ้งเตือนใกล้ครบกำหนดคืน', 4),
('reserve_stock_on',       'approved',                               'จังหวะการกันยอดอุปกรณ์: approved=หลังอนุมัติ', 4),
('allow_cancel_status',    'pending',                                'สถานะคำขอที่อนุญาตให้ผู้ยืมยกเลิกได้เอง', 4),
('notify_web_enabled',     '1',                                      'เปิดใช้งานการแจ้งเตือนภายในเว็บไซต์ (1=เปิด, 0=ปิด)', 4),
('notify_email_enabled',   '0',                                      'เปิดใช้งานการแจ้งเตือนทางอีเมล (1=เปิด, 0=ปิด)', 4);
