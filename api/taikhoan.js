import { getRow, putRow } from './_lib/store.js';
import { verifyUser } from './_lib/xacThuc.js';
import {
  coKho, idTK, taiKhoanCua, congKhaiTK, taoCookie, cookieXoa, cungNguon, dungMatKhau, bamMatKhau, biChan, ghiSai,
  layTaiKhoan, themTaiKhoan, chonTheoMaBam, khoaNguoi, laTKQuanTri,
} from './_lib/taiKhoan.js';
import { kiemMatKhauMoi, laTenDangNhap, nhomCDCua, taoTenDangNhap } from '../src/lib/kiemTraTaiKhoan.js';

// ============================================================================
//  TÀI KHOẢN NGƯỜI HỌC — /api/taikhoan
//   GET                      → { tk } người đang đăng nhập (null nếu chưa)
//   GET  ?tiendo=1           → tiến trình game của người đang đăng nhập
//   GET  ?ds=1               → danh sách tài khoản (CHỈ Quản trị)
//   POST { viec, … }         → dangnhap {u, mk} · dangxuat · doimk {cu, moi} · tiendo {S}
//                              Quản trị: lap {ds} · nhap {ds} · them {hoTen, donVi, chucVu} · datlai {u} · khoa {u, khoa} · sua {u, hoTen, donVi, chucVu, nhom}
//  Quản trị = phiên Supabase có email trong KIEMTRA_ADMIN_EMAILS, HOẶC tài khoản người học được giao quản trị
//  (KT_TK_QUAN_TRI, mặc định sonhn) và ĐÃ ĐỔI mật khẩu mặc định — xem laTKQuanTri.
// ============================================================================
export const emailQuanTri = () => String(process.env.KIEMTRA_ADMIN_EMAILS || 'sonthkh@gmail.com')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const idTienDo = (u) => `kt_hs_${u}`;
const MAX_TIEN_DO = 300000;
const chu = (s, n) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);
const docDS = (ds) => (Array.isArray(ds) ? ds : []).slice(0, 300)
  .map((r) => ({ hoTen: chu(r?.hoTen, 80), donVi: chu(r?.donVi, 120), chucVu: chu(r?.chucVu, 160), ngach: chu(r?.ngach, 80) })).filter((r) => r.hoTen);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Chỉ nhận GET hoặc POST.' }); }
  if (!coKho()) return res.status(503).json({ error: 'Máy chủ chưa cấu hình khóa bí mật Supabase nên chưa đăng nhập được.' });
  try {
    return req.method === 'GET' ? await doc(req, res) : await ghi(req, res);
  } catch (e) {
    console.error('taikhoan:', e);
    return res.status(502).json({ error: 'Máy chủ dữ liệu đang bận, thử lại sau ít phút.' });
  }
}

/** Người gọi có quyền Quản trị phân hệ Kiểm tra trình độ không (dùng chung với api/kiemtra.js). */
export async function laQuanTri(req) {
  if (laTKQuanTri(await taiKhoanCua(req))) return true;
  const u = await verifyUser(req);
  return !!u && emailQuanTri().includes(u.email);
}

async function doc(req, res) {
  const q = req.query || {};
  if (q.ds) {
    if (!(await laQuanTri(req))) return res.status(403).json({ error: 'Chỉ Quản trị được xem danh sách tài khoản.' });
    const ds = (await layTaiKhoan()).map((t) => ({ ...congKhaiTK(t), khoa: !!t.khoa, vaoLuc: t.vaoLuc || null, taoLuc: t.taoLuc || null }));
    return res.status(200).json({ ds });
  }
  const tk = await taiKhoanCua(req);
  if (q.tiendo) {
    if (!tk) return res.status(401).json({ error: 'Cần đăng nhập.' });
    const r = await getRow(idTienDo(tk.u));
    return res.status(200).json({ S: r?.data?.S || null, luc: r?.updated_at || null });
  }
  return res.status(200).json({ tk: tk && congKhaiTK(tk) });
}

async function ghi(req, res) {
  if (!cungNguon(req)) return res.status(403).json({ error: 'Yêu cầu không hợp lệ.' });
  const b = typeof req.body === 'string' ? safeJson(req.body) : (req.body || {});

  if (b.viec === 'dangnhap') {
    const u = String(b.u || '').trim().toLowerCase(); const mk = String(b.mk || '').slice(0, 100);
    if (u.includes('@')) {
      const trong = !(await layTaiKhoan()).length;
      return res.status(400).json({ error: `Ô này nhận tên đăng nhập (ví dụ annv), không nhận email.${trong ? ' Hiện chưa lập bộ tài khoản: Quản trị đăng nhập bằng email ở hệ thống chính, rồi mở Kiểm tra trình độ → Vào quản lý tài khoản.' : ' Quản trị dùng email thì đăng nhập ở hệ thống chính.'}` });
    }
    if (!laTenDangNhap(u) || !mk) return res.status(400).json({ error: 'Nhập tên đăng nhập và mật khẩu.' });
    if (await biChan(req, u)) return res.status(429).json({ error: 'Nhập sai quá nhiều lần. Đợi 15 phút rồi thử lại, hoặc nhờ Quản trị đặt lại mật khẩu.' });
    const tk = (await getRow(idTK(u)))?.data;
    if (!tk || !dungMatKhau(tk, mk)) {
      await ghiSai(req, u);
      const trong = !tk && !(await layTaiKhoan()).length;
      return res.status(trong ? 503 : 401).json({ error: trong ? 'Chưa lập bộ tài khoản. Quản trị mở phân hệ Kiểm tra trình độ bằng tài khoản quản trị để lập.' : 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
    }
    if (tk.khoa) return res.status(403).json({ error: 'Tài khoản đang bị khóa. Liên hệ Quản trị.' });
    const lanDau = !tk.bam && !tk.daHoi;   // còn mật khẩu mặc định và chưa hỏi lần nào
    const moi = { ...tk, vaoLuc: new Date().toISOString(), daHoi: true };
    await putRow(idTK(u), moi);
    res.setHeader('Set-Cookie', taoCookie(moi));
    return res.status(200).json({ tk: congKhaiTK(moi), lanDau });
  }
  if (b.viec === 'dangxuat') { res.setHeader('Set-Cookie', cookieXoa()); return res.status(200).json({ tk: null }); }

  if (b.viec === 'doimk' || b.viec === 'tiendo') {
    const tk = await taiKhoanCua(req);
    if (!tk) return res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại.' });
    if (b.viec === 'tiendo') {
      const S = b.S && typeof b.S === 'object' && !Array.isArray(b.S) ? b.S : null;
      if (!S || JSON.stringify(S).length > MAX_TIEN_DO) return res.status(400).json({ error: 'Tiến trình không hợp lệ.' });
      await putRow(idTienDo(tk.u), { S });
      return res.status(200).json({ ok: true });
    }
    if (await biChan(req, tk.u)) return res.status(429).json({ error: 'Nhập sai quá nhiều lần. Đợi 15 phút rồi thử lại.' });
    if (!dungMatKhau(tk, String(b.cu || ''))) { await ghiSai(req, tk.u); return res.status(400).json({ error: 'Mật khẩu hiện tại chưa đúng.' }); }
    const loi = kiemMatKhauMoi(b.moi);
    if (loi) return res.status(400).json({ error: loi });
    const moi = { ...tk, bam: bamMatKhau(b.moi), phien: (tk.phien || 0) + 1 };
    await putRow(idTK(tk.u), moi);
    res.setHeader('Set-Cookie', taoCookie(moi));
    return res.status(200).json({ tk: congKhaiTK(moi) });
  }

  if (!['lap', 'nhap', 'them', 'datlai', 'khoa', 'sua'].includes(b.viec)) return res.status(400).json({ error: 'Không rõ việc cần làm.' });
  if (!(await laQuanTri(req))) return res.status(403).json({ error: 'Chỉ Quản trị được quản lý tài khoản.' });

  if (b.viec === 'lap' || b.viec === 'nhap') {
    let ds = docDS(b.ds);
    if (!ds.length) return res.status(400).json({ error: 'Không đọc được người nào trong danh sách.' });
    if (b.viec === 'lap') {
      if ((await layTaiKhoan()).length) return res.status(200).json({ them: [], daCo: 0, daLap: true });
      ds = chonTheoMaBam(ds);
      if (!ds) return res.status(409).json({ error: 'Danh sách hồ sơ trên máy chủ không khớp danh sách 43 người đã chốt. Hãy nhập bằng tệp Excel.' });
    }
    return res.status(200).json(await themTaiKhoan(ds));
  }
  if (b.viec === 'them') {
    const [r] = docDS([b]);
    if (!r || !laTenDangNhap(taoTenDangNhap(r.hoTen))) return res.status(400).json({ error: 'Nhập đủ họ và tên.' });
    if (!r.donVi) return res.status(400).json({ error: 'Chọn hoặc nhập đơn vị.' });
    const cu = (await layTaiKhoan()).find((x) => khoaNguoi(x) === khoaNguoi(r));
    if (cu) return res.status(409).json({ error: `${cu.hoTen} đã có tài khoản ${cu.u}.` });
    const kq = await themTaiKhoan([r]);
    if (!kq.them.length) return res.status(409).json({ error: 'Chưa thêm được, thử lại.' });
    // Người do Quản trị gõ tay: giữ nguyên chức vụ đã nhập, không rút gọn như khi đọc danh sách của hệ thống nguồn.
    const id = idTK(kq.them[0]); const moi = { ...(await getRow(id)).data };
    if (r.chucVu) { moi.chucVu = r.chucVu; await putRow(id, moi); }
    return res.status(200).json({ tk: { ...congKhaiTK(moi), khoa: false } });
  }
  const u = String(b.u || '');
  const tk = laTenDangNhap(u) ? (await getRow(idTK(u)))?.data : null;
  if (!tk) return res.status(404).json({ error: 'Không có tài khoản này.' });
  // Tự đặt lại hoặc tự khóa là mất luôn quyền quản trị của chính mình.
  if (['datlai', 'khoa'].includes(b.viec) && (await taiKhoanCua(req))?.u === u) return res.status(400).json({ error: 'Không tự khóa hoặc đặt lại tài khoản của chính mình. Muốn đổi mật khẩu thì bấm biểu tượng chìa khóa ở đầu trang.' });
  const moi = { ...tk };
  if (b.viec === 'datlai') { moi.bam = null; moi.daHoi = false; moi.phien = (tk.phien || 0) + 1; }
  if (b.viec === 'khoa') { moi.khoa = b.khoa === true; moi.phien = (tk.phien || 0) + 1; }
  if (b.viec === 'sua') {
    moi.hoTen = chu(b.hoTen, 80) || tk.hoTen; moi.donVi = chu(b.donVi, 120) || tk.donVi; moi.chucVu = chu(b.chucVu, 160) || tk.chucVu;
    if (nhomCDCua(b.nhom)) moi.nhom = b.nhom;
  }
  await putRow(idTK(u), moi);
  return res.status(200).json({ tk: { ...congKhaiTK(moi), khoa: !!moi.khoa } });
}

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }
