<?php
declare(strict_types=1);

/**
 * ไฟล์ตั้งค่าและการเชื่อมต่อฐานข้อมูลด้วย PDO (Vanilla PHP)
 * -------------------------------------------------------------------------
 * แนวทางความปลอดภัย:
 * - ไม่ฝังรหัสผ่านจริงของระบบ Production ไว้ในไฟล์ Source Code
 * - รองรับการตั้งค่าผ่าน Environment Variables (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS)
 *   หรือไฟล์ config/database.local.php (ซึ่งถูกแยกออกใน .gitignore)
 * - หากไม่พบค่าตั้งต้นข้างต้น จะใช้ค่ามาตรฐานสำหรับพัฒนาใน XAMPP บน localhost เท่านั้น
 */

/**
 * อ่านค่ากำหนดการเชื่อมต่อฐานข้อมูลจากไฟล์ local config หรือ Environment Variables
 *
 * @return array{host:string,port:string,dbname:string,charset:string,username:string,password:string}
 */
function getDbConfig(): array
{
    $config = [
        'host'     => getenv('DB_HOST') ?: '127.0.0.1',
        'port'     => getenv('DB_PORT') ?: '3306',
        'dbname'   => getenv('DB_NAME') ?: 'chanudom_equipment_db',
        'charset'  => getenv('DB_CHARSET') ?: 'utf8mb4',
        'username' => getenv('DB_USER') ?: 'root',
        'password' => getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : '',
    ];

    $localOverridePath = __DIR__ . '/database.local.php';
    if (is_file($localOverridePath)) {
        $localConfig = require $localOverridePath;
        if (is_array($localConfig)) {
            foreach ($config as $key => $defaultValue) {
                if (array_key_exists($key, $localConfig) && $localConfig[$key] !== null) {
                    $config[$key] = (string) $localConfig[$key];
                }
            }
        }
    }

    return $config;
}

/**
 * สร้างและคืนค่า PDO Instance สำหรับเชื่อมต่อ MySQL/MariaDB
 * ใช้รูปแบบ Singleton ต่อ 1 Request เพื่อไม่ให้เปิดการเชื่อมต่อซ้ำซ้อน
 *
 * @throws PDOException เมื่อเชื่อมต่อฐานข้อมูลไม่สำเร็จ
 */
function getDbConnection(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = getDbConfig();
    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        $cfg['host'],
        $cfg['port'],
        $cfg['dbname'],
        $cfg['charset']
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, $cfg['username'], $cfg['password'], $options);
    $pdo->exec("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_unicode_ci'");

    return $pdo;
}
