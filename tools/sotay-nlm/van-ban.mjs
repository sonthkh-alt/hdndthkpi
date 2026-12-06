// ============================================================================
//  DỰNG KHO NGUYÊN VĂN CHO "HỎI LÀ CÓ TRẢ LỜI" (Sổ tay AI phiên bản 2)
//  ---------------------------------------------------------------------------
//  Gemini Notebook API CHƯA có hỏi đáp (lộ trình của Google: "Retrieving
//  information from a notebook"), nên muốn trả lời NGAY trong ứng dụng thì phân
//  hệ tự trả lời bằng chính bộ truy hồi có trích dẫn (src/lib/soTayAI.js) trên
//  NGUYÊN VĂN của cùng các văn bản đã nạp lên notebook.
//
//  Công cụ này tải các văn bản CÔNG KHAI (đường dẫn .pdf/.docx chính thức trong
//  danh mục nguồn), trích lớp chữ, rồi ghi mỗi sổ tay một tệp tĩnh:
//      public/sotay/vb/ST-01.json … ST-06.json  +  muc-luc.json
//  Trình duyệt tải đúng tệp của sổ tay đang hỏi — không phình dòng st_data.
//
//  Bỏ qua: văn bản đã loại, hết hiệu lực, CHƯA có hiệu lực; trang web/tệp .doc
//  (không tự trích được); PDF ẢNH QUÉT (lớp chữ quá ngắn so với số trang).
//
//  Chạy:  node tools/sotay-nlm/van-ban.mjs          (ghi tệp)
//         node tools/sotay-nlm/van-ban.mjs --thu    (chỉ đo, không ghi)
// ============================================================================
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { napSoTay, taiTep } from './chay.mjs';
import { trichXuat } from '../../api/_lib/docText.js';
import { cachNapNguon, MIME_TEP, duoiTep } from '../../src/lib/soTayNLM.js';
import { chuaCoHieuLuc } from '../../src/lib/soTayTraCuu.js';

const GOC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RA = join(GOC, 'public', 'sotay', 'vb');
export const TOI_THIEU_KY_TU = 3000;     // ít hơn thế = gần như chắc là ảnh quét

/** Làm sạch chữ trích từ PDF: NFC, bỏ khoảng trắng cuối dòng, gộp dòng trống. */
export function lamSach(t) {
  return String(t || '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function chay(argv) {
  const thu = argv.includes('--thu');
  const homNay = new Date().toISOString().slice(0, 10);
  const { doc, nguonDuLieu } = await napSoTay({});
  console.log(`Dữ liệu sổ tay: ${nguonDuLieu}`);
  const daTai = new Map();      // lienKet → { text } | { loi }
  const mucLuc = { v: 1, ngay: homNay, soTay: [] };
  if (!thu) mkdirSync(RA, { recursive: true });

  for (const s of doc.soTay) {
    const vanBan = []; const boQua = [];
    for (const n of doc.nguon.filter((x) => x.soTayId === s.id && x.kiemTra !== 'loai')) {
      const ten = n.soHieu || n.ten;
      if (n.hieuLuc === 'het') { boQua.push({ soHieu: ten, lyDo: 'hết hiệu lực' }); continue; }
      if (chuaCoHieuLuc(n, homNay)) { boQua.push({ soHieu: ten, lyDo: `chưa có hiệu lực (từ ${n.hieuLucTu})` }); continue; }
      if (cachNapNguon(n) !== 'tep') { boQua.push({ soHieu: ten, lyDo: 'không có tệp .pdf/.docx tải thẳng được' }); continue; }
      if (!daTai.has(n.lienKet)) {
        const duoi = duoiTep(n.lienKet);
        try {
          const b = await taiTep(n.lienKet, MIME_TEP[duoi]);
          daTai.set(n.lienKet, { text: lamSach(await trichXuat(`x.${duoi}`, Buffer.from(b))) });
        } catch (e) { daTai.set(n.lienKet, { loi: e.message }); }
      }
      const r = daTai.get(n.lienKet);
      if (r.loi) { boQua.push({ soHieu: ten, lyDo: `tải không được: ${r.loi.slice(0, 120)}` }); continue; }
      if (r.text.length < TOI_THIEU_KY_TU) { boQua.push({ soHieu: ten, lyDo: 'PDF ảnh quét — không có lớp chữ' }); continue; }
      vanBan.push({ id: n.id, soHieu: n.soHieu, ten: n.ten, coQuan: n.coQuan, ngayBanHanh: n.ngayBanHanh, lienKet: n.lienKet, text: r.text });
    }
    const soKyTu = vanBan.reduce((a, v) => a + v.text.length, 0);
    console.log(`\n${s.ma} ${s.ten}: ${vanBan.length} văn bản · ${soKyTu.toLocaleString('vi-VN')} ký tự`);
    for (const v of vanBan) console.log(`   + ${v.soHieu.padEnd(24)} ${v.text.length.toLocaleString('vi-VN')} ký tự`);
    for (const b of boQua) console.log(`   - ${b.soHieu.slice(0, 40).padEnd(24)} ${b.lyDo}`);
    mucLuc.soTay.push({ ma: s.ma, soVanBan: vanBan.length, soKyTu, boQua });
    if (!thu) writeFileSync(join(RA, `${s.ma}.json`), JSON.stringify({ v: 1, ma: s.ma, ngay: homNay, vanBan }), 'utf8');
  }
  if (!thu) writeFileSync(join(RA, 'muc-luc.json'), JSON.stringify(mucLuc, null, 1), 'utf8');
  console.log(thu ? '\n(--thu: chưa ghi tệp.)' : `\nĐã ghi ${mucLuc.soTay.length} tệp vào public/sotay/vb/ — commit rồi push để lên mạng.`);
}

const laLenhChinh = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (laLenhChinh) chay(process.argv.slice(2)).catch((e) => { console.error('✗', e.message); process.exitCode = 1; });
