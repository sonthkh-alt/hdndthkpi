// Sinh public/nghi-truong-so-cds/data/cau-hoi.js (bản game "Nghị trường số – Hành trình công chức số")
// TỪ ngân hàng câu hỏi của phân hệ Kiểm tra trình độ (src/lib/kiemTraNganHang.js).
// Chạy lại mỗi khi sửa ngân hàng:  node tools/nghitruongso/tao-cau-hoi.mjs
// Không sửa tay tệp sinh ra.
import { writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NGAN_HANG } from '../../src/lib/kiemTraNganHang.js';
import { CHU_DE } from '../../src/lib/kiemTra.js';

// 16 chủ đề → 10 chặng dọc sông Mã (mã chặng giữ nguyên của game gốc vì sa bàn 3D, tranh, thuyết minh dùng mã này).
export const CHANG = {
  nt: ['CS1', 'QL4'], bc: ['TH1'], tc: ['TH2'], nv: ['TH3'], kh: ['TH4'],
  gs: ['QL1', 'QL2', 'CS2'], ct: ['CS3'], vb: ['QL3', 'CS4'], ns: ['AI1', 'AI2'], th: ['AI3', 'AI4'],
};
const chang = {};
for (const [st, ds] of Object.entries(CHANG)) for (const c of ds) chang[c] = st;
// 4 mức trình độ → 3 cấp độ của game: Mức 1 = Dễ, Mức 2 = Vừa, Mức 3 và 4 = Khó (giữ mức gốc ở trường mk).
const capDo = (m) => (m <= 1 ? 1 : m === 2 ? 2 : 3);
const tenCD = Object.fromEntries(CHU_DE.map((c) => [c.id, c.ten]));

const q = NGAN_HANG.map((c) => {
  if (!chang[c.cd]) throw new Error('Chủ đề chưa gắn chặng: ' + c.cd);
  if (!Array.isArray(c.a) || c.a.length !== 4) throw new Error('Câu thiếu phương án: ' + c.id);
  return { id: c.id, cd: chang[c.cd], m: capDo(c.m), mk: c.m, k: c.cd, l: 'kt', q: c.q, a: c.a, why: c.g || '', ...(c.dt?.length ? { dt: c.dt } : {}),
    cc: `Chủ đề ${c.cd} · ${tenCD[c.cd]} · Mức ${c.m}` };
});
const out = fileURLToPath(new URL('../../public/nghi-truong-so-cds/data/cau-hoi.js', import.meta.url));
const chu = '/* Tệp sinh tự động từ src/lib/kiemTraNganHang.js bằng tools/nghitruongso/tao-cau-hoi.mjs. Đừng sửa tay. */\n'
  + 'window.NTS_BANK=' + JSON.stringify({ v: 'cds-2026-12', chude: tenCD, q }) + ';\n';
writeFileSync(out, chu);
console.log('Đã ghi', q.length, 'câu →', out);
// Bộ ra đề thi thử: chép nguyên để game và máy chủ dựng CÙNG một đề (tệp nguồn không có import).
copyFileSync(fileURLToPath(new URL('../../src/lib/kiemTra.js', import.meta.url)), fileURLToPath(new URL('../../public/nghi-truong-so-cds/data/kiem-tra.js', import.meta.url)));
