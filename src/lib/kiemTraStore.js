import { supabase } from './supabase.js';

// ============================================================================
//  CẦU NỐI TRÌNH DUYỆT của phân hệ "Kiểm tra trình độ tin học, chuyển đổi số, AI".
//   • PHẢI ĐĂNG NHẬP bằng tài khoản người học (api/taikhoan.js). Phiên là cookie HttpOnly nên
//     mã trên trang không đọc được; game /nghi-truong-so-cds/ dùng chung phiên này.
//   • Ngân hàng câu hỏi (~2.000 câu) nạp THEO NHU CẦU (import động) — Trang chủ không tải.
//   • Bài đang làm giữ ở localStorage THEO TỪNG TÀI KHOẢN để lỡ tải lại trang / mất mạng vẫn làm
//     tiếp, đồng hồ vẫn tính từ lúc bắt đầu.
//   • Kết quả, lịch sử, tiến trình game lưu trên MÁY CHỦ theo tài khoản.
// ============================================================================
const khoaBai = (u) => `hdndkpi_kt_bai:${u}`;

let _nh = null;
export async function napNganHang() {
  if (!_nh) _nh = import('./kiemTraNganHang.js').then((m) => m.NGAN_HANG);
  return _nh;
}

/** Bài đang làm dở; bỏ nếu ngân hàng câu hỏi đã đổi (đề dựng lại sẽ khác đề đang làm). */
export function docBaiDangLam(u, soCau) {
  try { const b = JSON.parse(localStorage.getItem(khoaBai(u)) || 'null'); return b && b.hat && b.soNH === soCau ? b : null; } catch { return null; }
}
export function ghiBaiDangLam(u, b) { try { localStorage.setItem(khoaBai(u), JSON.stringify(b)); } catch { /* bỏ qua */ } }
export function xoaBaiDangLam(u) { try { localStorage.removeItem(khoaBai(u)); } catch { /* bỏ qua */ } }

async function token() {
  if (!supabase) return '';
  try { const { data } = await supabase.auth.getSession(); return data?.session?.access_token || ''; } catch { return ''; }
}

/** Gọi API. Trả { ok, ma, j, loi }. quanTri = kèm phiên Supabase của Quản trị. */
async function goi(url, { than, quanTri } = {}) {
  try {
    const headers = {};
    if (than) headers['Content-Type'] = 'application/json';
    if (quanTri) {
      const t = await token();
      if (!t) return { ok: false, ma: 401, j: {}, loi: 'Cần đăng nhập bằng tài khoản Quản trị.' };
      headers.Authorization = `Bearer ${t}`;
    }
    const r = await fetch(url, { method: than ? 'POST' : 'GET', headers, credentials: 'same-origin', body: than ? JSON.stringify(than) : undefined });
    if (!(r.headers.get('content-type') || '').includes('application/json')) return { ok: false, ma: r.status, j: {}, loi: 'Máy chủ chưa có chức năng này (đang chạy bản thử trên máy).' };
    const j = await r.json();
    return { ok: r.ok, ma: r.status, j, loi: r.ok ? '' : (j.error || `Lỗi ${r.status}`) };
  } catch (e) {
    return { ok: false, ma: 0, j: {}, loi: `Không kết nối được máy chủ (${String(e.message || e).slice(0, 80)}).` };
  }
}

// ----- Tài khoản người học -----
/** Người đang đăng nhập → { tk, loi }. */
export async function toiLaAi() { const r = await goi('/api/taikhoan'); return { tk: r.j.tk || null, loi: r.loi }; }
export async function dangNhapTK(u, mk) { const r = await goi('/api/taikhoan', { than: { viec: 'dangnhap', u, mk } }); return { tk: r.ok ? r.j.tk : null, lanDau: !!(r.ok && r.j.lanDau), loi: r.loi }; }
export async function dangXuatTK() { await goi('/api/taikhoan', { than: { viec: 'dangxuat' } }); }
export async function doiMatKhauTK(cu, moi) { const r = await goi('/api/taikhoan', { than: { viec: 'doimk', cu, moi } }); return { tk: r.ok ? r.j.tk : null, loi: r.loi }; }

// ----- Bài làm -----
/** Nộp bài. Trả { luu, id?, loi?, hetPhien }. */
export async function nopBai(bai, cau) {
  const r = await goi('/api/kiemtra', {
    than: { loai: bai.loai, hat: bai.hat, nhom: bai.nhom || '', cau, traLoi: bai.traLoi, batDau: bai.batDau, lamTrong: bai.lamTrong, roiTrang: bai.roiTrang || 0, nguon: 'web' },
  });
  return { luu: !!r.j.luu, id: r.j.id, loi: r.j.luu ? '' : (r.loi || r.j.ly || 'Chưa lưu được kết quả.'), hetPhien: r.ma === 401, tamThoi: r.ma === 0 || r.ma === 401 || r.ma >= 500 };
}
/** Các bài đã làm của chính mình. */
export async function layLichSu() { const r = await goi('/api/kiemtra?cuatoi=1'); return { ds: r.j.ds || [], loi: r.loi }; }

// ----- Quản trị -----
export async function layDanhSach() { const r = await goi('/api/kiemtra?ds=1', { quanTri: true }); return { ds: r.j.ds || [], loi: r.loi }; }
export async function layTaiKhoan() { const r = await goi('/api/taikhoan?ds=1', { quanTri: true }); return { ds: r.j.ds || [], loi: r.loi }; }
export async function viecTaiKhoan(than) { const r = await goi('/api/taikhoan', { than, quanTri: true }); return { ...r.j, ok: r.ok, loi: r.loi }; }

/** Lập bộ tài khoản lần đầu từ hồ sơ cán bộ mà phiên Quản trị này được quyền đọc. */
export async function lapTaiKhoanTuHoSo() {
  const [{ fetchHoSo }, h] = await Promise.all([import('./hoSoStore.js'), import('./hoSoCanBo.js')]);
  const ds = (await fetchHoSo()).goi?.ds || [];
  if (!ds.length) return { ok: false, loi: 'Chưa có hồ sơ cán bộ trên máy chủ. Hãy nhập danh sách bằng tệp Excel.' };
  return viecTaiKhoan({ viec: 'lap', ds: h.sapXep(ds).map((x) => { const t = h.tomTat(x); return { hoTen: t.ten, donVi: t.phong, chucVu: t.chucVu, ngach: t.ngach }; }) });
}
