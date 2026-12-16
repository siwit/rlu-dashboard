export interface KpiPoint {
  kpiNo: number;
  name: string;
  tmltCode: string;
  kind: 'U' | 'D' | 'S';
  period: string;
  numerator: number;
  denominator: number;
  percent: number | null;
}

export interface KpiResponse {
  start: string;
  end: string;
  items: KpiPoint[];
}

export const kpiLabels: Record<number, { name: string; group: string; metric: string }> = {
  1: { name: 'HbA1c', group: 'ผู้ป่วยเบาหวาน', metric: 'ตรวจอย่างน้อย 1 ครั้ง' },
  2: { name: 'LDL-C', group: 'ผู้ป่วยเบาหวาน', metric: 'ตรวจอย่างน้อย 1 ครั้ง' },
  3: { name: 'Creatinine', group: 'ผู้ป่วยเบาหวาน', metric: 'ตรวจอย่างน้อย 1 ครั้ง' },
  4: { name: 'HbA1c', group: 'ผู้ป่วยเบาหวาน', metric: 'ตรวจซ้ำภายใน 90 วัน' },
  5: { name: 'LDL-C', group: 'ผู้ป่วยเบาหวาน', metric: 'ตรวจซ้ำภายใน 90 วัน' },
  6: { name: 'Total Cholesterol', group: 'ผู้ป่วยสัญชาติไทย', metric: 'ตรวจซ้ำภายใน 90 วัน' },
  7: { name: 'Triglycerides', group: 'ผู้ป่วยสัญชาติไทย', metric: 'ตรวจซ้ำภายใน 90 วัน' },
};
