import { randomBytes } from 'node:crypto';
import { getRow, putRow, listRows, hasStore, isServiceKey } from './_lib/store.js';
import { verifyUser } from './_lib/xacThuc.js';
import { ngayVN, khoaDem, donNgayCu } from './_lib/hanMuc.js';
import { NGAN_HANG } from '../src/lib/kiemTraNganHang.js';
import { taoDe, chamBai, kiemThongTin, loaiDeCua } from '../src/lib/kiemTra.js';

// ============================================================================
//  PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" — hàm máy chủ.
//   POST /api/kiemtra  { thongTin, dongY, loai, hat, traLoi, batDau, nopLuc, roiTrang }
//        → máy chủ DỰNG LẠI đề từ (loai, hat), CHẤM LẠI từ ngân hàng câu hỏi (không tin
//          điểm trình duyệt gửi), lưu bài làm vào dòng app_state 'kt_kq_<ngày>_<mã>'.
//   GET  /api/kiemtra           → tình trạng (có lưu được kết quả không).
//   GET  /api/kiemtra?ds=1      → DANH SÁCH bài làm — CHỈ Quản trị (Bearer token Supabase).
//
//  ⚠️ Bài làm có HỌ TÊN + SỐ ĐIỆN THOẠI (dữ liệu cá nhân) → không mở đọc công khai.
//     BƯỚC 15 của supabase/schema.sql loại các dòng 'kt_%' khỏi chính sách chung để chỉ
//     hàm này (khóa bí mật) đọc/ghi được.
//  Trần chống phá: mỗi người gửi (băm IP + trình duyệt) tối đa KIEMTRA_QUOTA bài/ngày.
// ============================================================================
const QUOTA_ID = 'kt_quota';
const TIEN_TO = 'kt_kq_';
const laIdBai = (id) => /^kt_kq_\d{8}_[a-f0-9]{10}$/.test(id);
const gioiHanNgay = () => Number(process.env.KIEMTRA_QUOTA ?? 6);
const emailQuanTri = () => String(process.env.KIEMTRA_ADMIN_EMAILS || 'sonthkh@gmail.com')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

const coLuu = () => hasStore() && isServiceKey();

/** Chỉ giữ câu trả lời hợp lệ của đúng các câu trong đề. */
function locTraLoi(de, traLoi) {
  const out = {};
  const ids = new Set(de.cau.map((c) => c.id));
  for (const [k, v] of Object.entries(traLoi || {})) {
    if (ids.has(k) && Number.isInteger(v) && v >= 0 && v <= 3) out[k] = v;
  }
  return out;
}

async function truLuot(req) {
  const ngay = ngayVN();
  const khoa = khoaDem(req, null);
  const row = await getRow(QUOTA_ID);
  const doc = donNgayCu(row?.data, ngay);
  const dung = doc.dem[khoa] || 0;
  if (dung >= gioiHanNgay()) return false;
  doc.dem[khoa] = dung + 1;
  await putRow(QUOTA_ID, doc);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const q = req.query || {};
    if (!q.ds) return res.status(200).json({ coLuu: coLuu(), soCau: NGAN_HANG.length });
    const user = await verifyUser(req);
    if (!user) return res.status(401).json({ error: 'Cần đăng nhập bằng tài khoản Quản trị.' });
    if (!emailQuanTri().includes(user.email)) return res.status(403).json({ error: 'Tài khoản này không có quyền xem kết quả kiểm tra.' });
    if (!coLuu()) return res.status(503).json({ error: 'Máy chủ chưa cấu hình khóa bí mật Supabase nên chưa lưu kết quả.' });
    try {
      const rows = (await listRows(TIEN_TO)).filter((r) => laIdBai(r.id));
      const ds = rows.map((r) => ({ id: r.id, ...r.data })).sort((a, b) => String(b.nopLuc).localeCompare(String(a.nopLuc)));
      return res.status(200).json({ ds });
    } catch (e) {
      return res.status(502).json({ error: `Không đọc được kết quả: ${String(e.message || e).slice(0, 200)}` });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Chỉ nhận GET hoặc POST.' });
  }

  const body = typeof req.body === 'string' ? safeJson(req.body) : (req.body || {});
  const tt = kiemThongTin(body.thongTin);
  if (!tt.ok) return res.status(400).json({ error: Object.values(tt.loi)[0], loi: tt.loi });
  if (body.dongY !== true) return res.status(400).json({ error: 'Cần đồng ý cho Văn phòng lưu thông tin và kết quả kiểm tra.' });
  const loai = loaiDeCua(body.loai).id;
  const hat = String(body.hat || '').slice(0, 40);
  if (!/^[a-z0-9]{6,40}$/.test(hat)) return res.status(400).json({ error: 'Thiếu mã đề thi.' });

  const de = taoDe(NGAN_HANG, loai, hat);
  const traLoi = locTraLoi(de, body.traLoi);
  const kq = chamBai(NGAN_HANG, de, traLoi);
  const batDau = Number(body.batDau) || 0;
  const nopLuc = Date.now();
  const giayLam = batDau ? Math.round((nopLuc - batDau) / 1000) : null;

  const ban = {
    tt: tt.tt, loai, hat, traLoi,
    kq: { ...kq, chiTiet: undefined },
    batDau: batDau ? new Date(batDau).toISOString() : null,
    nopLuc: new Date(nopLuc).toISOString(),
    giayLam, gioiHanGiay: de.giay,
    // Đồng hồ ở trình duyệt có thể bị chỉnh; chỉ ghi nhận để cán bộ phụ trách xem xét.
    quaGio: giayLam !== null && giayLam > de.giay + 120,
    roiTrang: Math.max(0, Math.min(999, Number(body.roiTrang) || 0)),
  };

  if (!coLuu()) return res.status(200).json({ luu: false, kq, ly: 'Máy chủ chưa cấu hình lưu kết quả.' });
  try {
    if (!(await truLuot(req))) {
      return res.status(429).json({ error: `Mỗi máy chỉ nộp tối đa ${gioiHanNgay()} bài mỗi ngày. Kết quả lần này không được lưu.`, kq, luu: false });
    }
    const id = `${TIEN_TO}${ngayVN().replace(/-/g, '')}_${randomBytes(5).toString('hex')}`;
    await putRow(id, ban);
    return res.status(200).json({ luu: true, id, kq });
  } catch (e) {
    console.error('kiemtra:', e);
    return res.status(200).json({ luu: false, kq, ly: 'Không ghi được lên máy chủ.' });
  }
}

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }
