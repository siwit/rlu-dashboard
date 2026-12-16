// Adapted from "ตัวชี้วัด RLU 70 .txt". Cohort, TMLT codes, confirmed
// nonempty results, distinct patients, and 90-day lookback match the source.
// The source's fiscal year window is replaced by the requested inclusive date
// range. Monthly underuse denominators exclude only earlier tests in that range.
export const KPI_QUERY = `
WITH RECURSIVE
par AS (
  SELECT CAST(? AS DATE) AS d0, DATE_ADD(CAST(? AS DATE), INTERVAL 1 DAY) AS d1
),
months AS (
  SELECT CAST(DATE_FORMAT(d0, '%Y-%m-01') AS DATE) AS month_start FROM par
  UNION ALL
  SELECT DATE_ADD(month_start, INTERVAL 1 MONTH)
  FROM months CROSS JOIN par
  WHERE DATE_ADD(month_start, INTERVAL 1 MONTH) < par.d1
),
periods AS (
  SELECT month_start, DATE_ADD(month_start, INTERVAL 1 MONTH) AS next_month,
         DATE_FORMAT(month_start, '%Y-%m') AS period, 0 AS is_total
  FROM months
  UNION ALL
  SELECT NULL, NULL, 'total', 1 FROM par
),
cohort AS (
  SELECT DISTINCT cm.hn
  FROM clinicmember cm
  JOIN patient cp ON cp.hn = cm.hn
  WHERE cm.clinic = '001'
    AND (cm.clinic_member_status_id IS NULL OR cm.clinic_member_status_id NOT IN (2, 12))
    AND cp.chwpart = '30' AND cp.amppart = '27'
    AND cp.nationality = '99'
    AND LENGTH(TRIM(cp.cid)) = 13
    AND (cp.death IS NULL OR cp.death <> 'Y')
),
tests AS (
  SELECT DISTINCT h.hn, DATE(h.order_date) AS d, l.tmlt_code,
         (r.hn IS NOT NULL) AS incohort
  FROM lab_head h
  JOIN lab_order o ON o.lab_order_number = h.lab_order_number
  JOIN lab_items l ON l.lab_items_code = o.lab_items_code
  JOIN patient pt ON pt.hn = h.hn AND pt.nationality = '99'
  LEFT JOIN cohort r ON r.hn = h.hn
  CROSS JOIN par p
  WHERE l.tmlt_code IN ('320131', '320073', '320055', '320070', '320072')
    AND h.confirm_report = 'Y'
    AND TRIM(o.lab_order_result) <> ''
    AND h.order_date >= p.d0 AND h.order_date < p.d1
    AND (l.tmlt_code IN ('320070', '320072') OR r.hn IS NOT NULL)
),
ev AS (
  SELECT t.hn, t.d, t.tmlt_code, t.incohort, f.fd,
    CASE WHEN t.tmlt_code <> '320055' THEN EXISTS (
      SELECT 1
      FROM lab_head rh
      JOIN lab_order ro ON ro.lab_order_number = rh.lab_order_number
      JOIN lab_items rl ON rl.lab_items_code = ro.lab_items_code
      WHERE rh.hn = t.hn AND rl.tmlt_code = t.tmlt_code
        AND rh.confirm_report = 'Y' AND TRIM(ro.lab_order_result) <> ''
        AND DATE(rh.order_date) >= t.d - INTERVAL 90 DAY
        AND DATE(rh.order_date) < t.d
    ) ELSE 0 END AS rep
  FROM tests t
  JOIN (SELECT hn, tmlt_code, MIN(d) AS fd FROM tests GROUP BY hn, tmlt_code) f
    ON f.hn = t.hn AND f.tmlt_code = t.tmlt_code
),
kpis AS (
  SELECT 1 AS kpi_no, 'DM HbA1c at least 1 per year (>=70)' AS kpi_name, '320131' AS tmlt_code, 'U' AS kind
  UNION ALL SELECT 2, 'DM LDL-C at least 1 per year (>=70)', '320073', 'U'
  UNION ALL SELECT 3, 'DM Creatinine at least 1 per year (>=70)', '320055', 'U'
  UNION ALL SELECT 4, 'DM HbA1c repeat within 90 days (<=5)', '320131', 'D'
  UNION ALL SELECT 5, 'DM LDL-C repeat within 90 days (<=5)', '320073', 'D'
  UNION ALL SELECT 6, 'Total Cholesterol repeat within 90 days (<=5)', '320070', 'S'
  UNION ALL SELECT 7, 'Triglycerides repeat within 90 days (<=5)', '320072', 'S'
)
SELECT k.kpi_no, k.kpi_name, k.tmlt_code, k.kind, p.period,
  CASE WHEN k.kind = 'U' THEN
    c.n - COUNT(DISTINCT CASE WHEN p.is_total = 0 AND e.fd < p.month_start THEN e.hn END)
  ELSE COUNT(DISTINCT e.hn) END AS b,
  CASE WHEN k.kind = 'U' THEN
    COUNT(DISTINCT CASE WHEN p.is_total = 1 OR
      (e.fd >= p.month_start AND e.fd < p.next_month) THEN e.hn END)
  ELSE COUNT(DISTINCT CASE WHEN e.rep = 1 THEN e.hn END) END AS a
FROM kpis k CROSS JOIN periods p
CROSS JOIN (SELECT COUNT(*) AS n FROM cohort) c
LEFT JOIN ev e ON e.tmlt_code = k.tmlt_code
  AND (k.kind = 'S' OR e.incohort = 1)
  AND (k.kind = 'U' OR p.is_total = 1 OR (e.d >= p.month_start AND e.d < p.next_month))
GROUP BY k.kpi_no, k.kpi_name, k.tmlt_code, k.kind,
         p.period, p.month_start, p.next_month, p.is_total, c.n
ORDER BY k.kpi_no, p.is_total, p.period
`;
