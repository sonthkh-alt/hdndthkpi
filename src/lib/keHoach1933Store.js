import { supabase } from './supabase.js';
import { chuanHoaKH, apCapNhat, EMPTY_KH } from './keHoach1933.js';

// ============================================================================
//  LƯU TRỮ của phân hệ "Triển khai Đề án HĐND — Kế hoạch 1933" — một dòng app_state,
//  id = 'kh1933_data' (TOÀN CỤC, không theo kỳ), kèm cache localStorage.
//  Dòng này CHỈ giữ trạng thái thực hiện từng nhiệm vụ + nhật ký cập nhật + ô "đề nghị cho
//  ý kiến" của báo cáo tuần. Danh mục 50 nhiệm vụ nằm cố định trong keHoach1933.js.
//
//  ⚠️ Khách đọc được dòng này khi đã chạy BƯỚC 14 của supabase/schema.sql — nên ô ghi chú
//     là nội dung CÔNG KHAI: không ghi nội dung mật, thông tin cá nhân.
//  ⚠️ GHI phải đăng nhập (chính sách app_state_auth_all ở BƯỚC 2).
//  Mỗi lần cập nhật một nhiệm vụ: ĐỌC LẠI bản mới nhất trên máy chủ rồi mới chèn đúng
//  nhiệm vụ đó → hai người cập nhật hai nhiệm vụ khác nhau cùng lúc không đè mất nhau.
// ============================================================================
const KEY = 'hdndkpi_kh1933_data';
const ROW_ID = 'kh1933_data';

export function readKH() {
  try { const raw = localStorage.getItem(KEY); if (raw) return chuanHoaKH(JSON.parse(raw)); } catch { /* bỏ qua */ }
  return chuanHoaKH(EMPTY_KH);
}
const cache = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* bỏ qua */ } return d; };

/** Đọc máy chủ. Trả { doc, nguon: 'may-chu' | 'bo-nho-tam' }. */
export async function fetchKH() {
  if (!supabase) return { doc: readKH(), nguon: 'bo-nho-tam' };
  try {
    const { data, error } = await supabase.from('app_state').select('data').eq('id', ROW_ID).maybeSingle();
    if (!error) return { doc: cache(chuanHoaKH(data?.data || EMPTY_KH)), nguon: 'may-chu' };
    console.warn('fetchKH:', error.message);
  } catch (e) { console.warn('fetchKH:', e); }
  return { doc: readKH(), nguon: 'bo-nho-tam' };
}

async function ghi(doc) {
  const d = cache(chuanHoaKH(doc));
  if (!supabase) return { ok: false, reason: 'no-supabase', doc: d };
  const { error } = await supabase.from('app_state').upsert({ id: ROW_ID, data: d, updated_at: new Date().toISOString() });
  if (error) { console.warn('saveKH:', error.message); return { ok: false, error, doc: d }; }
  return { ok: true, doc: d };
}

/** Cập nhật trạng thái MỘT nhiệm vụ (đọc lại bản mới nhất trước khi ghi). */
export async function capNhatNhiemVu(nv, { t, g }, nguoi) {
  const { doc, nguon } = await fetchKH();
  if (nguon !== 'may-chu') return { ok: false, reason: 'khong-doc-duoc', doc };
  return ghi(apCapNhat(doc, nv, { t, g }, nguoi));
}

/** Lưu ô "Đề nghị Thường trực, lãnh đạo Văn phòng cho ý kiến" của tuần bắt đầu ngày `tuan`. */
export async function luuDeNghi(tuan, text) {
  const { doc, nguon } = await fetchKH();
  if (nguon !== 'may-chu') return { ok: false, reason: 'khong-doc-duoc', doc };
  return ghi({ ...doc, deNghi: { ...doc.deNghi, [tuan]: String(text || '').slice(0, 2000) }, capNhat: new Date().toISOString() });
}
