import { config } from 'dotenv';
import express from 'express';
import type { RowDataPacket } from 'mysql2';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { database } from './db.js';
import { KPI_QUERY } from './query.js';

const sourceEnv = new URL('./environments/api.env', import.meta.url);
const builtEnv = new URL('../environments/api.env', import.meta.url);
config({ path: fileURLToPath(existsSync(sourceEnv) ? sourceEnv : builtEnv) });

interface KpiRow extends RowDataPacket {
  kpi_no: number;
  kpi_name: string;
  tmlt_code: string;
  kind: 'U' | 'D' | 'S';
  period: string;
  a: number;
  b: number;
}

const app = express();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (value: unknown): value is string =>
  typeof value === 'string' && datePattern.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

app.get('/rlu-dashboard/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/rlu-dashboard/api/kpis', async (req, res) => {
  const { start, end } = req.query;
  if (!validDate(start) || !validDate(end)) {
    res.status(400).json({ error: 'กรุณาระบุวันที่เริ่มและสิ้นสุดในรูปแบบ YYYY-MM-DD' });
    return;
  }
  const days = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
  if (days < 0 || days > 365) {
    res.status(400).json({ error: 'ช่วงวันที่ต้องเรียงตามลำดับและยาวไม่เกิน 366 วัน' });
    return;
  }
  try {
    const [rows] = await database().execute<KpiRow[]>(KPI_QUERY, [start, end]);
    res.json({ start, end, items: rows.map(({ kpi_no, kpi_name, tmlt_code, kind, period, a, b }) => ({
      kpiNo: kpi_no, name: kpi_name, tmltCode: tmlt_code, kind,
      period, numerator: Number(a), denominator: Number(b),
      percent: Number(b) > 0 ? Math.round((Number(a) / Number(b)) * 10000) / 100 : null,
    })) });
  } catch (error) {
    console.error('KPI query failed:', error);
    res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลตัวชี้วัดได้ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูลและลองอีกครั้ง' });
  }
});

const port = Number(process.env.API_PORT || 3001);
app.listen(port, '127.0.0.1', () => console.log(`RLU API listening on 127.0.0.1:${port}`));
