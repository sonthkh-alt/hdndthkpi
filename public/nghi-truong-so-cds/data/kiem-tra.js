// ============================================================================
//  LÕI PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" (#/kiemtra) — THUẦN LOGIC.
//  Không React, không Supabase → chạy được bằng Node (phép kiểm) và dùng chung cho
//  hàm máy chủ api/kiemtra.js (máy chủ CHẤM LẠI bài từ ngân hàng câu hỏi, không tin
//  con số điểm trình duyệt gửi lên).
//
//  Tệp này còn được chép nguyên vào game (public/nghi-truong-so-cds/data/kiem-tra.js) để
//  game và phân hệ ra CÙNG một đề — không thêm import vào đây.
//
//  Ngân hàng câu hỏi (src/lib/kiemTraNganHang.js): mỗi câu { id, cd, m, q, a[4], g, dt? }
//    dt = nhóm chức danh câu hỏi dành riêng (LD VP TP CV HC HT; không có = dùng chung)
//    cd = mã chủ đề (TH1…AI4, QL1…QL4) · m = mức 1-4 · a[0] LUÔN là phương án đúng (lúc ra đề
//    mới xáo thứ tự) · g = giải thích hiện sau khi nộp bài.
// ============================================================================

// ----- 4 lĩnh vực × 4 chủ đề = 16 chủ đề -----
export const LINH_VUC = [
  { id: 'QL', ten: 'Hệ thống quản lý văn bản và hồ sơ công việc', ngan: 'QLVB & HSCV', mau: 'rose' },
  { id: 'TH', ten: 'Tin học văn phòng', ngan: 'Tin học', mau: 'sky' },
  { id: 'CS', ten: 'Chuyển đổi số', ngan: 'CĐS', mau: 'emerald' },
  { id: 'AI', ten: 'Trí tuệ nhân tạo (AI)', ngan: 'AI', mau: 'violet' },
];

export const CHU_DE = [
  { id: 'QL1', lv: 'QL', ten: 'Tài khoản và xử lý văn bản đến trên hệ thống' },
  { id: 'QL2', lv: 'QL', ten: 'Dự thảo, trình ký, ký số, phát hành văn bản đi' },
  { id: 'QL3', lv: 'QL', ten: 'Hồ sơ công việc, giao việc, theo dõi tiến độ' },
  { id: 'QL4', lv: 'QL', ten: 'Dùng hệ thống theo vị trí việc làm của Văn phòng' },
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

// ----- Đề thi -----
// moiMuc: số câu lấy ở MỖI MỨC cho từng lĩnh vực (đề có đủ 4 mức, số câu các mức bằng nhau).
// Trong một lĩnh vực, các chủ đề được lấy XOAY VÒNG nên đề nào cũng phủ đủ 16 chủ đề.
// Từ 22/12/2026 chỉ còn MỘT đề: đề chuẩn 48 câu (người dùng quyết định).
export const LOAI_DE = [
  { id: 'chuan', ten: 'Đề chuẩn', soCau: 48, phut: 50, moiMuc: { QL: 3, TH: 3, CS: 3, AI: 3 } },
];
// Hai đề ĐÃ BỎ, không ra đề mới nữa. Giữ định nghĩa để lịch sử, thống kê đọc đúng bài cũ và để
// người đang làm dở lúc đổi vẫn nộp được (máy chủ dựng lại đề theo loại).
export const LOAI_DE_CU = [
  { id: 'thithu', ten: 'Đề 40 câu (cũ)', soCau: 40, phut: 45, moiMuc: { QL: 3, TH: 2, CS: 2, AI: 3 } },
  { id: 'rutgon', ten: 'Đề 24 câu (cũ)', soCau: 24, phut: 25, moiMuc: { QL: 1, TH: 2, CS: 1, AI: 2 } },
];
export const loaiDeCua = (id) => [...LOAI_DE, ...LOAI_DE_CU].find((x) => x.id === id) || LOAI_DE[0];
/** Tỷ lệ câu lấy từ nhóm "dành riêng cho chức danh" khi chủ đề, mức đó có câu như vậy. */
const TY_LE_RIENG = 0.6;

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
 * Dựng đề thi từ ngân hàng. Cùng (ngân hàng, loại, hạt, nhóm chức danh) → cùng đề.
 * @param nhom nhóm chức danh của người thi (LD VP TP CV HC HT): ưu tiên câu gắn nhóm đó,
 *             không lấy câu dành riêng cho nhóm khác. Bỏ trống = không phân biệt.
 * @returns {{ loai, hat, nhom, cau: [{ id, cd, m, thuTu:[4 chỉ số gốc theo thứ tự hiển thị] }], giay }}
 */
export function taoDe(nganHang, loaiId, hat, nhom = '') {
  const loai = loaiDeCua(loaiId);
  const rnd = rngTuHat(`${loai.id}|${hat}|${nhom}`);
  const theo = {};
  for (const c of nganHang) (theo[`${c.cd}|${c.m}`] ||= []).push(c);
  const da = new Set();
  const lay = (cd, m) => {
    const kho = (theo[`${cd}|${m}`] || []).filter((c) => !da.has(c.id));
    if (!kho.length) return null;
    const chung = kho.filter((c) => !c.dt?.length);
    const rieng = nhom ? kho.filter((c) => c.dt?.includes(nhom)) : [];
    const uuTien = rnd() < TY_LE_RIENG;
    const nguon = !nhom ? kho : rieng.length && (uuTien || !chung.length) ? rieng : chung.length ? chung : kho;
    const c = nguon[Math.floor(rnd() * nguon.length)];
    da.add(c.id);
    return c;
  };

  let chon = [];
  for (const lv of LINH_VUC) {
    const cds = xao(CHU_DE.filter((c) => c.lv === lv.id).map((c) => c.id), rnd);
    let k = 0;
    for (const m of [1, 2, 3, 4]) {
      for (let i = 0; i < loai.moiMuc[lv.id]; i++) { const c = lay(cds[k++ % cds.length], m); if (c) chon.push(c); }
    }
  }
  // Sắp đề: dễ trước khó sau theo mức, trong cùng mức thì xáo chủ đề cho đỡ đơn điệu.
  chon = [1, 2, 3, 4].flatMap((m) => xao(chon.filter((c) => c.m === m), rnd));
  const cau = chon.map((c) => ({ id: c.id, cd: c.cd, m: c.m, thuTu: xao([0, 1, 2, 3], rnd) }));
  return { loai: loai.id, hat: String(hat), nhom, cau, giay: loai.phut * 60 };
}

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
