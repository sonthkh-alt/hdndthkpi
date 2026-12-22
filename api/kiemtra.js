import { randomBytes } from 'node:crypto';
import { getRow, putRow, listRows } from './_lib/store.js';
import { verifyUser } from './_lib/xacThuc.js';
import { ngayVN, donNgayCu } from './_lib/hanMuc.js';
import { NGAN_HANG } from '../src/lib/kiemTraNganHang.js';
import { taoDe, chamBai, loaiDeCua } from '../src/lib/kiemTra.js';
import { nhomCDCua } from '../src/lib/kiemTraTaiKhoan.js';
import { coKho as coLuu, taiKhoanCua, cungNguon } from './_lib/taiKhoan.js';
import { emailQuanTri } from './taikhoan.js';

// ============================================================================
//  PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" — hàm máy chủ.
//  PHẢI ĐĂNG NHẬP (cookie phiên của api/taikhoan.js) mới nộp bài, xem lịch sử.
//   POST /api/kiemtra  { loai, hat, nhom, cau, traLoi, batDau, roiTrang, nguon }
//        → máy chủ DỰNG LẠI đề từ (loai, hat, nhom), CHẤM LẠI từ ngân hàng câu hỏi (không tin
//          điểm trình duyệt gửi), lưu vào dòng 'kt_kq_<tên đăng nhập>_<ngày>_<mã>'. Họ tên,
//          chức vụ, đơn vị lấy từ TÀI KHOẢN, không lấy từ trình duyệt.
//   GET  /api/kiemtra           → tình trạng (có lưu được kết quả không).
//   GET  /api/kiemtra?cuatoi=1  → các bài đã làm của chính người đang đăng nhập.
//   GET  /api/kiemtra?ds=1      → DANH SÁCH bài làm của cơ quan — CHỈ Quản trị (Bearer Supabase).
//
//  ⚠️ Bài làm gắn với họ tên → không mở đọc công khai. BƯỚC 15 của supabase/schema.sql loại các
//     dòng 'kt_%' khỏi chính sách chung để chỉ hàm này (khóa bí mật) đọc/ghi được.
//  Trần chống phá: mỗi tài khoản tối đa KIEMTRA_QUOTA bài/ngày (mặc định 20).
// ============================================================================
const QUOTA_ID = 'kt_quota';
const TIEN_TO = 'kt_kq_';
// Dạng có tên đăng nhập (từ 22/12/2026) và dạng cũ không tên đăng nhập.
const laIdBai = (id) => /^kt_kq_(?:[a-z]{2,24}\d{0,2}_)?\d{8}_[a-f0-9]{10}$/.test(id);
const gioiHanNgay = () => Number(process.env.KIEMTRA_QUOTA ?? 20);

/** Chỉ giữ câu trả lời hợp lệ của đúng các câu trong đề. */
function locTraLoi(de, traLoi) {
  const out = {};
  const ids = new Set(de.cau.map((c) => c.id));
  for (const [k, v] of Object.entries(traLoi || {})) {
    if (ids.has(k) && Number.isInteger(v) && v >= 0 && v <= 3) out[k] = v;
  }
  return out;
}

async function truLuot(u) {
  const ngay = ngayVN();
  const khoa = `tk:${u}`;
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
    if (q.cuatoi) {
      try {
        const tk = await taiKhoanCua(req);
        if (!tk) return res.status(401).json({ error: 'Cần đăng nhập.' });
        const rows = (await listRows(`${TIEN_TO}${tk.u}_`)).filter((r) => laIdBai(r.id) && r.data?.u === tk.u);
        const ds = rows.map(({ id, data: d }) => ({ id, loai: d.loai, nopLuc: d.nopLuc, giayLam: d.giayLam, nguon: d.nguon, kq: d.kq }))
          .sort((a, b) => String(b.nopLuc).localeCompare(String(a.nopLuc)));
        return res.status(200).json({ ds });
      } catch (e) {
        return res.status(502).json({ error: 'Không đọc được lịch sử bài làm.' });
      }
    }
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
  if (!cungNguon(req)) return res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
  if (!coLuu()) return res.status(503).json({ error: 'Máy chủ chưa cấu hình khóa bí mật Supabase nên chưa lưu kết quả.' });
  let tk;
  try { tk = await taiKhoanCua(req); } catch { return res.status(502).json({ error: 'Máy chủ dữ liệu đang bận, chưa lưu được kết quả.' }); }
  if (!tk) return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để lưu kết quả.' });
  const loai = loaiDeCua(body.loai).id;
  const hat = String(body.hat || '').slice(0, 40);
  if (!/^[a-z0-9]{6,40}$/.test(hat)) return res.status(400).json({ error: 'Thiếu mã đề thi.' });

  // Nhóm chức danh lúc ra đề (Quản trị có thể đổi nhóm giữa chừng nên không lấy từ tài khoản).
  const nhom = nhomCDCua(body.nhom) ? body.nhom : '';

  const de = taoDe(NGAN_HANG, loai, hat, nhom);
  // Ngân hàng vừa cập nhật trong lúc đang làm bài thì đề dựng lại sẽ khác đề đã làm — không chấm nhầm.
  if (Array.isArray(body.cau) && body.cau.join() !== de.cau.map((c) => c.id).join()) {
    return res.status(409).json({ error: 'Ngân hàng câu hỏi vừa được cập nhật trong lúc làm bài nên kết quả lần này không lưu được. Tải lại trang và làm đề mới.' });
  }
  const traLoi = locTraLoi(de, body.traLoi);
  const kq = chamBai(NGAN_HANG, de, traLoi);
  const batDau = Number(body.batDau) || 0;
  const nopLuc = Date.now();
  const theoDongHo = batDau ? Math.round((nopLuc - batDau) / 1000) : null;
  // Lần lưu đầu hỏng rồi gửi lại thì lấy thời gian lúc bấm Nộp, không tính thời gian chờ gửi lại.
  const lamTrong = Number(body.lamTrong);
  const giayLam = theoDongHo !== null && Number.isInteger(lamTrong) && lamTrong >= 0 && lamTrong < theoDongHo ? lamTrong : theoDongHo;

  const ban = {
    u: tk.u, tt: { hoTen: tk.hoTen, chucVu: tk.chucVu, donVi: tk.donVi },
    nguon: body.nguon === 'game' ? 'game' : 'web',
    loai, hat, nhom, traLoi,
    kq: { ...kq, chiTiet: undefined },
    batDau: batDau ? new Date(batDau).toISOString() : null,
    nopLuc: new Date(nopLuc).toISOString(),
    giayLam, gioiHanGiay: de.giay,
    // Đồng hồ ở trình duyệt có thể bị chỉnh; chỉ ghi nhận để cán bộ phụ trách xem xét.
    quaGio: giayLam !== null && giayLam > de.giay + 120,
    roiTrang: Math.max(0, Math.min(999, Number(body.roiTrang) || 0)),
  };

  try {
    if (!(await truLuot(tk.u))) {
      return res.status(429).json({ error: `Mỗi tài khoản chỉ nộp tối đa ${gioiHanNgay()} bài mỗi ngày. Kết quả lần này không được lưu.`, kq, luu: false });
    }
    const id = `${TIEN_TO}${tk.u}_${ngayVN().replace(/-/g, '')}_${randomBytes(5).toString('hex')}`;
    await putRow(id, ban);
    return res.status(200).json({ luu: true, id, kq });
  } catch (e) {
    console.error('kiemtra:', e);
    return res.status(200).json({ luu: false, kq, ly: 'Không ghi được lên máy chủ.' });
  }
}

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }
