# เอกสารออกแบบฐานข้อมูล (DATABASE.md)

**ระบบ:** ระบบยืม–คืนอุปกรณ์ (Equipment Borrowing and Returning System)  
**ฐานข้อมูล:** `chanudom_equipment_db` (MySQL 5.7+ / MariaDB 10.4+ บน XAMPP)  
**ชุดอักขระ:** `utf8mb4` / `utf8mb4_unicode_ci`  
**Storage Engine:** `InnoDB`  
**ไฟล์ SQL ที่เกี่ยวข้อง:** [schema.sql](schema.sql)  
**เอกสารอ้างอิง:** [chanudom-requirements.md](docs/chanudom-requirements.md) และ [chanudom-design.md](docs/chanudom-design.md)

---

## 1. การวิเคราะห์ข้อมูลที่ระบบจำเป็นต้องจัดเก็บ

จากการวิเคราะห์ความต้องการหลัก (`FR-01` ถึง `FR-12`), คุณสมบัติด้านคุณภาพ (`NFR-03`, `NFR-04`, `NFR-07`) และข้อมูลต้นแบบใน [mock-data.js](js/data/mock-data.js) ระบบต้องจัดเก็บข้อมูลหลัก 8 ส่วน ดังนี้

1. **ข้อมูลผู้ใช้งานและสิทธิ์ (`users`)** — จัดเก็บชื่อผู้ใช้, รหัสผ่านแบบแฮช, ชื่อ-นามสกุล, หน่วยงาน/สาขา, อีเมล, บทบาท (`borrower`, `staff`, `admin`) และสถานะการใช้งานบัญชี เพื่อแยกสิทธิ์การเข้าถึงเมนูและข้อมูลตาม `FR-01`, `NFR-03`, `NFR-07`
2. **ข้อมูลประเภทอุปกรณ์ (`categories`)** — จัดเก็บหมวดหมู่อุปกรณ์ เพื่อจัดกลุ่ม ค้นหา และกรองรายงานตามประเภทอุปกรณ์ (`FR-02`, `FR-03`, `FR-11`)
3. **ข้อมูลทะเบียนอุปกรณ์ (`equipment`)** — จัดเก็บรหัสอุปกรณ์, ชื่อ, ประเภท, จำนวนทั้งหมด, จำนวนซ่อมบำรุง, จำนวนชำรุด, สถานที่จัดเก็บ, สภาพ, สถานะ และสถานะเปิด/ปิดใช้งาน (`is_active`) ตาม `FR-02`
4. **ข้อมูลคำขอยืมและการส่งมอบ (`borrow_requests`)** — จัดเก็บคำขอยืม 1 รายการต่อ 1 ชนิดอุปกรณ์, จำนวนที่ขอ/อนุมัติ/จ่ายจริง, วัตถุประสงค์, วันที่ขอ/ยืม/กำหนดคืน, สถานะคำขอ, ข้อมูลผู้พิจารณาและเหตุผลกรณีปฏิเสธ, และข้อมูลการจ่ายอุปกรณ์จริงตาม `FR-04`, `FR-05`, `FR-06`, `FR-08`
5. **ข้อมูลการรับคืนและตรวจสภาพ (`borrow_returns`)** — แยกเก็บเป็นตารางลูกของคำขอยืม เพื่อรองรับการคืนบางส่วนหลายครั้ง (`partial_returned`), วันเวลาคืน, จำนวนคืนต่อครั้ง, สภาพหลังคืน และผู้ตรวจรับคืน (`FR-07`, `NFR-04`)
6. **ข้อมูลการแจ้งเตือน (`notifications`)** — จัดเก็บการแจ้งเตือนผลอนุมัติ, ใกล้ครบกำหนด, เกินกำหนด และการติดตามอ่าน (`is_read`) ตาม `FR-10`
7. **ข้อมูลบันทึกการดำเนินการ (`audit_logs`)** — จัดเก็บบันทึกการกระทำสำคัญ (อนุมัติ, ปฏิเสธ, จ่าย, รับคืน, แก้ไข/ปิดใช้งานอุปกรณ์, แก้ไขสิทธิ์ผู้ใช้) พร้อมผู้ดำเนินการและวันเวลา เพื่อตรวจสอบย้อนหลัง (`FR-12`)
8. **ข้อมูลการตั้งค่าระบบ (`system_settings`)** — จัดเก็บพารามิเตอร์กลางที่ผู้ดูแลระบบกำหนด เช่น จำนวนวันยืมสูงสุด, จำนวนวันแจ้งเตือนล่วงหน้า, และช่องทางแจ้งเตือน (`Section 2.1`, `FR-10`)

> **ขอบเขตที่ตัดออกตาม Requirements (`Section 6.4`):** ไม่มีตารางระบบค่าปรับ/ชำระเงิน, ไม่มีระบบคลังพัสดุ/บัญชีภายนอก และไม่มีข้อมูลติดตาม GPS/IoT

---

## 2. Entity, Attribute และเหตุผลในการออกแบบ

### เหตุผลเชิงสถาปัตยกรรมสำหรับโปรเจกต์ขนาดเล็ก (Design Rationale)

| ประเด็นการออกแบบ | แนวทางที่เลือก | เหตุผล |
|---|---|---|
| **แยก `borrow_returns` ออกจาก `borrow_requests`** | ความสัมพันธ์ `1:N` | หนึ่งคำขออาจมีการทยอยคืนบางส่วนหลายครั้ง (เช่น กรณี `BR-00020` ยืม 2 คืนก่อน 1) หากเก็บในตารางเดียวจะบันทึกประวัติแต่ละครั้งไม่ได้ และผิด 1NF |
| **ไม่เก็บ `available_qty` เป็นคอลัมน์ถาวร** | คำนวณผ่าน SQL View (`v_equipment_availability`) | ป้องกันข้อมูลยอดคงเหลือคลาดเคลื่อนเมื่อเกิดการอนุมัติ จ่าย หรือรับคืน (3NF และ `NFR-04`) |
| **ไม่สร้างตาราง `roles` แยก** | ใช้ `ENUM('borrower','staff','admin')` ใน `users` | ระบบมีบทบาทคงที่ 3 กลุ่มตาม `FR-01` ลดการ Join ที่ไม่จำเป็น เหมาะกับโปรเจกต์ขนาดเล็ก |
| **แยกข้อมูล "อนุมัติ" และ "จ่ายจริง"** | เก็บ `approved_qty` / `reviewed_*` แยกจาก `issued_qty` / `issued_*` | ตามกฎใน `FR-05` และ `FR-06` ที่การอนุมัติยังไม่ถือว่าเริ่มยืมจริง จนกว่าจะส่งมอบอุปกรณ์ |
| **ใช้ Surrogate PK (`INT UNSIGNED AUTO_INCREMENT`) + Business Code (`UNIQUE`)** | เช่น `equipment_id` คู่กับ `equipment_code` (`EQ-001`) | Foreign Key แบบตัวเลขทำงานเร็วและแก้ไขรหัสแสดงผลภายหลังได้โดยไม่กระทบความสัมพันธ์ |
| **Soft Disable แทนการลบจริง** | ใช้คอลัมน์ `is_active` ใน `users`, `categories`, `equipment` + `ON DELETE RESTRICT` | ปิดใช้งานอุปกรณ์หรือบัญชีได้โดยไม่ทำให้ประวัติการยืม–คืนเดิม (`FR-09`, `FR-12`) สูญหาย |
| **Snapshot ชื่อ/บทบาทใน `audit_logs`** | เก็บ `actor_name_snapshot` และ `actor_role_snapshot` | แม้ผู้ใช้เปลี่ยนชื่อหรือบทบาทในอนาคต บันทึกย้อนหลังยังคงสะท้อนผู้ดำเนินการ ณ เวลานั้น |

---

## 3. Database Schema และ Data Dictionary (Data Type, PK, FK)

### 3.1 ตาราง `users` (ผู้ใช้งานระบบ)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `user_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสอ้างอิงผู้ใช้ภายในระบบ |
| `user_code` | `VARCHAR(20)` | `NOT NULL`, **UNIQUE** | รหัสผู้ใช้แสดงผล เช่น `USR-001` |
| `username` | `VARCHAR(50)` | `NOT NULL`, **UNIQUE** | ชื่อบัญชีสำหรับเข้าสู่ระบบ |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | รหัสผ่านแบบแฮช (`password_hash()` ใน PHP) |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | ชื่อ-นามสกุลผู้ใช้งาน |
| `department` | `VARCHAR(120)` | `NOT NULL DEFAULT '-'` | สาขา / หน่วยงาน |
| `email` | `VARCHAR(150)` | `NULL`, **UNIQUE** | อีเมลสำหรับแจ้งเตือน (ถ้ามี) |
| `role` | `ENUM('borrower','staff','admin')` | `NOT NULL DEFAULT 'borrower'` | บทบาท: ผู้ยืม, เจ้าหน้าที่, ผู้ดูแลระบบ |
| `is_active` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | `1`=ใช้งาน, `0`=ระงับการใช้งาน |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่สร้างบัญชี |
| `updated_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | วันเวลาที่แก้ไขล่าสุด |

### 3.2 ตาราง `categories` (ประเภทอุปกรณ์)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `category_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสอ้างอิงประเภทอุปกรณ์ |
| `category_code` | `VARCHAR(20)` | `NOT NULL`, **UNIQUE** | รหัสประเภท เช่น `CAT-01` |
| `category_name` | `VARCHAR(100)` | `NOT NULL`, **UNIQUE** | ชื่อประเภทอุปกรณ์ |
| `is_active` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | `1`=ใช้งาน, `0`=ปิดใช้งาน |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่สร้าง |
| `updated_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | วันเวลาที่แก้ไขล่าสุด |

### 3.3 ตาราง `equipment` (ทะเบียนอุปกรณ์)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `equipment_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสอ้างอิงอุปกรณ์ภายในระบบ |
| `equipment_code` | `VARCHAR(30)` | `NOT NULL`, **UNIQUE** | รหัสอุปกรณ์ เช่น `EQ-001` |
| `equipment_name` | `VARCHAR(150)` | `NOT NULL`, **INDEX** | ชื่ออุปกรณ์ |
| `category_id` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `categories(category_id)` | ประเภทอุปกรณ์ (`ON UPDATE CASCADE ON DELETE RESTRICT`) |
| `total_qty` | `INT UNSIGNED` | `NOT NULL DEFAULT 0` | จำนวนทั้งหมดในคลัง |
| `maintenance_qty` | `INT UNSIGNED` | `NOT NULL DEFAULT 0` | จำนวนที่อยู่ระหว่างซ่อมบำรุง |
| `damaged_qty` | `INT UNSIGNED` | `NOT NULL DEFAULT 0` | จำนวนที่ชำรุดใช้งานไม่ได้ |
| `location` | `VARCHAR(150)` | `NOT NULL` | สถานที่จัดเก็บ |
| `condition_note` | `VARCHAR(255)` | `NOT NULL DEFAULT 'ปกติ'` | รายละเอียดสภาพโดยรวม |
| `status` | `ENUM('available','borrowed','maintenance','damaged','disabled')` | `NOT NULL DEFAULT 'available'` | สถานะอุปกรณ์ (ดูตารางแปลงค่าหัวข้อ 3.9) |
| `description` | `TEXT` | `NULL` | รายละเอียดและอุปกรณ์ประกอบ |
| `is_active` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | `1`=เปิดใช้งาน, `0`=ปิดใช้งาน |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่เพิ่มข้อมูล |
| `updated_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | วันเวลาที่แก้ไขล่าสุด |

**Check Constraint:** `maintenance_qty + damaged_qty <= total_qty`

### 3.4 ตาราง `borrow_requests` (คำขอยืมและการจ่ายอุปกรณ์)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `request_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสอ้างอิงคำขอยืม |
| `request_code` | `VARCHAR(20)` | `NOT NULL`, **UNIQUE** | เลขที่คำขอ เช่น `BR-00025` |
| `borrower_id` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `users(user_id)` | ผู้ยืม (`ON DELETE RESTRICT`) |
| `equipment_id` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `equipment(equipment_id)` | อุปกรณ์ที่ขอยืม (`ON DELETE RESTRICT`) |
| `requested_qty` | `INT UNSIGNED` | `NOT NULL` | จำนวนที่ผู้ยืมร้องขอ (`>= 1`) |
| `approved_qty` | `INT UNSIGNED` | `NOT NULL DEFAULT 0` | จำนวนที่อนุมัติ (`<= requested_qty`) |
| `issued_qty` | `INT UNSIGNED` | `NOT NULL DEFAULT 0` | จำนวนที่จ่ายมอบจริง (`<= approved_qty`) |
| `purpose` | `VARCHAR(500)` | `NOT NULL` | วัตถุประสงค์การใช้งาน (สอดคล้องกับ `php/borrow-request-handler.php`) |
| `request_date` | `DATE` | `NOT NULL` | วันที่ส่งคำขอ |
| `borrow_date` | `DATE` | `NOT NULL` | วันที่ต้องการยืม |
| `due_date` | `DATE` | `NOT NULL` | วันที่กำหนดคืน (`>= borrow_date`) |
| `status` | `ENUM('pending','approved','rejected','cancelled','borrowing','partial_returned','returned','overdue')` | `NOT NULL DEFAULT 'pending'` | สถานะคำขอยืม (ดูตารางแปลงค่าหัวข้อ 3.9) |
| `reviewed_by` | `INT UNSIGNED` | `NULL`, **FK** -> `users(user_id)` | เจ้าหน้าที่ผู้พิจารณา (`ON DELETE SET NULL`) |
| `reviewed_at` | `DATETIME` | `NULL` | วันเวลาที่อนุมัติ/ปฏิเสธ |
| `reject_reason` | `VARCHAR(500)` | `NULL` | เหตุผลกรณีไม่อนุมัติ |
| `issued_by` | `INT UNSIGNED` | `NULL`, **FK** -> `users(user_id)` | เจ้าหน้าที่ผู้จ่ายอุปกรณ์ (`ON DELETE SET NULL`) |
| `issued_at` | `DATETIME` | `NULL` | วันเวลาที่ส่งมอบอุปกรณ์จริง |
| `condition_before` | `VARCHAR(100)` | `NULL` | สภาพอุปกรณ์ก่อนยืม |
| `issue_note` | `VARCHAR(500)` | `NULL` | หมายเหตุประกอบการจ่ายอุปกรณ์ |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่บันทึก |
| `updated_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | วันเวลาที่แก้ไขล่าสุด |

**Check Constraints:** `requested_qty >= 1 AND approved_qty <= requested_qty AND issued_qty <= approved_qty` และ `due_date >= borrow_date`

### 3.5 ตาราง `borrow_returns` (รายการรับคืนอุปกรณ์)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `return_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสอ้างอิงการรับคืน |
| `request_id` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `borrow_requests(request_id)` | คำขอยืมที่รับคืน (`ON DELETE RESTRICT`) |
| `received_by` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `users(user_id)` | เจ้าหน้าที่ผู้ตรวจรับคืน (`ON DELETE RESTRICT`) |
| `returned_at` | `DATETIME` | `NOT NULL` | วันเวลาที่รับคืน |
| `returned_qty` | `INT UNSIGNED` | `NOT NULL` | จำนวนที่รับคืนในครั้งนี้ (`>= 1`) |
| `condition_after` | `ENUM('normal','damaged','lost')` | `NOT NULL DEFAULT 'normal'` | สภาพหลังคืน (`normal`=ปกติ, `damaged`=ชำรุด, `lost`=สูญหาย) |
| `return_note` | `VARCHAR(500)` | `NULL` | หมายเหตุการรับคืน/ความเสียหาย |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่บันทึกรายการ |

**Check Constraint:** `returned_qty >= 1`

### 3.6 ตาราง `notifications` (การแจ้งเตือน)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `notification_id` | `INT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสการแจ้งเตือน |
| `user_id` | `INT UNSIGNED` | `NOT NULL`, **FK** -> `users(user_id)` | ผู้รับการแจ้งเตือน (`ON DELETE CASCADE`) |
| `request_id` | `INT UNSIGNED` | `NULL`, **FK** -> `borrow_requests(request_id)` | คำขอที่เกี่ยวข้อง (`ON DELETE SET NULL`) |
| `title` | `VARCHAR(150)` | `NOT NULL` | หัวข้อการแจ้งเตือน |
| `message` | `TEXT` | `NOT NULL` | ข้อความแจ้งเตือน |
| `severity` | `ENUM('info','success','warning','danger','neutral')` | `NOT NULL DEFAULT 'info'` | ระดับสี/ความสำคัญใน UI |
| `is_read` | `TINYINT(1)` | `NOT NULL DEFAULT 0` | `0`=ยังไม่อ่าน, `1`=อ่านแล้ว |
| `read_at` | `DATETIME` | `NULL` | วันเวลาที่อ่าน |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่สร้างแจ้งเตือน |

### 3.7 ตาราง `audit_logs` (บันทึกประวัติการดำเนินการ)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `log_id` | `BIGINT UNSIGNED` | **PK**, `AUTO_INCREMENT` | รหัสบันทึกกิจกรรม |
| `actor_id` | `INT UNSIGNED` | `NULL`, **FK** -> `users(user_id)` | ผู้ดำเนินการ (`ON DELETE SET NULL`) |
| `actor_name_snapshot` | `VARCHAR(120)` | `NOT NULL` | ชื่อผู้ดำเนินการ ณ เวลาที่เกิดเหตุการณ์ |
| `actor_role_snapshot` | `VARCHAR(50)` | `NOT NULL` | บทบาท ณ เวลาที่เกิดเหตุการณ์ |
| `action` | `VARCHAR(80)` | `NOT NULL` | รหัสการกระทำ เช่น `APPROVE_REQUEST` |
| `target_type` | `ENUM('user','category','equipment','borrow_request','borrow_return','system_setting')` | `NOT NULL` | ประเภทข้อมูลเป้าหมาย |
| `target_code` | `VARCHAR(50)` | `NOT NULL` | รหัสเป้าหมาย เช่น `BR-00024`, `EQ-007` |
| `detail` | `TEXT` | `NOT NULL` | รายละเอียดการเปลี่ยนแปลง |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | วันเวลาที่เกิดเหตุการณ์ |

### 3.8 ตาราง `system_settings` (การตั้งค่าระบบ)

| คอลัมน์ | Data Type | Constraint / Key | คำอธิบาย |
|---|---|---|---|
| `setting_key` | `VARCHAR(60)` | **PK** | คีย์การตั้งค่า |
| `setting_value` | `VARCHAR(255)` | `NOT NULL` | ค่าที่กำหนด |
| `description` | `VARCHAR(255)` | `NULL` | คำอธิบายการตั้งค่า |
| `updated_by` | `INT UNSIGNED` | `NULL`, **FK** -> `users(user_id)` | ผู้ดูแลระบบที่แก้ไขล่าสุด (`ON DELETE SET NULL`) |
| `updated_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | วันเวลาที่ปรับปรุงล่าสุด |

### 3.9 ตารางแปลงรหัสสถานะใน DB กับข้อความภาษาไทย

ใช้รหัสภาษาอังกฤษในฐานข้อมูลเพื่อความเสถียรของโค้ด PHP/SQL และแสดงผลภาษาไทยใน UI ตามหัวข้อ `3.1` ของ [chanudom-requirements.md](docs/chanudom-requirements.md):

| กลุ่มสถานะ | ค่าในฐานข้อมูล (`ENUM`) | ข้อความแสดงผลภาษาไทย |
|---|---|---|
| **equipment.status** | `available` | พร้อมให้ยืม |
| **equipment.status** | `borrowed` | ถูกยืม |
| **equipment.status** | `maintenance` | อยู่ระหว่างซ่อมบำรุง |
| **equipment.status** | `damaged` | ชำรุด |
| **equipment.status** | `disabled` | งดให้บริการ |
| **borrow_requests.status** | `pending` | รอพิจารณา |
| **borrow_requests.status** | `approved` | อนุมัติ |
| **borrow_requests.status** | `rejected` | ไม่อนุมัติ |
| **borrow_requests.status** | `cancelled` | ยกเลิก |
| **borrow_requests.status** | `borrowing` | กำลังยืม |
| **borrow_requests.status** | `partial_returned` | คืนบางส่วน |
| **borrow_requests.status** | `returned` | คืนแล้ว |
| **borrow_requests.status** | `overdue` | เกินกำหนด |

---

## 4. ER Diagram

```mermaid
erDiagram
    CATEGORIES ||--o{ EQUIPMENT : "categorizes"
    USERS ||--o{ BORROW_REQUESTS : "borrows"
    USERS ||--o{ BORROW_REQUESTS : "reviews"
    USERS ||--o{ BORROW_REQUESTS : "issues"
    EQUIPMENT ||--o{ BORROW_REQUESTS : "requested_in"
    BORROW_REQUESTS ||--o{ BORROW_RETURNS : "has_returns"
    USERS ||--o{ BORROW_RETURNS : "receives"
    USERS ||--o{ NOTIFICATIONS : "receives"
    BORROW_REQUESTS ||--o{ NOTIFICATIONS : "triggers"
    USERS ||--o{ AUDIT_LOGS : "performs"
    USERS ||--o{ SYSTEM_SETTINGS : "updates"

    USERS {
        int user_id PK
        varchar user_code UK
        varchar username UK
        varchar password_hash
        varchar full_name
        varchar department
        varchar email UK
        enum role
        tinyint is_active
    }

    CATEGORIES {
        int category_id PK
        varchar category_code UK
        varchar category_name UK
        tinyint is_active
    }

    EQUIPMENT {
        int equipment_id PK
        varchar equipment_code UK
        varchar equipment_name
        int category_id FK
        int total_qty
        int maintenance_qty
        int damaged_qty
        varchar location
        varchar condition_note
        enum status
        tinyint is_active
    }

    BORROW_REQUESTS {
        int request_id PK
        varchar request_code UK
        int borrower_id FK
        int equipment_id FK
        int requested_qty
        int approved_qty
        int issued_qty
        varchar purpose
        date request_date
        date borrow_date
        date due_date
        enum status
        int reviewed_by FK
        datetime reviewed_at
        varchar reject_reason
        int issued_by FK
        datetime issued_at
        varchar condition_before
    }

    BORROW_RETURNS {
        int return_id PK
        int request_id FK
        int received_by FK
        datetime returned_at
        int returned_qty
        enum condition_after
        varchar return_note
    }

    NOTIFICATIONS {
        int notification_id PK
        int user_id FK
        int request_id FK
        varchar title
        text message
        enum severity
        tinyint is_read
        datetime read_at
    }

    AUDIT_LOGS {
        bigint log_id PK
        int actor_id FK
        varchar actor_name_snapshot
        varchar actor_role_snapshot
        varchar action
        enum target_type
        varchar target_code
        text detail
    }

    SYSTEM_SETTINGS {
        varchar setting_key PK
        varchar setting_value
        varchar description
        int updated_by FK
    }
```

---

## 5. คำสั่ง SQL, Views และการนำไปใช้งานบน XAMPP

คำสั่ง SQL ทั้งหมดสำหรับสร้างฐานข้อมูล `chanudom_equipment_db`, ตารางทั้ง 8 ตาราง, Constraints, Indexes, Views และข้อมูลจำลอง อยู่ในไฟล์ [schema.sql](schema.sql)

### Views สำหรับช่วย Query ข้อมูลคงเหลือและประวัติการคืน

1. **`v_borrow_request_summary`** — รวมข้อมูลผู้ยืม, อุปกรณ์, ยอดคืนสะสม (`returned_qty`), ยอดชำรุด/สูญหาย และยอดค้างคืน (`remaining_qty`)
2. **`v_equipment_availability`** — คำนวณ `reserved_qty` (คำขอสถานะ `approved`), `active_issued_qty` (คำขอสถานะ `borrowing`, `partial_returned`, `overdue`) และ `available_qty` แบบ Real-time โดยไม่ซ้ำซ้อน

### วิธี Import ผ่าน XAMPP

1. เปิด **Apache** และ **MySQL** ใน XAMPP Control Panel
2. เข้า `http://localhost/phpmyadmin` -> แท็บ **Import** -> เลือกไฟล์ `schema.sql` แล้วกด **Go**
3. หรือรันผ่าน Command Prompt / PowerShell:
   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root < C:\xampp\htdocs\chanudom-mba\schema.sql
   ```

---

## 6. ข้อมูลจำลองสำหรับทดสอบ (Seed Data)

ไฟล์ [schema.sql](schema.sql) บรรจุชุดข้อมูลทดสอบที่สอดคล้องกับ [mock-data.js](js/data/mock-data.js) เพื่อทดสอบทุกสถานะของระบบได้ทันที:

- **ประเภทอุปกรณ์ (`categories`):** 5 หมวดหมู่ (`CAT-01` ถึง `CAT-05`)
- **ผู้ใช้งาน (`users`):** 4 บัญชี (รหัสผ่านทดสอบทุกบัญชีคือ `123456` แฮชด้วย bcrypt `$2y$10$...`):
  - `somchai.s` (`borrower`), `nattapong.k` (`borrower`), `kanokwan.p` (`staff`), `admin.sys` (`admin`)
- **อุปกรณ์ (`equipment`):** 7 รายการ (`EQ-001` ถึง `EQ-007`) ครอบคลุมกรณีพร้อมให้ยืม, ถูกยืมครบ (`EQ-002`), มีซ่อมบำรุงบางส่วน (`EQ-003`), ซ่อมบำรุงทั้งชุด (`EQ-005`), ชำรุดบางส่วน (`EQ-006`) และปิดใช้งาน (`EQ-007`)
- **คำขอยืม (`borrow_requests`):** 8 รายการ (`BR-00017`, `BR-00018`, `BR-00020` ถึง `BR-00025`) ครอบคลุมสถานะ `rejected`, `returned`, `partial_returned`, `borrowing`, `overdue`, `approved` และ `pending`
- **ประวัติการคืน (`borrow_returns`):** 2 รายการ (คืนครบของ `BR-00018` และคืนบางส่วน 1 จาก 2 ชุดของ `BR-00020`)
- **แจ้งเตือน (`notifications`):** 6 รายการ (`NTF-001` ถึง `NTF-006`)
- **บันทึกกิจกรรม (`audit_logs`):** 4 รายการ (`LOG-101` ถึง `LOG-104`)
- **การตั้งค่าระบบ (`system_settings`):** 7 คีย์ตั้งค่าพื้นฐาน

---

## 7. ตรวจสอบความสอดคล้องกับ Functional Requirements และ NFR

| รหัส | ความต้องการ | ตาราง/กลไกที่รองรับ | สถานะ |
|---|---|---|---|
| **FR-01** | เข้าสู่ระบบและจัดการสิทธิ์ | `users` (`username`, `password_hash`, `role`, `is_active`) | ครบถ้วน |
| **FR-02** | จัดการข้อมูลอุปกรณ์ | `categories`, `equipment` (รหัส, ชื่อ, ประเภท, จำนวน, สถานที่, สภาพ, `is_active`) | ครบถ้วน |
| **FR-03** | ค้นหาและตรวจสอบอุปกรณ์ | `equipment` + Index ชื่อ/รหัส/สถานะ + `v_equipment_availability` | ครบถ้วน |
| **FR-04** | ส่งคำขอยืมอุปกรณ์ | `borrow_requests` (`equipment_id`, `requested_qty`, `purpose`, `borrow_date`, `due_date`) | ครบถ้วน |
| **FR-05** | พิจารณาคำขอยืม | `borrow_requests` (`status`, `approved_qty`, `reviewed_by`, `reviewed_at`, `reject_reason`) + ตรวจยอดใน Transaction | ครบถ้วน |
| **FR-06** | บันทึกการจ่ายอุปกรณ์ | `borrow_requests` (`issued_qty`, `issued_by`, `issued_at`, `condition_before`, `issue_note`) | ครบถ้วน |
| **FR-07** | บันทึกการคืนอุปกรณ์ | `borrow_returns` (`returned_at`, `returned_qty`, `condition_after`, `return_note`, `received_by`) | ครบถ้วน |
| **FR-08** | ติดตามสถานะและกำหนดคืน | `borrow_requests` (`due_date`, `status`) + `v_borrow_request_summary` + Index `(due_date, status)` | ครบถ้วน |
| **FR-09** | ดูประวัติการยืม–คืน | `borrow_requests` + `borrow_returns` กรองตาม `borrower_id`, `equipment_id`, ช่วงวันที่ | ครบถ้วน |
| **FR-10** | แจ้งเตือน | `notifications` (`user_id`, `request_id`, `title`, `message`, `severity`, `is_read`) + `system_settings` | ครบถ้วน |
| **FR-11** | รายงานและสรุปข้อมูล | `v_equipment_availability`, `v_borrow_request_summary`, `categories`, `equipment` | ครบถ้วน |
| **FR-12** | บันทึกประวัติการดำเนินการ | `audit_logs` (`actor_id`, snapshot, `action`, `target_type`, `target_code`, `detail`, `created_at`) | ครบถ้วน |
| **NFR-03** | ความปลอดภัย | `password_hash` (`VARCHAR(255)`), `users.role`, แยกสิทธิ์ Query ใน Backend | รองรับระดับ DB |
| **NFR-04** | ความถูกต้องของข้อมูล | `InnoDB` Transaction (`SELECT ... FOR UPDATE`), `CHECK` constraints, FK `RESTRICT`, View คำนวณยอด | รองรับระดับ DB |
| **NFR-07** | ความเป็นส่วนตัว | เก็บเฉพาะข้อมูลที่จำเป็น และจำกัดการ Query ด้วย `borrower_id` / `role` | รองรับระดับ DB |

---

## 8. สมมติฐานและประเด็นที่ควรยืนยันก่อนพัฒนา PHP Backend

อ้างอิงจาก [chanudom-requirements.md](docs/chanudom-requirements.md) หัวข้อ `6.3` และ [chanudom-design.md](docs/chanudom-design.md) หัวข้อ `2.5` / `7.3` ผู้ออกแบบฐานข้อมูลได้ตั้งสมมติฐานต่อไปนี้เพื่อให้สอดคล้องกับขนาดโปรเจกต์:

1. **หนึ่งคำขอต่อหนึ่งชนิดอุปกรณ์ (`1 Request : 1 Equipment`):** ยึดตาม `mock-data.js` (`allowMultiEquipmentPerRequest: false`) หากหน่วยงานต้องการยืมหลายชนิดอุปกรณ์ในใบคำขอเดียวในอนาคต สามารถแตก `borrow_request_items` ออกเป็นตารางลูกได้
2. **ติดตามสต็อกแบบจำนวนรวม (Batch Quantity) แทนรหัสครุภัณฑ์รายชิ้น (Serial Number):** เหมาะกับหน่วยงานขนาดเล็ก หากต้องการระบุหมายเลขเครื่องรายชิ้นในอนาคต ต้องเพิ่มตาราง `equipment_units`
3. **จังหวะกันยอดอุปกรณ์ (`Reserve Stock`):** คำขอสถานะ `approved` จะถูกกันยอด (`reserved_qty`) ทันทีเพื่อป้องกันการอนุมัติซ้อน ส่วนคำขอ `pending` ยังไม่กันยอดแต่ตรวจสอบความพอของสต็อกตอนส่งคำขอและตอนอนุมัติ
4. **การยกเลิกคำขอ (`cancelled`):** อนุญาตให้ผู้ยืมยกเลิกคำขอได้เองเฉพาะขณะที่สถานะเป็น `pending` เท่านั้น (ควบคุมใน `system_settings`)
5. **การรับคืนไม่ครบ (`partial_returned`):** เพิ่มสถานะ `partial_returned` นอกเหนือจากรายชื่อแนะนำในหัวข้อ `3.1` เพื่อรองรับเงื่อนไข `US-04` ที่ห้ามปิดรายการเป็น `returned` จนกว่า `SUM(returned_qty) = issued_qty`
6. **ช่องทางแจ้งเตือนและค่าปรับ:** เริ่มต้นด้วยระบบแจ้งเตือนภายในเว็บไซต์ (`notifications`) และเก็บ `email` เป็นทางเลือก ส่วนค่าปรับหรือการชดใช้ความเสียหายยังอยู่นอกขอบเขต (`Section 6.4`)

### ข้อคำถามที่ควรยืนยันกับผู้ใช้งานจริงก่อนเริ่มเขียน PHP

1. อนุญาตให้ผู้ยืม 1 คนยื่นคำขอค้างซ้อนกันได้สูงสุดกี่รายการ และยืมอุปกรณ์ชนิดเดียวกันพร้อมกันได้หรือไม่
2. กรณีคืนอุปกรณ์ในสภาพ `damaged` หรือ `lost` ระบบควรปรับเพิ่ม `maintenance_qty` / `damaged_qty` ในตาราง `equipment` โดยอัตโนมัติทันทีหรือไม่
3. ต้องการให้สถานะ `overdue` อัปเดตอัตโนมัติผ่าน Scheduled Job / Cron หรือคำนวณเทียบ `CURDATE() > due_date` ขณะเปิดหน้าเว็บ
4. ต้องการเก็บข้อมูลรหัสนักศึกษา/รหัสบุคลากรเพิ่มเติมในตาราง `users` แยกจาก `user_code` หรือไม่
