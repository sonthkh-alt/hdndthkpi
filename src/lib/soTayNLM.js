// ============================================================================
//  SỔ TAY AI — KẾT NỐI GEMINI NOTEBOOK (tên mới của NotebookLM) QUA API CHÍNH THỨC
//
//  Từ cuối năm 2026 Google mở Gemini Notebook API (bản xem trước) kèm máy chủ MCP
//  `https://notebook.googleapis.com/mcp`. Đã dò trực tiếp máy chủ ngày 05/12/2026:
//  08 công cụ — create_notebook · get_notebook · list_notebooks · update_notebook ·
//  create_source · upload_source · get_source · list_sources.
//
//  Tệp này là phần THUẦN (không fetch, không React) dùng chung cho hai nơi:
//    · tools/sotay-nlm/  — công cụ chạy trên máy người lập sổ tay, gọi máy chủ MCP;
//    · src/SoTayAI.jsx   — xem trước kế hoạch nạp và NHẬP KẾT QUẢ kết nối.
//
//  ⚠️ NHỮNG VIỆC API CHƯA LÀM ĐƯỢC (nên phần mềm cũng không làm, đừng hứa thay):
//     chia sẻ notebook · xóa notebook, xóa nguồn · hỏi đáp trong notebook ·
//     tài khoản Google Workspace (chỉ tài khoản Google cá nhân).
//
//  ⚠️ KHÔNG chạy được trong trình duyệt hay trên Vercel: API chỉ nhận mã truy cập
//     OAuth của CHÍNH NGƯỜI CHỦ notebook (không có khóa API), nên công cụ chạy tại
//     máy người đó; phần mềm chỉ nhận lại tệp kết quả.
//
//  ⚠️ CHỈ ĐƯA ĐƯỜNG DẪN CÔNG KHAI lên Google. Nguyên văn dán trong phân hệ (`text`)
//     KHÔNG BAO GIỜ được gửi đi — kế hoạch không mang trường đó.
//
//  ⚠️ NGUYÊN TẮC CŨ GIỮ NGUYÊN: kết quả kết nối chỉ ghi "đã gắn notebook" và "đã
//     nạp" cho đúng nguồn Google báo ACTIVE; không đụng hiệu lực / đã kiểm tra /
//     công khai — đó vẫn là việc của cán bộ.
// ============================================================================
import { chuanHoaNLM, boDau } from './soTayAI.js';
import { chuaCoHieuLuc } from './soTayTraCuu.js';

export const NLM_MCP_URL = 'https://notebook.googleapis.com/mcp';
export const NLM_REST_URL = 'https://notebook.googleapis.com';
export const NLM_SCOPE = 'https://www.googleapis.com/auth/notebook';
export const NLM_MCP_VERSION = '2026-07-28';
export const NLM_CONG_CU = ['create_notebook', 'get_notebook', 'list_notebooks', 'update_notebook',
  'create_source', 'upload_source', 'get_source', 'list_sources'];
export const MAX_TEP_MCP = 4 * 1024 * 1024;       // upload_source: tối đa 4 MiB trước khi mã hóa base64
export const MAX_TEP_REST = 200 * 1024 * 1024;    // tải lên qua REST: tối đa 200 MiB
export const MAX_NGUON_MOI_NOTEBOOK = 50;         // gói miễn phí: 50 nguồn mỗi notebook
export const LOAI_KET_QUA = 'sotay-nlm';

// Loại tệp tải lên được (theo mô tả của chính công cụ upload_source). Tệp .doc KHÔNG có trong danh sách.
export const MIME_TEP = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const chuoi = (v) => (v == null ? '' : String(v)).trim();
const mang = (v) => (Array.isArray(v) ? v : []);
const ngayVN = (iso) => chuoi(iso).split('-').reverse().join('/');
export const khoaSo = (s) => boDau(chuoi(s)).replace(/\s+/g, '').toLowerCase();
const laHttp = (u) => /^https?:\/\//i.test(chuoi(u));

/** Tên notebook = mã + tên sổ tay ("ST-03 Hoạt động giám sát") — cũng là khóa để chạy lại không tạo trùng. */
export const tenNotebook = (s) => `${chuoi(s?.ma)} ${chuoi(s?.ten)}`.trim().slice(0, 200);

/** Tên nguồn hiển thị trong notebook. */
export const tenNguonNLM = (n) => [chuoi(n?.soHieu), chuoi(n?.ten)].filter(Boolean).join(' — ').slice(0, 300);

/** Phần mở rộng của tệp trong đường dẫn ('' nếu là trang web). */
export function duoiTep(url) {
  try {
    const m = new URL(chuoi(url)).pathname.match(/\.([a-z0-9]{2,5})$/i);
    return m ? m[1].toLowerCase() : '';
  } catch { return ''; }
}

/**
 * Cách đưa một văn bản lên notebook:
 *   'url' — trang web có toàn văn → create_source(webContent)
 *   'tep' — đường dẫn thẳng tới tệp .pdf / .docx → tải tệp về rồi tải lên
 *   'tay' — người làm: tệp .doc (API không nhận), trang chỉ có thông tin văn bản, chưa có đường dẫn
 */
export function cachNapNguon(n) {
  if (!laHttp(n?.lienKet)) return 'tay';
  const duoi = duoiTep(n.lienKet);
  if (MIME_TEP[duoi]) return 'tep';
  if (duoi === 'doc' || n?.cachNap === 'tai') return 'tay';
  return 'url';
}

const lyDoTay = (n) => {
  if (!laHttp(n?.lienKet)) return 'chưa có đường dẫn — tìm bản chính thức rồi tải tệp lên notebook';
  if (duoiTep(n.lienKet) === 'doc') return 'tệp .doc — Gemini Notebook không nhận; mở bằng Word, lưu thành .docx hoặc PDF rồi tải lên';
  return 'trang chỉ có thông tin văn bản — tải tệp đính kèm về rồi tải lên notebook';
};

/**
 * KẾ HOẠCH NẠP: mỗi sổ tay một notebook, mỗi văn bản một nguồn.
 *   { homNay, chiDaKiemTra, caDaNap }
 * Trả mảng { soTayId, ma, ten, tenNotebook, notebook (mã đã gắn hoặc ''), nguon[], tay[], boQua[] }.
 *  · nguon[] — công cụ tự nạp được: { id, soHieu, ten, lienKet, cach: 'url'|'tep', mime, daKiemTra }
 *  · tay[]   — người phải làm: { id, soHieu, ten, lienKet, lyDo }
 *  · boQua[] — không nạp: đã loại · cán bộ ghi hết hiệu lực · chưa có hiệu lực · đã nạp · chưa kiểm tra (nếu chiDaKiemTra)
 */
export function keHoachNLM(doc, { homNay, chiDaKiemTra = false, caDaNap = false } = {}) {
  const tatCa = mang(doc?.nguon);
  return mang(doc?.soTay).map((s) => {
    const nguon = []; const tay = []; const boQua = [];
    const daCo = new Set();
    for (const n of tatCa.filter((x) => x.soTayId === s.id)) {
      const muc = { id: n.id, soHieu: chuoi(n.soHieu), ten: chuoi(n.ten) };
      const bo = (lyDo) => boQua.push({ ...muc, lyDo });
      if (n.kiemTra === 'loai') { bo('cán bộ đã loại'); continue; }
      if (n.hieuLuc === 'het') { bo('cán bộ ghi đã hết hiệu lực'); continue; }
      if (chuaCoHieuLuc(n, homNay)) { bo(`chưa có hiệu lực (từ ${ngayVN(n.hieuLucTu)})`); continue; }
      if (n.napNLM && !caDaNap) { bo('đã nạp'); continue; }
      if (chiDaKiemTra && n.kiemTra !== 'dat') { bo('chưa được cán bộ kiểm tra'); continue; }
      const cach = cachNapNguon(n);
      const lienKet = laHttp(n.lienKet) ? chuoi(n.lienKet) : '';
      if (cach === 'tay') { tay.push({ ...muc, lienKet, lyDo: lyDoTay(n) }); continue; }
      if (daCo.has(lienKet)) { bo('trùng đường dẫn với văn bản khác trong sổ tay'); continue; }
      daCo.add(lienKet);
      nguon.push({ ...muc, ten: tenNguonNLM(n), lienKet, cach, mime: MIME_TEP[duoiTep(lienKet)] || '', daKiemTra: n.kiemTra === 'dat' });
    }
    return {
      soTayId: s.id, ma: chuoi(s.ma), ten: chuoi(s.ten), tenNotebook: tenNotebook(s),
      notebook: chuanHoaNLM(s.notebookLM).ma || '', nguon, tay, boQua,
    };
  });
}

/** Cộng dồn kế hoạch để in tóm tắt. */
export const tongKeHoach = (kh) => mang(kh).reduce((t, s) => ({
  soTay: t.soTay + 1, daGan: t.daGan + (s.notebook ? 1 : 0),
  url: t.url + s.nguon.filter((n) => n.cach === 'url').length,
  tep: t.tep + s.nguon.filter((n) => n.cach === 'tep').length,
  tay: t.tay + s.tay.length, boQua: t.boQua + s.boQua.length,
  chuaKiemTra: t.chuaKiemTra + s.nguon.filter((n) => !n.daKiemTra).length,
}), { soTay: 0, daGan: 0, url: 0, tep: 0, tay: 0, boQua: 0, chuaKiemTra: 0 });

// ---------------------------------------------------------------------------
//  TỆP KẾT QUẢ do công cụ ghi ra (ket-qua-nlm.json) — đọc ở trình duyệt nên coi
//  là DỮ LIỆU KHÔNG TIN CẬY: chỉ nhận đúng dạng, địa chỉ notebook phải qua
//  `chuanHoaNLM` (chỉ tên miền của Google), chuỗi nào cũng cắt độ dài.
// ---------------------------------------------------------------------------
// ACTIVE = Google đã xử lý xong, hỏi đáp được · DA_CO = nguồn đã có sẵn trong notebook từ trước (đang ACTIVE)
export const TRANG_THAI_NGUON = ['ACTIVE', 'DA_CO', 'PROCESSING', 'FAILED'];
const RE_NOTEBOOK = /^notebooks\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** Tên tài nguyên `notebooks/<mã>` → mã; không đúng dạng thì ''. */
export const maTuTenNotebook = (name) => (chuoi(name).match(RE_NOTEBOOK)?.[1] || '').toLowerCase();

/**
 * Tìm trong notebook một nguồn mang SỐ HIỆU này ở tên nguồn — để nhận ra văn bản người dùng
 * đã TỰ TẢI TAY (tên nguồn là tên tệp, không có đường dẫn gốc trùng với danh mục).
 * Khớp theo từng phần của số hiệu, có ranh giới hai đầu: "64/2025/QH15" không khớp
 * "164-2025-QH15", "72/2025/QH15" không khớp "72-2025-NQLT-UBTVQH15".
 * Số hiệu phải bắt đầu bằng số và có từ 2 phần trở lên; không thì trả null (không đoán).
 */
export function timNguonTheoSoHieu(ds, soHieu) {
  const thuong = (s) => chuoi(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
  const phan = thuong(soHieu).split(/[^a-z0-9]+/).filter(Boolean);
  if (phan.length < 2 || !/^\d+$/.test(phan[0])) return null;
  const re = new RegExp(`(?<![a-z0-9])${phan.join('[^a-z0-9]*')}(?![a-z0-9])`);
  return mang(ds).find((x) => re.test(thuong(x?.displayName))) || null;
}

export function docKetQuaNLM(v) {
  let o = v;
  if (typeof v === 'string') {
    try { o = JSON.parse(v); } catch { return { ok: false, loi: 'Tệp không phải JSON.', kq: null }; }
  }
  if (!o || typeof o !== 'object' || o.loai !== LOAI_KET_QUA || !Array.isArray(o.soTay)) {
    return { ok: false, loi: 'Không phải tệp kết quả của công cụ tools/sotay-nlm (ket-qua-nlm.json).', kq: null };
  }
  const luc = /^\d{4}-\d{2}-\d{2}/.test(chuoi(o.luc)) ? chuoi(o.luc).slice(0, 25) : '';
  const soTay = o.soTay.slice(0, 50).map((s) => {
    const ma = maTuTenNotebook(s?.notebook) || chuanHoaNLM(s?.url).ma || '';
    return {
      ma: chuoi(s?.ma).slice(0, 20),
      notebook: chuanHoaNLM(ma).ok ? ma : '',
      nguon: mang(s?.nguon).slice(0, 400).map((n) => ({
        soHieu: chuoi(n?.soHieu).slice(0, 80), lienKet: laHttp(n?.lienKet) ? chuoi(n.lienKet).slice(0, 600) : '',
        trangThai: TRANG_THAI_NGUON.includes(n?.trangThai) ? n.trangThai : 'FAILED',
        loi: chuoi(n?.loi).slice(0, 300),
      })),
    };
  }).filter((s) => s.ma);
  if (!soTay.length) return { ok: false, loi: 'Tệp kết quả không có sổ tay nào.', kq: null };
  return { ok: true, loi: '', kq: { luc, soTay } };
}

/**
 * ÁP KẾT QUẢ vào dữ liệu sổ tay (thuần, không sửa `doc` gốc).
 *  · Gắn địa chỉ notebook cho sổ tay CHƯA gắn. Sổ tay đã gắn một notebook KHÁC thì
 *    không đè, không đánh dấu nguồn (nguồn nằm ở notebook khác) → trả ở `xungDot`.
 *  · Nguồn Google báo ACTIVE / đã có sẵn → `napNLM = true` kèm ngày chạy công cụ.
 *  · KHÔNG đổi hieuLuc / kiemTra / congKhai.
 * Trả { doc, gan, nap, xungDot[], khongKhop, loi[] }.
 */
export function apKetQuaNLM(doc, kq, { homNay = new Date().toISOString().slice(0, 10) } = {}) {
  const ngay = /^\d{4}-\d{2}-\d{2}/.test(chuoi(kq?.luc)) ? chuoi(kq.luc).slice(0, 10) : homNay;
  const soTay = mang(doc?.soTay).map((s) => ({ ...s }));
  const nguon = mang(doc?.nguon).map((n) => ({ ...n }));
  let gan = 0; let nap = 0; let khongKhop = 0;
  const xungDot = []; const loi = [];
  for (const k of mang(kq?.soTay)) {
    const s = soTay.find((x) => khoaSo(x.ma) === khoaSo(k.ma));
    if (!s) { khongKhop++; continue; }
    const cu = chuanHoaNLM(s.notebookLM);
    if (k.notebook) {
      if (cu.ok && cu.ma !== k.notebook) { xungDot.push(s.ma); continue; }
      if (!cu.ok) { s.notebookLM = chuanHoaNLM(k.notebook).url; gan++; }
    } else if (!cu.ok) continue;      // không có notebook nào thì không có gì để đánh dấu
    for (const r of k.nguon) {
      const n = nguon.find((x) => x.soTayId === s.id && ((r.lienKet && chuoi(x.lienKet) === r.lienKet)
        || (r.soHieu && khoaSo(x.soHieu) === khoaSo(r.soHieu))));
      if (!n) { khongKhop++; continue; }
      if (r.trangThai === 'ACTIVE' || r.trangThai === 'DA_CO') {
        if (!n.napNLM) { n.napNLM = true; n.ngayNapNLM = ngay; nap++; }
      } else if (r.trangThai === 'FAILED') {
        loi.push({ ma: s.ma, soHieu: n.soHieu || n.ten, loi: r.loi || 'Google không xử lý được nguồn này' });
      }
    }
  }
  return { doc: { ...doc, soTay, nguon }, gan, nap, xungDot, khongKhop, loi };
}
