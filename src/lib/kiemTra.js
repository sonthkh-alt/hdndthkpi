// ============================================================================
//  LÕI PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" (#/kiemtra) — THUẦN LOGIC.
//  Không React, không Supabase → chạy được bằng Node (phép kiểm) và dùng chung cho
//  hàm máy chủ api/kiemtra.js (máy chủ CHẤM LẠI bài từ ngân hàng câu hỏi, không tin
//  con số điểm trình duyệt gửi lên).
//
//  Ngân hàng câu hỏi (src/lib/kiemTraNganHang.js): mỗi câu { id, cd, m, q, a[4], g }
//    cd = mã chủ đề (TH1…AI4) · m = mức 1-4 · a[0] LUÔN là phương án đúng (lúc ra đề
//    mới xáo thứ tự) · g = giải thích hiện sau khi nộp bài.
// ============================================================================

// ----- 3 lĩnh vực × 4 chủ đề = 12 chủ đề -----
export const LINH_VUC = [
  { id: 'TH', ten: 'Tin học văn phòng', mau: 'sky' },
  { id: 'CS', ten: 'Chuyển đổi số', mau: 'emerald' },
  { id: 'AI', ten: 'Trí tuệ nhân tạo (AI)', mau: 'violet' },
];

export const CHU_DE = [
  { id: 'TH1', lv: 'TH', ten: 'Máy tính, hệ điều hành và quản lý tệp' },
  { id: 'TH2', lv: 'TH', ten: 'Soạn thảo văn bản và thể thức văn bản hành chính' },
  { id: 'TH3', lv: 'TH', ten: 'Bảng tính Excel và trình chiếu' },
  { id: 'TH4', lv: 'TH', ten: 'Internet, thư điện tử và làm việc trực tuyến' },
  { id: 'CS1', lv: 'CS', ten: 'Nhận thức chuyển đổi số trong cơ quan dân cử' },
  { id: 'CS2', lv: 'CS', ten: 'Văn bản điện tử, chữ ký số, nền tảng số dùng chung' },
  { id: 'CS3', lv: 'CS', ten: 'An toàn thông tin, bí mật nhà nước, dữ liệu cá nhân' },
  { id: 'CS4', lv: 'CS', ten: 'Dữ liệu và khai thác dữ liệu phục vụ tham mưu' },
  { id: 'AI1', lv: 'AI', ten: 'Kiến thức nền về trí tuệ nhân tạo' },
  { id: 'AI2', lv: 'AI', ten: 'Kỹ thuật ra lệnh cho AI (prompt)' },
  { id: 'AI3', lv: 'AI', ten: 'Ứng dụng AI trong công tác tham mưu' },
  { id: 'AI4', lv: 'AI', ten: 'An toàn, đạo đức và trách nhiệm khi dùng AI' },
];
export const chuDeCua = (id) => CHU_DE.find((c) => c.id === id) || null;

// ----- 4 mức trình độ -----
// giay = thời gian gợi ý cho MỘT câu ở mức đó (tổng thời gian đề = tổng các câu).
export const MUC = [
  {
    m: 1, ten: 'Mức 1 — Cơ bản', ngan: 'Cơ bản', giay: 40,
    moTa: 'Biết các khái niệm, thao tác cơ bản; sử dụng máy tính, văn bản, thư điện tử phục vụ việc thường ngày.',
    dinhHuong: 'Bồi dưỡng kỹ năng số nền tảng: thao tác Word, Excel cơ bản, quản lý tệp, thư điện tử công vụ, nhận diện lừa đảo trên mạng; làm quen công cụ AI ở mức hỏi đáp đơn giản và luôn kiểm chứng kết quả.',
  },
  {
    m: 2, ten: 'Mức 2 — Trung bình', ngan: 'Trung bình', giay: 55,
    moTa: 'Tự làm được các việc quen thuộc trên môi trường số, chọn đúng công cụ, hiểu vì sao làm như vậy.',
    dinhHuong: 'Nâng cao: Styles, mục lục, Track Changes; hàm Excel thống kê, lọc, PivotTable; xử lý văn bản điện tử, ký số; viết câu lệnh AI theo khung Vai trò – Bối cảnh – Việc – Dạng – Ràng buộc.',
  },
  {
    m: 3, ten: 'Mức 3 — Khá', ngan: 'Khá', giay: 70,
    moTa: 'Vận dụng thành thạo, kết hợp nhiều kỹ năng để xử lý tình huống công vụ, tự xử lý sự cố thường gặp.',
    dinhHuong: 'Chuyên sâu: tự động hóa (Mail Merge, mẫu văn bản, tra cứu dữ liệu), khai thác dữ liệu phục vụ báo cáo thẩm tra, giám sát; dùng AI có tài liệu nguồn, kiểm chứng trích dẫn; làm người hỗ trợ đồng nghiệp trong phòng.',
  },
  {
    m: 4, ten: 'Mức 4 — Nâng cao', ngan: 'Nâng cao', giay: 85,
    moTa: 'Phân tích, thiết kế quy trình số, đánh giá rủi ro, hướng dẫn người khác; có thể làm đầu mối chuyển đổi số, ứng dụng AI của đơn vị.',
    dinhHuong: 'Phát huy vai trò nòng cốt: tham gia xây dựng quy tắc sử dụng AI, thư viện câu lệnh, chuẩn dữ liệu của cơ quan; hướng dẫn, kèm cặp đồng nghiệp; đề xuất bài toán chuyển đổi số ưu tiên.',
  },
];
export const mucCua = (m) => MUC.find((x) => x.m === m) || MUC[0];

// ----- Các loại đề -----
// soMoiMuc: số câu MỖI MỨC lấy cho mỗi chủ đề (chuẩn: mỗi chủ đề 1 câu × 4 mức = 48 câu).
// Đề rút gọn: mỗi chủ đề 2 câu ở 2 mức (1+3 hoặc 2+4), phân sao cho mỗi mức đủ 6 câu.
export const LOAI_DE = [
  { id: 'rutgon', ten: 'Đề rút gọn', soCau: 24, moTa: '24 câu · 12 chủ đề × 2 câu · phù hợp kiểm tra nhanh, sàng lọc ban đầu.' },
  { id: 'chuan', ten: 'Đề chuẩn', soCau: 48, moTa: '48 câu · 12 chủ đề × 4 mức · xếp mức tin cậy hơn, khuyến nghị dùng khi đánh giá chính thức.' },
];
export const loaiDeCua = (id) => LOAI_DE.find((x) => x.id === id) || LOAI_DE[1];

// ----- Sinh số ngẫu nhiên có hạt giống (để máy chủ dựng lại được đúng đề) -----
export function rngTuHat(hat) {
  let h = 1779033703 ^ String(hat).length;
  for (let i = 0; i < String(hat).length; i++) {
    h = Math.imul(h ^ String(hat).charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function xao(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const taoHat = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/**
 * Dựng đề thi từ ngân hàng theo loại đề và hạt giống. Cùng (ngân hàng, loại, hạt) → cùng đề.
 * @returns {{ loai, hat, cau: [{ id, cd, m, thuTu:[4 chỉ số gốc theo thứ tự hiển thị] }], giay }}
 */
export function taoDe(nganHang, loaiId, hat) {
  const loai = loaiDeCua(loaiId);
  const rnd = rngTuHat(`${loai.id}|${hat}`);
  const theo = {};
  for (const c of nganHang) (theo[`${c.cd}|${c.m}`] ||= []).push(c);
  const lay = (cd, m, n) => xao(theo[`${cd}|${m}`] || [], rnd).slice(0, n);

  let chon = [];
  if (loai.id === 'rutgon') {
    // 6 chủ đề nhận cặp mức (1,3), 6 chủ đề nhận cặp (2,4) → mỗi mức đúng 6 câu.
    const cds = xao(CHU_DE.map((c) => c.id), rnd);
    cds.forEach((cd, i) => {
      const cap = i < 6 ? [1, 3] : [2, 4];
      for (const m of cap) chon.push(...lay(cd, m, 1));
    });
  } else {
    for (const c of CHU_DE) for (const m of [1, 2, 3, 4]) chon.push(...lay(c.id, m, 1));
  }
  // Sắp đề: dễ trước khó sau theo mức, trong cùng mức thì xáo chủ đề cho đỡ đơn điệu.
  chon = [1, 2, 3, 4].flatMap((m) => xao(chon.filter((c) => c.m === m), rnd));
  const cau = chon.map((c) => ({ id: c.id, cd: c.cd, m: c.m, thuTu: xao([0, 1, 2, 3], rnd) }));
  return { loai: loai.id, hat: String(hat), cau, giay: thoiGianDe(cau) };
}

export const thoiGianDe = (cau) => cau.reduce((s, c) => s + mucCua(c.m).giay, 0);
export const phutGiay = (s) => {
  const v = Math.max(0, Math.round(s));
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

// ----- Chấm điểm và xếp mức -----
// Trọng số điểm theo mức: câu khó được nhiều điểm hơn. Điểm quy về thang 100.
export const TRONG_SO = { 1: 1, 2: 2, 3: 3, 4: 4 };
/** Số câu đúng tối thiểu để "đạt" một mức có n câu: ≥ 60% (nhóm rất nhỏ ≤ 2 câu: ≥ 50%). */
export const nguongDat = (n) => (n <= 0 ? Infinity : n <= 2 ? Math.ceil(n / 2) : Math.ceil(0.6 * n));

/**
 * Mức đạt theo nguyên tắc TÍCH LŨY: đạt mức k khi đạt chuẩn ở MỌI mức từ 1 tới k.
 * (Làm đúng câu khó nhưng hổng kiến thức nền thì không được xếp mức cao.)
 * @param theoMuc {1:{dung,tong},…}
 * @returns 0..4 (0 = chưa đạt chuẩn Mức 1)
 */
export function mucDat(theoMuc) {
  let dat = 0;
  for (const m of [1, 2, 3, 4]) {
    const x = theoMuc[m] || { dung: 0, tong: 0 };
    if (x.tong === 0) continue;          // đề không có câu mức này thì không xét
    if (x.dung >= nguongDat(x.tong)) dat = m; else break;
  }
  return dat;
}

const rong = () => ({ dung: 0, tong: 0 });

/**
 * Chấm bài. `traLoi[id]` = chỉ số phương án GỐC (0 = đúng) người làm bài đã chọn, hoặc
 * không có (bỏ trống). Câu không có trong ngân hàng bị bỏ qua.
 */
export function chamBai(nganHang, de, traLoi) {
  const tra = new Map(nganHang.map((c) => [c.id, c]));
  const theoMuc = { 1: rong(), 2: rong(), 3: rong(), 4: rong() };
  const theoCD = Object.fromEntries(CHU_DE.map((c) => [c.id, rong()]));
  const theoLV = Object.fromEntries(LINH_VUC.map((l) => [l.id, { ...rong(), theoMuc: { 1: rong(), 2: rong(), 3: rong(), 4: rong() } }]));
  let diem = 0; let diemToiDa = 0; let dung = 0; let boTrong = 0;
  const chiTiet = [];
  for (const c of de.cau || []) {
    const goc = tra.get(c.id);
    if (!goc) continue;
    const chon = traLoi?.[c.id];
    const coChon = Number.isInteger(chon) && chon >= 0 && chon <= 3;
    const ok = coChon && chon === 0;
    const ts = TRONG_SO[goc.m] || 1;
    diemToiDa += ts;
    if (ok) { diem += ts; dung++; }
    if (!coChon) boTrong++;
    const lv = (chuDeCua(goc.cd) || {}).lv;
    for (const o of [theoMuc[goc.m], theoCD[goc.cd], lv && theoLV[lv], lv && theoLV[lv].theoMuc[goc.m]]) {
      if (!o) continue;
      o.tong++; if (ok) o.dung++;
    }
    chiTiet.push({ id: c.id, ok, chon: coChon ? chon : null });
  }
  const md = mucDat(theoMuc);
  const lvKQ = Object.fromEntries(Object.entries(theoLV).map(([k, v]) => [k, {
    dung: v.dung, tong: v.tong, tyLe: v.tong ? v.dung / v.tong : 0, muc: Math.max(1, mucDat(v.theoMuc)), chuaVung: mucDat(v.theoMuc) === 0,
  }]));
  return {
    tongCau: chiTiet.length, dung, boTrong,
    diem: diemToiDa ? Math.round((diem / diemToiDa) * 1000) / 10 : 0,  // thang 100, 1 chữ số thập phân
    theoMuc, theoCD, linhVuc: lvKQ,
    // Kết quả cuối luôn là Mức 1–4; chưa đạt chuẩn Mức 1 thì ghi Mức 1 kèm cờ "chưa vững".
    muc: Math.max(1, md), chuaVung: md === 0,
    chiTiet,
  };
}

/** Chủ đề cần bồi dưỡng: tỷ lệ đúng < 50% (đề có ≥ 2 câu của chủ đề đó). */
export function chuDeYeu(kq) {
  return CHU_DE.filter((c) => {
    const x = kq.theoCD?.[c.id];
    return x && x.tong >= 2 && x.dung / x.tong < 0.5;
  });
}
export function chuDeManh(kq) {
  return CHU_DE.filter((c) => {
    const x = kq.theoCD?.[c.id];
    return x && x.tong >= 2 && x.dung === x.tong;
  });
}

// ----- Thông tin người làm bài -----
export const CHUC_VU = [
  'Chánh Văn phòng', 'Phó Chánh Văn phòng', 'Trưởng phòng', 'Phó Trưởng phòng',
  'Trưởng Ban', 'Phó Trưởng Ban', 'Ủy viên chuyên trách', 'Đại biểu chuyên trách',
  'Chuyên viên chính', 'Chuyên viên', 'Cán sự', 'Kế toán', 'Văn thư, lưu trữ',
  'Nhân viên', 'Lái xe', 'Bảo vệ', 'Nhân viên phục vụ', 'Hợp đồng lao động',
];
export const DON_VI = [
  'Lãnh đạo Văn phòng', 'Phòng Công tác Hội đồng', 'Phòng Công tác Quốc hội',
  'Phòng Tổng hợp - Thông tin - Dân nguyện', 'Phòng Hành chính - Tổ chức - Quản trị',
  'Ban Kinh tế - Ngân sách', 'Ban Văn hóa - Xã hội', 'Ban Pháp chế', 'Ban Dân tộc',
  'Thường trực HĐND tỉnh', 'Đoàn ĐBQH tỉnh',
];

/** Chuẩn hóa số điện thoại Việt Nam: bỏ dấu cách/chấm/gạch, +84 → 0. Trả '' nếu sai. */
export function chuanSoDienThoai(s) {
  let v = String(s || '').replace(/[\s.\-()]/g, '');
  if (v.startsWith('+84')) v = `0${v.slice(3)}`;
  else if (/^84\d{9}$/.test(v)) v = `0${v.slice(2)}`;
  return /^0[35789]\d{8}$/.test(v) || /^02\d{9}$/.test(v) ? v : '';
}
/** Che bớt số điện thoại khi hiển thị cho người không phải quản trị: 0912***678. */
export const cheSo = (s) => (String(s || '').length >= 7 ? `${s.slice(0, 4)}***${s.slice(-3)}` : '');

const sach = (s, n) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);

/** Kiểm tra thông tin người làm bài. Trả { ok, loi:{trường:câu}, tt:{đã chuẩn hóa} }. */
export function kiemThongTin(tt) {
  const hoTen = sach(tt?.hoTen, 80);
  const chucVu = sach(tt?.chucVu, 80);
  const donVi = sach(tt?.donVi, 120);
  const soDienThoai = chuanSoDienThoai(tt?.soDienThoai);
  const loi = {};
  if (hoTen.length < 4 || !/\p{L}+\s+\p{L}+/u.test(hoTen)) loi.hoTen = 'Nhập đủ họ và tên (ít nhất hai từ).';
  else if (/[0-9<>{}[\]@#$%^*=+|\\/]/.test(hoTen)) loi.hoTen = 'Họ tên không chứa chữ số hoặc ký tự đặc biệt.';
  if (!soDienThoai) loi.soDienThoai = 'Số điện thoại chưa đúng (10 chữ số, bắt đầu bằng 0, ví dụ 0912 345 678).';
  if (chucVu.length < 2) loi.chucVu = 'Chọn hoặc nhập chức vụ.';
  if (donVi.length < 2) loi.donVi = 'Chọn hoặc nhập đơn vị công tác.';
  return { ok: !Object.keys(loi).length, loi, tt: { hoTen, soDienThoai, chucVu, donVi } };
}

/** Kiểm tra đề gửi lên máy chủ có đúng cấu trúc loại đề không (chống tự dựng đề toàn câu dễ). */
export function kiemCauTrucDe(nganHang, de) {
  if (!de || !Array.isArray(de.cau) || !de.hat) return 'Thiếu đề thi.';
  const chuan = taoDe(nganHang, de.loai, de.hat);
  if (chuan.cau.length !== de.cau.length) return 'Đề thi không khớp cấu trúc.';
  for (let i = 0; i < chuan.cau.length; i++) if (chuan.cau[i].id !== de.cau[i].id) return 'Đề thi không khớp ngân hàng câu hỏi.';
  return '';
}

/** Thống kê ngân hàng: số câu theo chủ đề × mức. */
export function thongKeNganHang(nganHang) {
  const bang = Object.fromEntries(CHU_DE.map((c) => [c.id, { 1: 0, 2: 0, 3: 0, 4: 0, tong: 0 }]));
  for (const c of nganHang) { const r = bang[c.cd]; if (r && r[c.m] !== undefined) { r[c.m]++; r.tong++; } }
  return bang;
}

/** Tổng hợp nhiều bài làm (màn thống kê của Quản trị). */
export function tongHop(ds) {
  const theoMuc = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const cd = Object.fromEntries(CHU_DE.map((c) => [c.id, { dung: 0, tong: 0 }]));
  let diem = 0;
  for (const b of ds) {
    theoMuc[b.kq?.muc] = (theoMuc[b.kq?.muc] || 0) + 1;
    diem += Number(b.kq?.diem) || 0;
    for (const c of CHU_DE) {
      const x = b.kq?.theoCD?.[c.id];
      if (x) { cd[c.id].dung += x.dung; cd[c.id].tong += x.tong; }
    }
  }
  return { soBai: ds.length, theoMuc, diemTB: ds.length ? Math.round((diem / ds.length) * 10) / 10 : 0, theoCD: cd };
}
