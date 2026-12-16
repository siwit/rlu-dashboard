import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { KpiPoint, KpiResponse } from './types';
import { kpiLabels } from './types';
import hospitalLogo from './assets/logo.png';

const hospitalName = "H.R.H THE PRINCESS MOTHER'S CENTENARY CELEBRATIONS HOSPITAL";

const formatNumber = new Intl.NumberFormat('th-TH');
const formatDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const formatMonth = new Intl.DateTimeFormat('th-TH', { month: 'short', year: '2-digit' });
const parseLocal = (date: string) => new Date(`${date}T12:00:00`);
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = new Date();
const initialEnd = dateKey(today);
const initialStart = `${today.getMonth() >= 9 ? today.getFullYear() : today.getFullYear() - 1}-10-01`;
const formatRange = (start: string, end: string) => `${formatDate.format(parseLocal(start))} – ${formatDate.format(parseLocal(end))}`;
const isPassing = (point: KpiPoint) => point.percent !== null && (point.kind === 'U' ? point.percent >= 70 : point.percent <= 5);
const percentLabel = (point: KpiPoint) => point.percent === null ? '—' : `${point.percent.toFixed(2)}%`;

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    chart: <><path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 5-6"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></>,
    refresh: <><path d="M20 11a8 8 0 0 0-14-5L4 8"/><path d="M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M16 16h4v4"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    alert: <><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    database: <><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/></>,
  };
  return <svg {...common} aria-hidden="true">{paths[name]}</svg>;
}

function Skeleton() {
  return <div className="loading-block" aria-label="กำลังโหลดข้อมูล"><div className="loading-line"/><div className="loading-line short"/><div className="loading-line"/></div>;
}

function StatCard({ label, value, detail, tone, icon }: { label: string; value: string; detail: string; tone: string; icon: string }) {
  return <div className={`stat-card ${tone}`}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={icon} size={19}/></span></div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>;
}

function KpiCard({ point, months, onSelect }: { point: KpiPoint; months: KpiPoint[]; onSelect: () => void }) {
  const meta = kpiLabels[point.kpiNo];
  const good = isPassing(point);
  const target = point.kind === 'U' ? '≥ 70%' : '≤ 5%';
  return <button className="kpi-card" onClick={onSelect} type="button" aria-label={`ดูรายละเอียด ${meta.name} ตัวชี้วัด ${point.kpiNo}`}>
    <div className="kpi-top"><span className="kpi-code">RLU {String(point.kpiNo).padStart(2, '0')}</span><span className={`result-pill ${point.percent === null ? 'neutral' : good ? 'good' : 'bad'}`}>{point.percent === null ? 'ไม่มีฐานคำนวณ' : good ? 'ผ่านเกณฑ์' : point.kind === 'U' ? 'ต่ำกว่าเกณฑ์' : 'เกินเกณฑ์'}</span></div>
    <div className="kpi-name">{meta.name}</div><div className="kpi-subtitle">{meta.group} · {meta.metric}</div>
    <div className="kpi-main"><span className={point.percent === null ? 'muted-value' : good ? 'good-value' : 'bad-value'}>{percentLabel(point)}</span><span className="target">เป้าหมาย {target}</span></div>
    <div className="progress-track"><div className={`progress-fill ${good ? 'good-fill' : 'bad-fill'}`} style={{ width: `${point.percent === null ? 0 : Math.min(100, point.kind === 'U' ? point.percent : point.percent * 10)}%` }}/></div>
    <div className="kpi-bottom"><span>ตัวเศษ {formatNumber.format(point.numerator)} / ตัวส่วน {formatNumber.format(point.denominator)}</span><Icon name="arrow" size={17}/></div>
    {months.length > 0 && <div className="mini-trend" aria-label="แนวโน้มรายเดือน">{months.map((month) => <span key={month.period} title={`${month.period}: ${percentLabel(month)}`} style={{ height: `${month.percent === null ? 6 : Math.max(8, Math.min(100, month.kind === 'U' ? month.percent : month.percent * 10))}%` }}/>)}</div>}
  </button>;
}

function App() {
  const [draftStart, setDraftStart] = useState(initialStart);
  const [draftEnd, setDraftEnd] = useState(initialEnd);
  const [range, setRange] = useState({ start: initialStart, end: initialEnd });
  const [data, setData] = useState<KpiResponse | null>(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    fetch(`${import.meta.env.BASE_URL}api/kpis?${new URLSearchParams(range)}`, { signal: controller.signal })
      .then(async response => {
        let body: KpiResponse & { error?: string };
        try { body = await response.json() as KpiResponse & { error?: string }; }
        catch { throw new Error('เชื่อมต่อ API ไม่ได้ กรุณาตรวจสอบว่า API กำลังทำงาน'); }
        if (!response.ok) throw new Error(body.error || 'ไม่สามารถโหลดข้อมูลได้');
        return body;
      })
      .then(body => { setData(body); setLoading(false); })
      .catch(reason => { if (controller.signal.aborted) return; setData(null); setError(reason instanceof Error ? reason.message : 'ไม่สามารถโหลดข้อมูลได้'); setLoading(false); });
    return () => controller.abort();
  }, [range]);

  const totals = useMemo(() => (data?.items ?? []).filter(point => point.period === 'total'), [data]);
  const months = useMemo(() => [...new Set((data?.items ?? []).filter(point => point.period !== 'total').map(point => point.period))], [data]);
  const passed = totals.filter(isPassing).length;
  const underuse = totals.filter(point => point.kind === 'U');
  const overuse = totals.filter(point => point.kind !== 'U');
  const selectedPoint = totals.find(point => point.kpiNo === selected) ?? totals[0];

  function applyRange(event: FormEvent) {
    event.preventDefault();
    const days = (Date.parse(`${draftEnd}T00:00:00Z`) - Date.parse(`${draftStart}T00:00:00Z`)) / 86400000;
    if (!draftStart || !draftEnd || !Number.isFinite(days) || days < 0 || days > 365) {
      setFormError('กรุณาเลือกช่วงวันที่ตามลำดับ ไม่เกิน 366 วัน');
      return;
    }
    setFormError(''); setSelected(null); setRange({ start: draftStart, end: draftEnd });
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><img className="brand-logo" src={hospitalLogo} alt="ตราโรงพยาบาลเฉลิมพระเกียรติสมเด็จย่า 100 ปี"/><div><strong>RLU<span>70</span></strong><small>QUALITY DASHBOARD</small></div></div>
      <div className="nav-caption">เมนูหลัก</div>
      <div className="nav-item active"><Icon name="grid" size={19}/> ภาพรวมตัวชี้วัด</div>
      <a className="nav-item" href="#detail"><Icon name="chart" size={19}/> รายละเอียดรายเดือน <Icon name="chevron" size={15}/></a>
      <div className="sidebar-bottom"><div className="sidebar-badge"><Icon name="database" size={19}/><div><strong>แหล่งข้อมูล HOSxP</strong><span>ข้อมูลจาก MySQL/MariaDB</span></div></div><p>{hospitalName}<br/>ระบบติดตามการใช้ห้องปฏิบัติการ</p></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><img src={hospitalLogo} alt="ตราโรงพยาบาล"/><strong>RLU 70</strong></div><div className="breadcrumb">Dashboard <Icon name="chevron" size={14}/> <strong>ภาพรวมตัวชี้วัด</strong></div><div className="top-right"><span className="live-dot"/><span className="date-report">รายงานตามช่วงวันที่</span><span className="top-divider"/><span className="hospital-name">{hospitalName}</span></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span/> HEALTHCARE ANALYTICS / RLU 70</div><h1>ภาพรวมตัวชี้วัด RLU 70</h1><p>ติดตามการตรวจทางห้องปฏิบัติการอย่างเหมาะสมของโรงพยาบาลเฉลิมพระเกียรติสมเด็จย่า 100 ปี</p></div><div className="heading-note"><Icon name="calendar" size={18}/><div><small>ช่วงรายงานปัจจุบัน</small><strong>{formatRange(range.start, range.end)}</strong></div></div></div>
        <section className="filter-panel" aria-label="เลือกช่วงวันที่"><div className="filter-intro"><span className="filter-icon"><Icon name="calendar" size={21}/></span><div><strong>กำหนดช่วงเวลารายงาน</strong><span>เลือกวันเริ่มต้นและวันสิ้นสุดเพื่อดูผลตัวชี้วัด</span></div></div><form onSubmit={applyRange} className="filter-form"><label>วันที่เริ่มต้น<input type="date" value={draftStart} onChange={event => setDraftStart(event.target.value)} required/></label><span className="date-separator">ถึง</span><label>วันที่สิ้นสุด<input type="date" value={draftEnd} onChange={event => setDraftEnd(event.target.value)} required/></label><button type="submit" className="primary-button"><Icon name="refresh" size={17}/> แสดงผล</button></form>{formError && <div className="form-error" role="alert">{formError}</div>}</section>
        <div className="section-title"><div><h2>สรุปผลการดำเนินงาน</h2><p>ภาพรวมจากตัวชี้วัดทั้ง 7 รายการ</p></div><span className="section-period"><Icon name="calendar" size={15}/> {formatRange(range.start, range.end)}</span></div>
        {loading ? <Skeleton/> : error ? <div className="error-panel" role="alert"><div className="error-icon"><Icon name="alert" size={25}/></div><div><strong>ยังแสดงข้อมูลจริงไม่ได้</strong><p>{error}</p><small>ตรวจสอบการตั้งค่าฐานข้อมูลใน api/environments/api.env และการทำงานของ API ก่อนลองอีกครั้ง</small></div><button className="text-button" onClick={() => setRange({ ...range })}>ลองอีกครั้ง</button></div> : <>
          <div className="stats-grid"><StatCard label="ตัวชี้วัดทั้งหมด" value={String(totals.length)} detail="รายการที่ติดตามในช่วงนี้" tone="blue" icon="grid"/><StatCard label="ผ่านเกณฑ์" value={String(passed)} detail={`จาก ${totals.length} รายการ`} tone="green" icon="check"/><StatCard label="ตรวจอย่างน้อย 1 ครั้ง" value={`${underuse.filter(isPassing).length} / ${underuse.length}`} detail="เป้าหมาย ≥ 70%" tone="purple" icon="chart"/><StatCard label="ตรวจซ้ำภายใน 90 วัน" value={`${overuse.filter(isPassing).length} / ${overuse.length}`} detail="เป้าหมาย ≤ 5%" tone="amber" icon="refresh"/></div>
          <div className="section-title kpi-heading"><div><h2>ผลรายตัวชี้วัด</h2><p>คลิกการ์ดเพื่อดูรายละเอียดและแนวโน้มรายเดือน</p></div><div className="legend"><span><i className="legend-good"/> ผ่านเกณฑ์</span><span><i className="legend-bad"/> ไม่ผ่านเกณฑ์</span></div></div>
          {totals.length === 0 ? <div className="empty-panel">ไม่พบผลตัวชี้วัดในช่วงวันที่ที่เลือก</div> : <><div className="group-label"><span className="group-line"/> การตรวจอย่างน้อย 1 ครั้ง <span className="group-target">เป้าหมาย ≥ 70%</span></div><div className="kpi-grid">{underuse.map(point => <KpiCard key={point.kpiNo} point={point} months={(data?.items ?? []).filter(p => p.kpiNo === point.kpiNo && p.period !== 'total')} onSelect={() => setSelected(point.kpiNo)}/>)}</div><div className="group-label space-top"><span className="group-line orange"/> การตรวจซ้ำภายใน 90 วัน <span className="group-target">เป้าหมาย ≤ 5%</span></div><div className="kpi-grid">{overuse.map(point => <KpiCard key={point.kpiNo} point={point} months={(data?.items ?? []).filter(p => p.kpiNo === point.kpiNo && p.period !== 'total')} onSelect={() => setSelected(point.kpiNo)}/>)}</div></>}
          <section className="detail-panel" id="detail"><div className="detail-head"><div><div className="eyebrow">MONTHLY PERFORMANCE</div><h2>รายละเอียดรายเดือน</h2><p>เปรียบเทียบผลรายเดือนในช่วงวันที่เลือก</p></div><select aria-label="เลือกตัวชี้วัด" value={selectedPoint?.kpiNo ?? ''} onChange={event => setSelected(Number(event.target.value))}>{totals.map(point => <option key={point.kpiNo} value={point.kpiNo}>RLU {String(point.kpiNo).padStart(2, '0')} · {kpiLabels[point.kpiNo].name}</option>)}</select></div>{selectedPoint ? <><div className="detail-summary"><div><small>ตัวชี้วัดที่เลือก</small><strong>{kpiLabels[selectedPoint.kpiNo].name}</strong><span>{kpiLabels[selectedPoint.kpiNo].group} · {kpiLabels[selectedPoint.kpiNo].metric}</span></div><div><small>ผลรวมช่วงรายงาน</small><strong className={isPassing(selectedPoint) ? 'good-value' : 'bad-value'}>{percentLabel(selectedPoint)}</strong><span>เป้าหมาย {selectedPoint.kind === 'U' ? '≥ 70%' : '≤ 5%'}</span></div></div><div className="table-wrap"><table><thead><tr><th>เดือน</th><th>ตัวเศษ (A)</th><th>ตัวส่วน (B)</th><th>ร้อยละ</th><th>สถานะ</th></tr></thead><tbody>{months.map(month => { const point = data?.items.find(item => item.kpiNo === selectedPoint.kpiNo && item.period === month); return point && <tr key={month}><td><strong>{formatMonth.format(parseLocal(`${month}-01`))}</strong></td><td>{formatNumber.format(point.numerator)}</td><td>{formatNumber.format(point.denominator)}</td><td><strong>{percentLabel(point)}</strong></td><td><span className={`table-status ${point.percent === null ? 'neutral' : isPassing(point) ? 'good' : 'bad'}`}>{point.percent === null ? 'ไม่มีฐานคำนวณ' : isPassing(point) ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'}</span></td></tr>; })}</tbody><tfoot><tr><td>รวมช่วงรายงาน</td><td>{formatNumber.format(selectedPoint.numerator)}</td><td>{formatNumber.format(selectedPoint.denominator)}</td><td>{percentLabel(selectedPoint)}</td><td>เป้าหมาย {selectedPoint.kind === 'U' ? '≥ 70%' : '≤ 5%'}</td></tr></tfoot></table></div></> : <div className="empty-panel">ไม่มีข้อมูลให้แสดง</div>}</section>
        </>}
        <div className="method-note"><Icon name="info" size={19}/><div><strong>วิธีอ่านผลรายงาน</strong><p>ตัวชี้วัด 1–3 ใช้กลุ่มผู้ป่วยเบาหวานตามเงื่อนไข SQL ต้นฉบับ; ตัวชี้วัด 4–5 วัดการตรวจซ้ำในกลุ่มเดียวกัน; ตัวชี้วัด 6–7 ครอบคลุมผู้ป่วยสัญชาติไทย การตรวจซ้ำย้อนหลัง 90 วันอาจข้ามวันเริ่มต้นที่เลือกได้ ยอดรวมเป็นจำนวนผู้ป่วยไม่ซ้ำในช่วงรายงาน จึงไม่ใช่ผลบวกของแต่ละเดือน</p></div></div>
        <footer>RLU 70 Dashboard <span>·</span> {hospitalName} <span>·</span> ข้อมูลจากผลตรวจที่ยืนยันรายงานแล้ว</footer>
      </div>
    </main>
  </div>;
}

export default App;
