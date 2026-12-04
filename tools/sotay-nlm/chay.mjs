#!/usr/bin/env node
// ============================================================================
//  SỔ TAY AI → GEMINI NOTEBOOK: tạo 06 notebook và nạp nguồn qua máy chủ MCP.
//
//    node tools/sotay-nlm/chay.mjs --thu     xem trước kế hoạch, KHÔNG gọi Google
//    node tools/sotay-nlm/chay.mjs --kiem    kiểm tra kết nối (danh sách công cụ + notebook của tôi)
//    node tools/sotay-nlm/chay.mjs           chạy thật
//
//  Tùy chọn: --so-tay ST-01,ST-03 · --chi-da-kiem-tra · --tep <st_data.json> ·
//            --ra <tệp kết quả> · --cho <giây chờ Google xử lý, mặc định 180>
//
//  Mã truy cập: biến môi trường NLM_TOKEN, hoặc lấy từ gcloud (xem README.md).
//  Dự án Google Cloud: NLM_PROJECT / GOOGLE_CLOUD_PROJECT, hoặc `gcloud config`.
//
//  ⚠️ CHẠY LẠI AN TOÀN: notebook trùng tên của chính mình được dùng lại, nguồn đã có
//     trong notebook (cùng đường dẫn hoặc cùng tên) không tạo lần hai.
//  ⚠️ Công cụ CHỈ đưa lên Google các ĐƯỜNG DẪN CÔNG KHAI trong danh mục nguồn và tệp
//     tải từ chính các đường dẫn đó. Không gửi nguyên văn dán trong phân hệ.
//  ⚠️ Công cụ KHÔNG chia sẻ notebook, KHÔNG xóa gì (API chưa có) và KHÔNG tự đánh dấu
//     "đã kiểm tra" hay hiệu lực.
// ============================================================================
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chuanHoaST } from '../../src/lib/soTayAI.js';
import { seedSoTay } from '../../src/lib/soTaySeed.js';
import { hopNhatTraCuu } from '../../src/lib/soTayTraCuu.js';
import {
  keHoachNLM, tongKeHoach, maTuTenNotebook, timNguonTheoSoHieu, LOAI_KET_QUA, MAX_TEP_REST, MAX_NGUON_MOI_NOTEBOOK, NLM_CONG_CU,
} from '../../src/lib/soTayNLM.js';
import { taoKhach, LoiNLM } from './nlm.mjs';

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const homNay = () => new Date().toISOString().slice(0, 10);
const nguMacDinh = (ms) => new Promise((r) => setTimeout(r, ms));

export function docThamSo(argv) {
  const o = { thu: false, kiem: false, chiDaKiemTra: false, soTay: [], tep: '', ra: '', cho: 180 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--thu') o.thu = true;
    else if (a === '--kiem') o.kiem = true;
    else if (a === '--chi-da-kiem-tra') o.chiDaKiemTra = true;
    else if (a === '--so-tay') o.soTay = String(argv[++i] || '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
    else if (a === '--tep') o.tep = String(argv[++i] || '');
    else if (a === '--ra') o.ra = String(argv[++i] || '');
    else if (a === '--cho') o.cho = Math.max(0, Number(argv[++i]) || 0);
    else throw new Error(`Không hiểu tham số "${a}". Xem tools/sotay-nlm/README.md.`);
  }
  return o;
}

// ---- Nguồn dữ liệu sổ tay: tệp chỉ định → dòng st_data trên máy chủ (chỉ đọc) → danh mục trong mã ----
function docEnv() {
  const o = {};
  try {
    for (const d of readFileSync(join(GOC, '.env'), 'utf8').split(/\r?\n/)) {
      const m = d.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) o[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* không có .env */ }
  return o;
}

async function docMayChu(fetchImpl) {
  const env = docEnv();
  const url = env.VITE_SUPABASE_URL; const khoa = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !khoa) return null;
  try {
    const r = await fetchImpl(`${url}/rest/v1/app_state?id=eq.st_data&select=data`, { headers: { apikey: khoa, Authorization: `Bearer ${khoa}` } });
    if (!r.ok) return null;
    const ds = await r.json();
    return ds?.[0]?.data || null;
  } catch { return null; }
}

/** Trả { doc, nguonDuLieu }. Dữ liệu nào cũng được hợp nhất danh mục tra cứu mới nhất trước khi lập kế hoạch. */
export async function napSoTay({ tep = '', fetchImpl = fetch, docMayChuImpl = docMayChu } = {}) {
  let tho = null; let nguonDuLieu = '';
  if (tep) {
    tho = JSON.parse(readFileSync(resolve(tep), 'utf8'));
    if (tho?.data && !tho.soTay) tho = tho.data;
    nguonDuLieu = `tệp ${tep}`;
  } else {
    tho = await docMayChuImpl(fetchImpl);
    if (tho) nguonDuLieu = 'dòng st_data trên máy chủ (đọc bằng khóa công khai)';
  }
  let doc = chuanHoaST(tho || {});
  if (!doc.soTay.length) {
    doc = chuanHoaST({ ...doc, ...seedSoTay() });
    nguonDuLieu = `${nguonDuLieu ? `${nguonDuLieu} trống → ` : ''}danh mục trong mã nguồn (máy chủ chưa mở đọc st_data cho khách hoặc chưa có dữ liệu)`;
  }
  return { doc: chuanHoaST(hopNhatTraCuu(doc).doc), nguonDuLieu };
}

// ---- Mã truy cập + dự án ----
// Lệnh là CHUỖI CỐ ĐỊNH (không ghép dữ liệu ngoài vào) nên chạy qua shell được — Windows cần shell để gọi gcloud.cmd.
function gcloud(lenh) {
  try { return execSync(`gcloud ${lenh}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 }).trim(); } catch { return ''; }
}
export function layThongTinDangNhap(env = process.env) {
  const token = (env.NLM_TOKEN || '').trim() || gcloud('auth application-default print-access-token');
  const project = (env.NLM_PROJECT || env.GOOGLE_CLOUD_PROJECT || '').trim() || gcloud('config get-value project');
  return { token, project: /^[a-z][a-z0-9-]{4,30}$/.test(project) ? project : '' };
}

// ---- Tải tệp nguồn (từ trang công khai — KHÔNG kèm mã truy cập) ----
export async function taiTep(url, mime, fetchImpl = fetch) {
  const r = await fetchImpl(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (cong-cu-so-tay)', Accept: '*/*' } });
  if (!r.ok) throw new Error(`trang nguồn trả lỗi ${r.status} khi tải tệp`);
  const dai = Number(r.headers.get('content-length')) || 0;
  if (dai > MAX_TEP_REST) throw new Error(`tệp ${Math.round(dai / 1048576)} MB vượt trần 200 MB`);
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (bytes.length > MAX_TEP_REST) throw new Error(`tệp ${Math.round(bytes.length / 1048576)} MB vượt trần 200 MB`);
  // Xem byte đầu, không tin phần mở rộng: trang chặn máy thường trả HTML với mã 200.
  const dau = String.fromCharCode(...bytes.slice(0, 5));
  if (mime === 'application/pdf' && dau !== '%PDF-') throw new Error('đường dẫn không trả về tệp PDF (có thể trang chặn tải tự động) — tải tay rồi tải lên notebook');
  if (/wordprocessingml/.test(mime) && !dau.startsWith('PK')) throw new Error('đường dẫn không trả về tệp .docx — tải tay rồi tải lên notebook');
  return bytes;
}

// Khớp chặt (cùng đường dẫn gốc hoặc cùng tên) trước; không có thì khớp theo số hiệu trong tên nguồn —
// kẻo văn bản người dùng đã tự tải tay bị tải lên lần hai thành nguồn trùng (API không xóa được nguồn).
const khopNguon = (ds, n) => ds.find((x) => (x.originalUrl && x.originalUrl === n.lienKet) || (x.displayName && x.displayName === n.ten))
  || timNguonTheoSoHieu(ds, n.soHieu);

/**
 * Chạy. Trả { ma (mã thoát), ketQua }. `tuyChon` để kiểm thử thay mạng, đồng hồ, nơi ghi tệp.
 */
export async function chay(argv = [], tuyChon = {}) {
  const {
    env = process.env, fetchImpl = fetch, log = console.log, ngu = nguMacDinh,
    mcpUrl, restUrl, nhipTao, choLui, nhipHoi = 5000, docMayChuImpl, ghiTep = writeFileSync, dangNhap = layThongTinDangNhap,
  } = tuyChon;
  let ts;
  try { ts = docThamSo(argv); } catch (e) { log(`✗ ${e.message}`); return { ma: 2 }; }

  const { doc, nguonDuLieu } = await napSoTay({ tep: ts.tep, fetchImpl, docMayChuImpl });
  let kh = keHoachNLM(doc, { homNay: homNay(), chiDaKiemTra: ts.chiDaKiemTra });
  if (ts.soTay.length) kh = kh.filter((s) => ts.soTay.includes(s.ma.toUpperCase()));
  const tong = tongKeHoach(kh);

  log(`Dữ liệu sổ tay: ${nguonDuLieu}`);
  log(`Kế hoạch: ${tong.soTay} sổ tay (${tong.daGan} đã gắn notebook) · ${tong.url} trang web · ${tong.tep} tệp tải lên · ${tong.tay} văn bản phải làm tay · ${tong.boQua} bỏ qua`);
  for (const s of kh) {
    log(`\n  ${s.tenNotebook}${s.notebook ? `  [đã gắn ${s.notebook}]` : ''}`);
    for (const n of s.nguon) log(`    + ${n.cach === 'tep' ? 'tệp' : 'web'}  ${n.ten.slice(0, 96)}${n.daKiemTra ? '' : '  (chưa kiểm tra)'}`);
    for (const n of s.tay) log(`    ! tay  ${(n.soHieu || n.ten).slice(0, 60)} — ${n.lyDo}`);
    for (const n of s.boQua) log(`    - bỏ   ${(n.soHieu || n.ten).slice(0, 60)} — ${n.lyDo}`);
  }
  if (tong.chuaKiemTra) log(`\n⚠️ ${tong.chuaKiemTra} văn bản CHƯA được cán bộ kiểm tra hiệu lực. Thêm --chi-da-kiem-tra nếu chỉ muốn nạp văn bản đã kiểm tra.`);
  if (ts.thu) { log('\n(--thu: chỉ xem kế hoạch, chưa gọi Google.)'); return { ma: 0, keHoach: kh }; }

  const { token, project } = dangNhap(env);
  if (!token) {
    log('\n✗ Chưa có mã truy cập Google. Làm theo tools/sotay-nlm/README.md (đăng nhập gcloud một lần), hoặc đặt biến NLM_TOKEN.');
    return { ma: 3 };
  }
  if (!project) log('⚠️ Chưa xác định dự án Google Cloud (NLM_PROJECT) — nếu Google từ chối, đặt biến này rồi chạy lại.');
  const khach = taoKhach({ layToken: () => token, project, mcpUrl, restUrl, fetchImpl, ngu, ...(nhipTao != null ? { nhipTao } : {}), ...(choLui != null ? { choLui } : {}) });

  try {
    const congCu = await khach.danhSachCongCu();
    const thieu = NLM_CONG_CU.filter((c) => !congCu.includes(c));
    log(`\nMáy chủ MCP: ${congCu.length} công cụ${thieu.length ? ` — THIẾU ${thieu.join(', ')}` : ''}`);
    const cuaToi = await khach.lietKeNotebook({ chiCuaToi: true });
    log(`Tài khoản đang có ${cuaToi.length} notebook của mình.`);
    if (ts.kiem) {
      for (const s of kh) {
        const co = cuaToi.find((x) => maTuTenNotebook(x.name) === s.notebook || x.displayName === s.tenNotebook);
        log(`  ${s.tenNotebook}: ${co ? `đã có (${co.name})` : 'chưa có — sẽ tạo khi chạy thật'}`);
      }
      log('\n(--kiem: kết nối tốt, chưa tạo gì.)');
      return { ma: 0, congCu, notebook: cuaToi.length };
    }

    const ketQua = { loai: LOAI_KET_QUA, v: 1, luc: new Date().toISOString(), soTay: [] };
    const dangCho = [];     // nguồn còn PROCESSING → hỏi lại sau
    for (const s of kh) {
      const muc = { ma: s.ma, notebook: '', url: '', nguon: [] };
      ketQua.soTay.push(muc);
      // 1. Notebook: đã gắn → kiểm tra còn mở được; trùng tên của mình → dùng lại; không thì tạo.
      let nb = null;
      try {
        if (s.notebook) nb = await khach.xemNotebook(`notebooks/${s.notebook}`);
        else nb = cuaToi.find((x) => x.displayName === s.tenNotebook) || null;
        if (!nb) {
          nb = await khach.taoNotebook(s.tenNotebook);
          log(`\n✓ Tạo notebook "${s.tenNotebook}"`);
        } else log(`\n· Dùng lại notebook "${nb.displayName || s.tenNotebook}"`);
      } catch (e) {
        if (!(e instanceof LoiNLM) || ['chua-dang-nhap', 'workspace', 'chua-mo-notebook', 'chua-bat-api', 'thieu-pham-vi'].includes(e.ma)) throw e;
        log(`\n✗ ${s.tenNotebook}: ${e.message}${s.notebook ? ' (notebook đã gắn trong phân hệ không mở được bằng tài khoản này — không tạo cái mới để khỏi trùng)' : ''}`);
        muc.loi = e.message;
        continue;
      }
      const ma = maTuTenNotebook(nb.name);
      if (!ma) { log(`✗ ${s.tenNotebook}: Google trả tên notebook lạ (${String(nb.name).slice(0, 60)}) — bỏ qua.`); muc.loi = 'tên notebook không đúng dạng'; continue; }
      muc.notebook = nb.name; muc.url = `https://notebook.google.com/notebook/${ma}`;

      // 2. Nguồn: cái nào đã có thì không tạo lại.
      const dangCo = await khach.lietKeNguon(nb.name);
      let soNguon = dangCo.length;
      for (const n of s.nguon) {
        const dong = { soHieu: n.soHieu, lienKet: n.lienKet, trangThai: 'FAILED', loi: '', nguon: '' };
        muc.nguon.push(dong);
        const cu = khopNguon(dangCo, n);
        try {
          let src = cu;
          if (cu) {
            if (cu.state === 'ACTIVE') { dong.trangThai = 'DA_CO'; dong.nguon = cu.name; log(`  = đã có   ${n.ten.slice(0, 80)}`); continue; }
            if (cu.state === 'FAILED') { dong.loi = `nguồn đã có trong notebook nhưng Google báo hỏng: ${cu.error?.message || 'không rõ'} — xóa nguồn đó trong notebook rồi chạy lại`; log(`  ✗ hỏng    ${n.ten.slice(0, 70)} — ${dong.loi}`); continue; }
          } else {
            if (soNguon >= MAX_NGUON_MOI_NOTEBOOK) { dong.loi = `notebook đã đủ ${MAX_NGUON_MOI_NOTEBOOK} nguồn (trần của gói miễn phí)`; log(`  ✗ đầy     ${n.ten.slice(0, 70)}`); continue; }
            if (n.cach === 'tep') {
              const bytes = await taiTep(n.lienKet, n.mime, fetchImpl);
              src = await khach.taiTepLen(nb.name, n.ten, n.mime, bytes);
            } else src = await khach.taoNguonWeb(nb.name, n.ten, n.lienKet);
            soNguon++;
          }
          dong.nguon = src?.name || '';
          dong.trangThai = src?.state === 'ACTIVE' ? 'ACTIVE' : src?.state === 'FAILED' ? 'FAILED' : 'PROCESSING';
          if (dong.trangThai === 'FAILED') dong.loi = src?.error?.message || 'Google không xử lý được';
          if (dong.trangThai === 'PROCESSING' && dong.nguon) dangCho.push({ dong, ten: n.ten });
          log(`  ${dong.trangThai === 'FAILED' ? '✗ hỏng   ' : '+ đã gửi '} ${n.ten.slice(0, 80)}${dong.loi ? ` — ${dong.loi}` : ''}`);
        } catch (e) {
          if (e instanceof LoiNLM && ['chua-dang-nhap', 'qua-nhip'].includes(e.ma)) throw e;
          dong.loi = e.message; log(`  ✗ lỗi     ${n.ten.slice(0, 70)} — ${e.message}`);
        }
      }
      // 2b. Văn bản "phải làm tay" mà người dùng đã tải lên rồi (nhận qua số hiệu trong tên nguồn) → ghi là đã có.
      muc.tay = [];
      for (const n of s.tay) {
        const co = timNguonTheoSoHieu(dangCo, n.soHieu);
        if (co && co.state === 'ACTIVE') {
          muc.nguon.push({ soHieu: n.soHieu, lienKet: n.lienKet, trangThai: 'DA_CO', loi: '', nguon: co.name });
          log(`  = đã có   ${(n.soHieu || n.ten).slice(0, 60)} (đã tải tay: ${String(co.displayName).slice(0, 50)})`);
        } else muc.tay.push({ soHieu: n.soHieu, ten: n.ten, lienKet: n.lienKet, lyDo: n.lyDo });
      }
    }

    // 3. Chờ Google xử lý (PROCESSING → ACTIVE / FAILED).
    const han = Date.now() + ts.cho * 1000;
    let con = dangCho.slice();
    if (con.length) log(`\nChờ Google xử lý ${con.length} nguồn (tối đa ${ts.cho} giây)…`);
    while (con.length && Date.now() < han) {
      await ngu(nhipHoi);
      const tiep = [];
      for (const c of con) {
        try {
          const src = await khach.xemNguon(c.dong.nguon);
          if (src.state === 'ACTIVE') c.dong.trangThai = 'ACTIVE';
          else if (src.state === 'FAILED') { c.dong.trangThai = 'FAILED'; c.dong.loi = src.error?.message || 'Google không xử lý được'; log(`  ✗ hỏng    ${c.ten.slice(0, 70)} — ${c.dong.loi}`); } else tiep.push(c);
        } catch (e) { if (e instanceof LoiNLM && e.ma === 'chua-dang-nhap') throw e; tiep.push(c); }
      }
      con = tiep;
    }

    return ghiVaTomTat(ketQua, ts, { log, ghiTep, conCho: con.length });
  } catch (e) {
    if (e instanceof LoiNLM) { log(`\n✗ ${e.message}`); return { ma: e.ma === 'chua-dang-nhap' ? 3 : 4, loi: e.ma }; }
    throw e;
  }
}

function ghiVaTomTat(ketQua, ts, { log, ghiTep, conCho }) {
  const tep = resolve(ts.ra || join(GOC, 'tools', 'sotay-nlm', 'ket-qua-nlm.json'));
  ghiTep(tep, JSON.stringify(ketQua, null, 2), 'utf8');
  const tat = ketQua.soTay.flatMap((s) => s.nguon);
  const dem = (t) => tat.filter((n) => n.trangThai === t).length;
  log(`\n══ KẾT QUẢ: ${ketQua.soTay.filter((s) => s.notebook).length}/${ketQua.soTay.length} notebook · ${dem('ACTIVE')} nguồn mới sẵn sàng · ${dem('DA_CO')} đã có từ trước · ${dem('PROCESSING')} còn đang xử lý · ${dem('FAILED')} hỏng`);
  for (const s of ketQua.soTay) if (s.url) log(`  ${s.ma}: ${s.url}`);
  if (conCho) log(`⚠️ ${conCho} nguồn Google chưa xử lý xong — vài phút nữa chạy lại lệnh này (không tạo trùng) để cập nhật tệp kết quả.`);
  log(`\nTệp kết quả: ${tep}`);
  log('VIỆC CÒN LẠI (API chưa làm thay được):');
  log('  1. Mở từng notebook → Chia sẻ → thêm cán bộ theo quyền CHỈ XEM.');
  const conTay = ketQua.soTay.flatMap((s) => (s.tay || []).map((n) => `${s.ma}: ${n.soHieu || n.ten}`));
  log(`  2. Tải tay ${conTay.length} văn bản công cụ chưa thấy trong notebook (tệp .doc, trang chỉ có thông tin văn bản, chưa có đường dẫn):`);
  for (const d of conTay) log(`       · ${d.slice(0, 100)}`);
  log('  3. Vào phân hệ Sổ tay AI (đã đăng nhập) → tab "Sổ tay trên NotebookLM" → "Nhập kết quả kết nối" → chọn tệp kết quả.');
  log('  4. Hỏi thử vài câu hỏi mẫu; PDF ảnh quét phải kiểm tra Google có đọc được chữ không.');
  return { ma: 0, ketQua, tep };
}

const laLenhChinh = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (laLenhChinh) {
  if (!existsSync(join(GOC, 'package.json'))) console.warn('Không thấy package.json ở thư mục gốc — hãy chạy từ kho mã.');
  chay(process.argv.slice(2)).then((r) => { process.exitCode = r.ma; }).catch((e) => { console.error(`✗ Lỗi không lường trước: ${e.message}`); process.exitCode = 1; });
}
