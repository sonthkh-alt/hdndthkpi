import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { getRow, putRow, casRow, listRows, hasStore, isServiceKey } from './store.js';
import { ipCua } from './hanMuc.js';
import { dungTaiKhoan, khongDau, laTenDangNhap } from '../../src/lib/kiemTraTaiKhoan.js';

// ============================================================================
//  TÀI KHOẢN NGƯỜI HỌC (Kiểm tra trình độ + game "Nghị trường số") — phía máy chủ.
//   • Mỗi người một dòng app_state 'kt_tk_<tên đăng nhập>':
//       { u, hoTen, donVi, chucVu, nhom, bam, phien, khoa, taoLuc, vaoLuc, daHoi }
//     daHoi = đã hỏi đổi mật khẩu ở lần đăng nhập đầu (đặt lại mật khẩu thì hỏi lại).
//     bam = null nghĩa là còn dùng MẬT KHẨU MẶC ĐỊNH (KT_MK_MAC_DINH, chưa khai thì là "1").
//   • Phiên đăng nhập = cookie HttpOnly 'kt_phien' ký HMAC bằng khóa dẫn xuất từ khóa bí mật
//     của Supabase; đổi/đặt lại mật khẩu hoặc khóa tài khoản thì tăng `phien` → phiên cũ hết hiệu lực.
//   • Dòng 'kt_%' phải được BƯỚC 15 của supabase/schema.sql loại khỏi chính sách chung.
// ============================================================================
export const TIEN_TO_TK = 'kt_tk_';
export const idTK = (u) => `${TIEN_TO_TK}${u}`;
const COOKIE = 'kt_phien';
const HAN_PHIEN = 7 * 24 * 3600;
const SO_LAN_SAI = 10;       // mỗi 15 phút, theo tên đăng nhập + nơi gọi
const SO_LAN_SAI_TK = 60;    // mỗi ngày, theo tên đăng nhập (chống dò từ nhiều nơi)

export const coKho = () => hasStore() && isServiceKey();
const khoaBiMat = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const khoaKy = () => createHash('sha256').update(`kt-phien|${khoaBiMat()}`).digest();
const mkMacDinh = () => process.env.KT_MK_MAC_DINH || '1';
const bang = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// ----- Mật khẩu -----
export function bamMatKhau(mk) {
  const muoi = randomBytes(16);
  return `${muoi.toString('hex')}:${scryptSync(String(mk), muoi, 32).toString('hex')}`;
}
export function dungMatKhau(tk, mk) {
  if (!tk?.bam) return bang(mk, mkMacDinh());
  const [m, h] = String(tk.bam).split(':');
  return bang(scryptSync(String(mk), Buffer.from(m, 'hex'), 32).toString('hex'), h);
}

// ----- Phiên -----
const ky = (s) => createHmac('sha256', khoaKy()).update(s).digest('base64url');
export function taoCookie(tk, nay = Date.now()) {
  const s = `${tk.u}.${tk.phien || 0}.${Math.floor(nay / 1000) + HAN_PHIEN}`;
  return `${COOKIE}=${s}.${ky(s)}; Path=/; Max-Age=${HAN_PHIEN}; HttpOnly; Secure; SameSite=Lax`;
}
export const cookieXoa = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

/** Tài khoản của người gọi (đọc cookie, đối chiếu dòng tài khoản). null = chưa đăng nhập. */
export async function taiKhoanCua(req) {
  if (!coKho()) return null;
  const m = String(req?.headers?.cookie || '').match(/(?:^|;\s*)kt_phien=([^;]+)/);
  if (!m) return null;
  const [u, phien, han, chuKy] = m[1].split('.');
  if (!laTenDangNhap(u) || !chuKy || !bang(chuKy, ky(`${u}.${phien}.${han}`)) || Number(han) * 1000 < Date.now()) return null;
  const tk = (await getRow(idTK(u)))?.data;
  return tk && !tk.khoa && String(tk.phien || 0) === phien ? tk : null;
}
// ----- Tài khoản người học được giao QUẢN TRỊ (biến KT_TK_QUAN_TRI, mặc định "sonhn") -----
// ⚠️ Quyền chỉ MỞ khi tài khoản đã đặt mật khẩu KHÁC mật khẩu mặc định: tên đăng nhập suy ra được từ họ
// tên và mật khẩu mặc định ai cũng biết, không có điều kiện này thì kết quả của cả cơ quan coi như công khai.
const dsQuanTri = () => String(process.env.KT_TK_QUAN_TRI ?? 'sonhn').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const duocGiaoQT = (tk) => !!tk && dsQuanTri().includes(tk.u);
export const laTKQuanTri = (tk) => duocGiaoQT(tk) && !!tk.bam && !tk.khoa && !dungMatKhau(tk, mkMacDinh());

/** Phần được phép gửi về trình duyệt của chính người đó. choQT = được giao quản trị nhưng chưa đổi mật khẩu. */
export const congKhaiTK = (tk) => {
  const quanTri = laTKQuanTri(tk);
  return { u: tk.u, hoTen: tk.hoTen, donVi: tk.donVi, chucVu: tk.chucVu, nhom: tk.nhom, macDinh: !tk.bam, quanTri, choQT: !quanTri && duocGiaoQT(tk) };
};

/** Yêu cầu GHI phải đến từ chính trang này (chống trang khác mượn phiên). */
export function cungNguon(req) {
  const o = req?.headers?.origin;
  if (!o) return true;
  try { return new URL(o).host === String(req.headers['x-forwarded-host'] || req.headers.host || ''); } catch { return false; }
}

// ----- Chặn dò mật khẩu -----
const ID_SAI = 'kt_dn_sai';
const khoaSai = (req, u) => ({
  noi: `${u}|${createHash('sha256').update(ipCua(req)).digest('hex').slice(0, 12)}|${Math.floor(Date.now() / 900000)}`,
  tk: `${u}|${new Date().toISOString().slice(0, 10)}`,
});
export async function biChan(req, u) {
  const dem = (await getRow(ID_SAI))?.data?.dem || {};
  const k = khoaSai(req, u);
  return (dem[k.noi]?.n || 0) >= SO_LAN_SAI || (dem[k.tk]?.n || 0) >= SO_LAN_SAI_TK;
}
export async function ghiSai(req, u) {
  const dem = { ...((await getRow(ID_SAI))?.data?.dem || {}) };
  const nay = Date.now();
  for (const [k, v] of Object.entries(dem)) if (nay - v.t > 86400000) delete dem[k];
  for (const k of Object.values(khoaSai(req, u))) dem[k] = { n: (dem[k]?.n || 0) + 1, t: nay };
  await putRow(ID_SAI, { dem });
}

// ----- Danh sách tài khoản -----
export async function layTaiKhoan() {
  return (await listRows(TIEN_TO_TK)).filter((r) => r.id === idTK(r.data?.u) && laTenDangNhap(r.data?.u)).map((r) => r.data);
}
export const khoaNguoi = (r) => `${khongDau(r.hoTen)}|${khongDau(r.donVi)}`;

/** Thêm người CHƯA có tài khoản (nhận theo họ tên + đơn vị). Người đã có giữ nguyên tài khoản, mật khẩu. */
export async function themTaiKhoan(rows) {
  const co = await layTaiKhoan();
  const daCo = new Set(co.map(khoaNguoi));
  const moi = dungTaiKhoan(rows.filter((r) => !daCo.has(khoaNguoi(r))), co.map((x) => x.u));
  const luc = new Date().toISOString();
  const them = [];
  for (let i = 0; i < moi.length; i += 8) {
    const kq = await Promise.all(moi.slice(i, i + 8).map(async ({ trung, ...x }) => {
      const r = await casRow(idTK(x.u), { ...x, bam: null, phien: 0, khoa: false, taoLuc: luc }, null);
      return r.ok ? x.u : null;
    }));
    them.push(...kq.filter(Boolean));
  }
  return { them, daCo: rows.length - moi.length };
}

// ----- Lập bộ tài khoản ban đầu -----
// Quản trị mở phân hệ → trình duyệt của Quản trị (có quyền đọc hồ sơ theo BƯỚC 12) gửi lên họ tên, đơn vị,
// chức vụ, ngạch. Máy chủ KHÔNG tự đọc dòng hr_data bằng khóa bí mật. Danh sách 43 người do Văn phòng chốt
// ngày 22/12/2026 ít hơn danh sách hồ sơ; kho mã công khai nên chỉ đặt ở đây MỘT mã băm của cả danh sách và
// bỏ bớt người cho tới khi khớp mã. Không khớp thì Quản trị nhập bằng tệp Excel.
const BAM_DS = 'fe2519a8acd618436de3b0308969dcb7c1c55aca6307dc08b8e97a7719327c27';
const SO_NGUOI = 43;
export const bamDanhSach = (khoa) => createHash('sha256').update([...khoa].sort().join('\n')).digest('hex');

/** Tìm đúng `so` người có mã băm danh sách = `ma` (thử bỏ 0-3 người). null = không khớp. */
export function chonTheoMaBam(rows, ma = BAM_DS, so = SO_NGUOI) {
  const thua = rows.length - so;
  if (thua < 0 || thua > 3) return null;
  const k = rows.map(khoaNguoi);
  const thu = (tu, bo) => {
    if (bo.length === thua) return bamDanhSach(k.filter((_, i) => !bo.includes(i))) === ma ? bo : null;
    for (let i = tu; i < k.length; i++) { const r = thu(i + 1, [...bo, i]); if (r) return r; }
    return null;
  };
  const bo = thu(0, []);
  return bo && rows.filter((_, i) => !bo.includes(i));
}
