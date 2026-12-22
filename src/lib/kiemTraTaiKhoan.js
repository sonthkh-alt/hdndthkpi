// ============================================================================
//  TÀI KHOẢN NGƯỜI HỌC của phân hệ Kiểm tra trình độ và game "Nghị trường số" — THUẦN LOGIC
//  (trình duyệt và hàm máy chủ dùng chung, chạy được bằng Node).
//   • Tên đăng nhập = TÊN + chữ cái đầu của họ, đệm: "Nguyễn Văn An" → annv,
//     "Trần Thị Thu Hà" → hattt. Trùng thì người đứng sau (theo thứ tự đơn vị) thêm số 2, 3…
//   • Sáu NHÓM CHỨC DANH quyết định đề ưu tiên câu hỏi nào (trường `dt` của câu hỏi).
//  ⚠️ Kho mã công khai: KHÔNG đặt danh sách họ tên cán bộ vào đây.
// ============================================================================

export const NHOM_CD = [
  { id: 'LD', ten: 'Lãnh đạo HĐND, Đoàn ĐBQH, các Ban, đại biểu' },
  { id: 'VP', ten: 'Lãnh đạo Văn phòng' },
  { id: 'TP', ten: 'Lãnh đạo phòng' },
  { id: 'CV', ten: 'Chuyên viên tham mưu, giúp việc' },
  { id: 'HC', ten: 'Hành chính, văn thư, tổ chức, kế toán' },
  { id: 'HT', ten: 'Lái xe, phục vụ, hỗ trợ' },
];
export const nhomCDCua = (id) => NHOM_CD.find((x) => x.id === id) || null;

const gon = (s) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
export const khongDau = (s) => gon(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** "Nguyễn Văn An" → "annv". */
export function taoTenDangNhap(hoTen) {
  const t = khongDau(hoTen).replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  if (!t.length) return '';
  return t[t.length - 1] + t.slice(0, -1).map((x) => x[0]).join('');
}
export const laTenDangNhap = (u) => /^[a-z]{2,24}\d{0,2}$/.test(String(u || ''));

// Thứ tự đơn vị: người ở đơn vị đứng trước giữ tên đăng nhập không có số.
const THU_TU = ['lanh dao hdnd', 'lanh dao doan', 'lanh dao cac ban', 'lanh dao van phong', 'dai bieu', 'phong cong tac quoc hoi', 'phong cong tac hoi dong', 'phong tong hop', 'phong hanh chinh'];
export const hangDonVi = (dv) => { const k = khongDau(dv); const i = THU_TU.findIndex((x) => k.startsWith(x)); return i < 0 ? THU_TU.length : i; };

/** Chức vụ gọn để hiển thị (hệ thống nguồn ghi tên chức danh theo danh mục chung, dài và lệch cơ quan). */
export function chucVuGon({ donVi, chucVu, ngach }) {
  const dv = khongDau(donVi); const cv = khongDau(chucVu); const pho = cv.startsWith('pho');
  if (dv.startsWith('lanh dao hdnd')) return cv.includes('thuong truc') ? 'Phó Chủ tịch Thường trực HĐND tỉnh' : pho ? 'Phó Chủ tịch HĐND tỉnh' : gon(chucVu) || 'Lãnh đạo HĐND tỉnh';
  if (dv.startsWith('lanh dao doan')) return pho ? 'Phó Trưởng đoàn ĐBQH tỉnh' : gon(chucVu) || 'Lãnh đạo Đoàn ĐBQH tỉnh';
  if (dv.startsWith('lanh dao cac ban')) return pho ? 'Phó Trưởng Ban của HĐND tỉnh' : cv.startsWith('truong') ? 'Trưởng Ban của HĐND tỉnh' : 'Lãnh đạo Ban của HĐND tỉnh';
  if (dv.startsWith('lanh dao van phong')) return pho ? 'Phó Chánh Văn phòng' : cv.startsWith('chanh') ? 'Chánh Văn phòng' : gon(chucVu) || 'Lãnh đạo Văn phòng';
  if (dv.startsWith('dai bieu')) return gon(chucVu) || 'Đại biểu dân cử';
  if (dv.startsWith('phong')) {
    if (/^pho truong phong/.test(cv)) return 'Phó Trưởng phòng';
    if (/^truong phong/.test(cv)) return 'Trưởng phòng';
    const n = gon(ngach);
    if (/^lai xe/.test(khongDau(n))) return 'Lái xe';
    if (/phuc vu/.test(khongDau(n))) return 'Nhân viên phục vụ';
    return gon(chucVu) || n || 'Công chức';
  }
  return gon(chucVu) || gon(ngach) || 'Cán bộ, công chức';
}

/** Nhóm chức danh của một người (LD · VP · TP · CV · HC · HT). */
export function nhomCua({ donVi, chucVu, ngach }) {
  const dv = khongDau(donVi); const cv = khongDau(chucVu); const ng = khongDau(ngach);
  if (/chanh van phong/.test(cv) || dv.startsWith('lanh dao van phong')) return 'VP';
  if (/^(lanh dao (hdnd|doan|cac ban)|dai bieu)/.test(dv)) return 'LD';
  if (/truong phong/.test(cv)) return 'TP';
  if (/lai xe|phuc vu|bao ve|tap vu|le tan/.test(`${cv} ${ng}`)) return 'HT';
  if (dv.startsWith('phong hanh chinh')) return 'HC';
  return 'CV';
}

/**
 * Dựng danh sách tài khoản từ các dòng { hoTen, donVi, chucVu, ngach }.
 * @param daCo tập tên đăng nhập đã dùng (khi nhập bổ sung).
 */
export function dungTaiKhoan(rows, daCo = []) {
  const dung = new Set(daCo);
  return rows
    .map((r, i) => ({ hoTen: gon(r.hoTen), donVi: gon(r.donVi), chucVu: gon(r.chucVu), ngach: gon(r.ngach), i }))
    .filter((r) => r.hoTen)
    .sort((a, b) => hangDonVi(a.donVi) - hangDonVi(b.donVi) || a.i - b.i)
    .map((r) => {
      const goc = taoTenDangNhap(r.hoTen);
      let u = goc; for (let k = 2; dung.has(u); k++) u = `${goc}${k}`;
      dung.add(u);
      return { u, hoTen: r.hoTen, donVi: r.donVi, chucVu: chucVuGon(r), nhom: nhomCua(r), trung: u !== goc };
    });
}

/** Đọc bảng (mảng dòng, lấy từ tệp Excel) thành các dòng người; nhận cột theo TÊN tiêu đề. */
export function docBangDanhSach(aoa) {
  const tim = (h, ds) => h.findIndex((x) => ds.some((d) => khongDau(x).startsWith(d)));
  for (let i = 0; i < Math.min(aoa.length, 15); i++) {
    const h = (aoa[i] || []).map((x) => String(x ?? ''));
    const cTen = tim(h, ['ho va ten', 'ho ten']);
    if (cTen < 0) continue;
    const cDV = tim(h, ['don vi', 'phong ban', 'phong']); const cCV = tim(h, ['chuc vu']); const cNg = tim(h, ['ngach', 'chuc danh']);
    const o = (r, c) => (c >= 0 ? String(r[c] ?? '') : '');
    return aoa.slice(i + 1).map((r) => ({ hoTen: gon(o(r || [], cTen)), donVi: gon(o(r || [], cDV)), chucVu: gon(o(r || [], cCV)), ngach: gon(o(r || [], cNg)) })).filter((r) => r.hoTen);
  }
  return [];
}

/** Kiểm mật khẩu mới do người dùng tự đặt. Trả '' nếu hợp lệ. */
export function kiemMatKhauMoi(moi, u) {
  const m = String(moi || '');
  if (m.length < 6) return 'Mật khẩu mới cần ít nhất 6 ký tự.';
  if (m.length > 72) return 'Mật khẩu mới dài quá 72 ký tự.';
  if (m.toLowerCase() === String(u).toLowerCase()) return 'Mật khẩu mới không được trùng tên đăng nhập.';
  if (/^(.)\1+$/.test(m) || ['123456', '1234567', '12345678', '123456789', 'password'].includes(m.toLowerCase())) return 'Mật khẩu này quá dễ đoán, hãy chọn mật khẩu khác.';
  return '';
}
