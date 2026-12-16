import mysql from 'mysql2/promise';

let pool: mysql.Pool | undefined;

export function database(): mysql.Pool {
  if (!pool) {
    const databaseName = process.env.DB_DATABASE || process.env.DB_NAME;
    if (!databaseName || !process.env.DB_USER) {
      throw new Error('ยังไม่ได้ตั้งค่า DB_DATABASE และ DB_USER สำหรับ API');
    }
    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || '',
      database: databaseName,
      waitForConnections: true,
      connectionLimit: 5,
      dateStrings: true,
    });
  }
  return pool;
}
