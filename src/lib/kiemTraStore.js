import { supabase } from './supabase.js';

// ============================================================================
//  CẦU NỐI TRÌNH DUYỆT của phân hệ "Kiểm tra trình độ tin học, chuyển đổi số, AI".
//   • Ngân hàng câu hỏi (~1.000 câu) nạp THEO NHU CẦU (import động) — Trang chủ không tải.
//   • Bài đang làm được giữ ở localStorage để lỡ tải lại trang / mất mạng vẫn làm tiếp,
//     đồng hồ vẫn tính từ lúc bắt đầu (không "dừng giờ" bằng cách tải lại trang).
//   • Nộp bài: POST /api/kiemtra — máy chủ chấm lại và lưu. Không gọi được máy chủ
//     (chạy `npm run dev`, mất mạng) thì vẫn chấm tại chỗ để người làm bài xem kết quả,
//     nhưng báo rõ là CHƯA LƯU lên hệ thống.
// ============================================================================
const KHOA_BAI = 'hdndkpi_kt_bai';
const KHOA_TT = 'hdndkpi_kt_tt';   // nhớ họ tên/chức vụ/đơn vị cho lần sau (không nhớ số điện thoại)

let _nh = null;
export async function napNganHang() {
  if (!_nh) _nh = import('./kiemTraNganHang.js').then((m) => m.NGAN_HANG);
  return _nh;
}

export function docBaiDangLam() {
  try { const b = JSON.parse(localStorage.getItem(KHOA_BAI) || 'null'); return b && b.hat ? b : null; } catch { return null; }
}
export function ghiBaiDangLam(b) { try { localStorage.setItem(KHOA_BAI, JSON.stringify(b)); } catch { /* bỏ qua */ } }
export function xoaBaiDangLam() { try { localStorage.removeItem(KHOA_BAI); } catch { /* bỏ qua */ } }

export function docThongTinCu() {
  try { return JSON.parse(localStorage.getItem(KHOA_TT) || 'null') || {}; } catch { return {}; }
}
export function nhoThongTin({ hoTen, chucVu, donVi }) {
  try { localStorage.setItem(KHOA_TT, JSON.stringify({ hoTen, chucVu, donVi })); } catch { /* bỏ qua */ }
}

async function token() {
  if (!supabase) return '';
  try { const { data } = await supabase.auth.getSession(); return data?.session?.access_token || ''; } catch { return ''; }
}

/** Nộp bài. Trả { luu, id?, kq?, loi? } — kq là kết quả máy chủ chấm (null nếu không gọi được). */
export async function nopBai(bai) {
  try {
    const r = await fetch('/api/kiemtra', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        thongTin: bai.tt, dongY: bai.dongY === true, loai: bai.loai, hat: bai.hat,
        traLoi: bai.traLoi, batDau: bai.batDau, roiTrang: bai.roiTrang || 0,
      }),
    });
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { luu: false, kq: null, loi: 'Máy chủ chưa có chức năng lưu kết quả (đang chạy bản thử trên máy).' };
    const j = await r.json();
    if (!r.ok) return { luu: false, kq: j.kq || null, loi: j.error || `Lỗi ${r.status}` };
    return { luu: !!j.luu, id: j.id, kq: j.kq, loi: j.luu ? '' : (j.ly || 'Chưa lưu được kết quả.') };
  } catch (e) {
    return { luu: false, kq: null, loi: `Không kết nối được máy chủ (${String(e.message || e).slice(0, 80)}).` };
  }
}

/** Danh sách bài làm — chỉ Quản trị. */
export async function layDanhSach() {
  const t = await token();
  if (!t) return { ds: [], loi: 'Cần đăng nhập bằng tài khoản Quản trị.' };
  try {
    const r = await fetch('/api/kiemtra?ds=1', { headers: { Authorization: `Bearer ${t}` } });
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { ds: [], loi: 'Máy chủ chưa có chức năng này (đang chạy bản thử trên máy).' };
    const j = await r.json();
    return r.ok ? { ds: j.ds || [], loi: '' } : { ds: [], loi: j.error || `Lỗi ${r.status}` };
  } catch (e) {
    return { ds: [], loi: `Không kết nối được máy chủ (${String(e.message || e).slice(0, 80)}).` };
  }
}
