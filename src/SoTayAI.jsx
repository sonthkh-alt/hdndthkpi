// ============================================================================
//  PHÂN HỆ "SỔ TAY AI — HỎI ĐÁP, TRA CỨU CÓ TRÍCH DẪN NGUỒN"  (#/sotay)
//
//  Thực hiện NHIỆM VỤ ĐỘT PHÁ đã đăng ký (Trục 3, Mục V.5(4) Đề án):
//  "Thí điểm hỏi đáp, tra cứu bằng trí tuệ nhân tạo về các lĩnh vực của cơ quan
//   dân cử: xây dựng các sổ tay AI theo lĩnh vực để cán bộ, công chức Văn phòng,
//   các Ban và đại biểu chat, hỏi đáp, tra cứu có trích dẫn nguồn."
//
//  Phân hệ làm ĐỒNG THỜI hai việc:
//   ① CÔNG CỤ — hỏi đáp có trích dẫn ngay trên kho văn bản của từng sổ tay.
//   ② QUẢN LÝ THÍ ĐIỂM — theo dõi đủ 4 chỉ tiêu và 3 mốc thời gian đã đăng ký:
//      06 sổ tay · ≥50 câu hỏi mẫu đã đối chiếu nguồn · Quy tắc sử dụng AI +
//      100% CBCC Văn phòng được hướng dẫn · thời gian tra cứu giảm ≥30%.
//
//  ⚠️ Ô "Liên kết NotebookLM" của mỗi sổ tay là để gắn đúng notebook đã lập trên
//     NotebookLM như tên nhiệm vụ đăng ký — hai bên dùng CHUNG một danh mục nguồn
//     đã kiểm tra, nên sổ tay ở đây vừa là nơi quản lý nguồn vừa tra cứu được ngay.
// ============================================================================
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Home, BookOpen, Search, Library, ListChecks, ShieldAlert, GraduationCap, FileBarChart,
  Plus, Trash2, Upload, Link2, CheckCircle2, AlertTriangle, Loader2, Send, Clock,
  FileText, ExternalLink, Sparkles, Info, RotateCcw, Save, Download, Target,
  NotebookPen, Copy, LogIn, Share2, CloudUpload, Plug, CalendarClock,
} from 'lucide-react';
import { getSession, onAuthChange } from './lib/auth';
import { docTaiLieu } from './lib/troLyAI';
import {
  dungChiMuc, truyHoi, dungNguCanh, gopVanBan, docTrichDan, coTrichDan, motTrichDan,
  thongKeSoTay, giamThoiGian, tienDoNhiemVu, phanTramNhiemVu, conLaiNgay, loc,
  HIEU_LUC, hieuLucOf, KIEM_TRA, kiemTraOf, TRANG_THAI_SO_TAY, trangThaiOf,
  TRANG_THAI_CAU_HOI, cauHoiOf, HINH_THUC_HD, CHI_TIEU,
  newNguon, newCauHoi, newHuongDan, ganNguyenVan, kichThuoc, newId, CANH_BAO_KB,
  chuanHoaNLM, daGanNLM, NLM_HOST, NLM_MAU, BUOC_DUNG_NLM, BUOC_LAP_NLM,
} from './lib/soTayAI';
import { fetchST, saveST, khoiTaoNeuTrong, hoiSoTay, xemHanMucSoTay } from './lib/soTayStore';
import { lienKetDeNap, chuaCoHieuLuc, NGAY_TRA_CUU } from './lib/soTayTraCuu';
import { keHoachNLM, tongKeHoach, docKetQuaNLM, apKetQuaNLM } from './lib/soTayNLM';
import { urlAnToan } from './lib/urlAnToan';

// Thứ tự tab theo ĐÚNG đường đi của người dùng: xem tiến độ → mở sổ tay trên
// NotebookLM (nơi hỏi đáp CHÍNH) → chuẩn bị nguồn → câu hỏi mẫu → quy tắc →
// hướng dẫn cán bộ → tra nhanh tại chỗ (chỉ là lối dự phòng) → báo cáo.
const TABS = [
  { k: 'tongquan', ten: 'Tổng quan', icon: Target },
  { k: 'notebook', ten: 'Sổ tay trên NotebookLM', icon: NotebookPen },
  { k: 'nguon', ten: 'Nguồn của sổ tay', icon: Library },
  { k: 'cauhoi', ten: 'Câu hỏi mẫu', icon: ListChecks },
  { k: 'quytac', ten: 'Quy tắc dùng AI', icon: ShieldAlert },
  { k: 'huongdan', ten: 'Hướng dẫn cán bộ', icon: GraduationCap },
  { k: 'tracuu', ten: 'Tra nhanh tại chỗ', icon: Search },
  { k: 'baocao', ten: 'Báo cáo', icon: FileBarChart },
];

const inp = 'w-full border border-slate-200 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 outline-none focus:border-violet-400 disabled:bg-slate-50 disabled:text-slate-500';
const lab = 'text-[11px] font-semibold text-slate-500 mb-1 block';
const nutChinh = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
// Ghi vào bộ nhớ tạm. Trình duyệt có thể TỪ CHỐI (trang chưa có tiêu điểm, chưa cấp quyền,
// http không an toàn) — khi đó lời hứa bị từ chối; phải bắt lại và báo thật, đừng báo "đã sao chép".
async function saoChepChu(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}
const nutPhu ='inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold disabled:opacity-50';

const homNay = () => new Date().toISOString().slice(0, 10);
const ngayVN = (s) => { if (!s) return ''; const [y, m, d] = String(s).split('-'); return d ? `${d}/${m}/${y}` : s; };

export default function SoTayAI({ onHome }) {
  const [doc, setDoc] = useState(null);
  const [tab, setTab] = useState('tongquan');
  const [phien, setPhien] = useState(null);
  const [dangLuu, setDangLuu] = useState(false);
  const [thongBao, setThongBao] = useState(null);
  const [soTayId, setSoTayId] = useState('');
  // PHIÊN BẢN 2 (06/12/2026, người dùng yêu cầu): mặc định là màn "chọn sổ tay → hỏi".
  // 8 tab quản lý thí điểm cũ lùi về sau nút "Quản lý thí điểm" cho Tổ công tác.
  const [cheDo, setCheDo] = useState('hoi');
  const daKhoiTao = useRef(false);

  const coQuyenGhi = !!phien;     // đăng nhập thật mới được ghi lên máy chủ (RLS)
  const bao = useCallback((kieu, chu) => { setThongBao({ kieu, chu }); setTimeout(() => setThongBao(null), 5200); }, []);

  // ---- Nạp dữ liệu + phiên đăng nhập -------------------------------------
  useEffect(() => {
    let alive = true;
    getSession().then((s) => { if (alive) setPhien(s || null); });
    const off = onAuthChange((s) => setPhien(s || null));
    fetchST().then((d) => {
      if (!alive) return;
      const { doc: d2 } = khoiTaoNeuTrong(d);
      setDoc(d2);
      setSoTayId((cu) => cu || d2.soTay[0]?.id || '');
    });
    return () => { alive = false; off && off(); };
  }, []);

  // Người đăng nhập đầu tiên mở phân hệ mà máy chủ chưa có gì → ghi bộ khởi tạo
  // lên máy chủ để mọi người cùng thấy một bản (nguyên tắc chung của hệ thống:
  // "dữ liệu mẫu = dữ liệu chính thống").
  useEffect(() => {
    if (!doc || !coQuyenGhi || daKhoiTao.current) return;
    if (doc.updatedAt) { daKhoiTao.current = true; return; }
    daKhoiTao.current = true;
    saveST(doc).then((r) => { if (r.ok) setDoc(r.doc); });
  }, [doc, coQuyenGhi]);

  const luu = async (d) => {
    setDoc(d);
    if (!coQuyenGhi) { bao('canh', 'Thay đổi chỉ nằm trên máy này — hãy đăng nhập để lưu lên máy chủ.'); return; }
    setDangLuu(true);
    const r = await saveST(d);
    setDangLuu(false);
    if (r.ok) { setDoc(r.doc); bao('ok', 'Đã lưu lên máy chủ.'); }
    else bao('loi', 'Chưa lưu được lên máy chủ — bản trên máy vẫn giữ.');
  };

  const soTay = doc?.soTay || [];
  const hienTai = soTay.find((s) => s.id === soTayId) || soTay[0] || null;

  if (!doc) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">Đang nạp sổ tay…</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif" }}>
      <header className="bg-gradient-to-br from-[#2e1065] via-[#5b21b6] to-[#6d28d9] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <button onClick={onHome} title="Về Trang chủ (chọn phân hệ khác)" className="shrink-0 w-10 h-10 rounded-xl bg-white/10 border border-white/25 hover:bg-white/20 flex items-center justify-center transition-colors"><Home className="w-5 h-5" /></button>
            <div className="shrink-0 w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow-lg ring-2 ring-white/40 p-1.5">
              <img src="/quoc-huy.svg" alt="Quốc huy Việt Nam" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-violet-200">Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-300 text-amber-950">Bản demo thử nghiệm</span>
              </div>
              <h1 className="text-base sm:text-xl font-extrabold leading-tight">Sổ tay AI — hỏi đáp, tra cứu có trích dẫn nguồn</h1>
              <p className="text-white/80 text-[11px] sm:text-xs mt-0.5">{cheDo === 'hoi' ? 'Chọn sổ tay theo lĩnh vực rồi đặt câu hỏi' : 'Quản lý thí điểm · Nhiệm vụ đột phá · Trục 3 · Mục V.5(4) Đề án'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {dangLuu && <span className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20">Đang lưu…</span>}
            {cheDo === 'hoi' ? (
              <button id="st-mo-quan-ly" onClick={() => setCheDo('quanly')} className="text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-white/10 border border-white/25 hover:bg-white/20">Quản lý thí điểm</button>
            ) : (
              <>
                <span className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${coQuyenGhi ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-50' : 'bg-amber-400/20 border-amber-200/30 text-amber-50'}`}>
                  {coQuyenGhi ? 'Đã đăng nhập · ghi được' : 'Khách · chỉ xem'}
                </span>
                <button id="st-ve-hoi" onClick={() => setCheDo('hoi')} className="text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-white text-violet-800 hover:bg-violet-50">← Về màn hỏi đáp</button>
              </>
            )}
          </div>
        </div>
        {cheDo === 'quanly' && <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => { const Ic = t.icon; const on = tab === t.k; return (
            <button key={t.k} onClick={() => setTab(t.k)} className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-colors ${on ? 'bg-white text-violet-800 shadow' : 'bg-white/10 text-white/85 hover:bg-white/20'}`}>
              <Ic className="w-4 h-4" />{t.ten}
            </button>
          ); })}
        </div>}
      </header>

      {thongBao && (
        <div className={`max-w-7xl mx-auto px-4 sm:px-6 pt-4`}>
          <div className={`rounded-xl border px-4 py-2.5 text-[13px] flex items-start gap-2 ${thongBao.kieu === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : thongBao.kieu === 'canh' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
            {thongBao.kieu === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{thongBao.chu}</span>
          </div>
        </div>
      )}

      {cheDo === 'hoi' && <HoiNhanh doc={doc} onChon={setSoTayId} />}

      {cheDo === 'quanly' && <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {tab === 'tongquan' && <TongQuan doc={doc} onMo={(id) => { setSoTayId(id); setTab('notebook'); }} onTab={setTab} />}
        {tab === 'notebook' && <SoTayNotebook doc={doc} onLuu={luu} coQuyenGhi={coQuyenGhi} onTab={setTab} onChon={setSoTayId} bao={bao} />}
        {tab === 'tracuu' && <TraCuu doc={doc} soTay={soTay} hienTai={hienTai} onChon={setSoTayId} onLuu={luu} coQuyenGhi={coQuyenGhi} bao={bao} />}
        {tab === 'nguon' && <KhoNguon doc={doc} soTay={soTay} hienTai={hienTai} onChon={setSoTayId} onLuu={luu} coQuyenGhi={coQuyenGhi} bao={bao} />}
        {tab === 'cauhoi' && <NganHangCauHoi doc={doc} soTay={soTay} onLuu={luu} coQuyenGhi={coQuyenGhi} />}
        {tab === 'quytac' && <QuyTacAI doc={doc} onLuu={luu} coQuyenGhi={coQuyenGhi} phien={phien} />}
        {tab === 'huongdan' && <HuongDanCanBo doc={doc} onLuu={luu} coQuyenGhi={coQuyenGhi} />}
        {tab === 'baocao' && <BaoCao doc={doc} bao={bao} />}
      </main>}

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 text-[11px] text-slate-400 leading-relaxed">
        Bản demo thử nghiệm phục vụ nội bộ — không chịu trách nhiệm về tính pháp lý của dữ liệu.
        Câu trả lời của trí tuệ nhân tạo chỉ để <b>tham khảo</b>: luôn mở văn bản gốc theo trích dẫn để kiểm chứng trước khi sử dụng.
      </footer>
    </div>
  );
}

// ============================================================================
//  PHIÊN BẢN 2 — MÀN HỎI ĐÁP GỌN: chọn sổ tay → gõ (hoặc bấm) câu hỏi → TRẢ LỜI NGAY.
//  Gemini Notebook API chưa có hỏi đáp, nên câu trả lời được soạn TẠI ĐÂY bằng bộ
//  truy hồi có trích dẫn (soTayAI.js) trên NGUYÊN VĂN cùng các văn bản đã nạp lên
//  notebook — tệp tĩnh public/sotay/vb/<mã>.json do tools/sotay-nlm/van-ban.mjs dựng.
//  Trình duyệt chọn ≤ 6 đoạn liên quan, máy chủ (/api/sotay) chỉ nhận mấy đoạn đó.
//  Không có đoạn nào hợp → nói thẳng "không tìm thấy", KHÔNG gọi AI, không tốn lượt.
//  Lối phụ "Hỏi sâu hơn trên Gemini Notebook": thẻ <a> thật + chép sẵn câu hỏi.
// ============================================================================
const MAU_THE = ['from-violet-600 to-indigo-600', 'from-sky-600 to-cyan-600', 'from-emerald-600 to-teal-600', 'from-amber-500 to-orange-600', 'from-rose-600 to-pink-600', 'from-fuchsia-600 to-purple-700'];

// Sổ tay TỔNG HỢP (ảo): gộp nguyên văn cả 6 sổ tay, bỏ trùng văn bản có ở nhiều sổ tay.
// Không có notebook riêng — lối "Hỏi sâu hơn" trỏ notebook của sổ tay chứa nguồn [1].
const MA_TAT_CA = 'TAT-CA';
const TAT_CA = { id: '__tat_ca', ma: MA_TAT_CA, ten: 'Tất cả sổ tay (tổng hợp)' };

const docKho = (ma) => fetch(`/sotay/vb/${encodeURIComponent(ma)}.json`)
  .then((r) => { if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw new Error(String(r.status)); return r.json(); })
  .then((j) => (Array.isArray(j?.vanBan) ? j.vanBan : []).filter((v) => v && typeof v.text === 'string'));

function HoiNhanh({ doc, onChon }) {
  const ds = useMemo(() => doc.soTay || [], [doc.soTay]);
  const [chon, setChon] = useState(TAT_CA.id);
  const [cau, setCau] = useState('');
  const [kho, setKho] = useState({});              // ma → { trangThai: 'dang'|'ok'|'loi', vanBan, chiMuc }
  const [dangHoi, setDangHoi] = useState(false);
  const [ketQua, setKetQua] = useState(null);       // { cau, traLoi, doan }
  const [loi, setLoi] = useState(null);             // { chu, hetLuot }
  const [hanMuc, setHanMuc] = useState(null);
  const [daChepNLM, setDaChepNLM] = useState(null); // null | true | false (bấm "Hỏi sâu hơn")
  const oCau = useRef(null);
  const laTatCa = chon === TAT_CA.id;
  const st = laTatCa ? TAT_CA : (ds.find((s) => s.id === chon) || null);
  const k = st ? kho[st.ma] : null;
  // Notebook để "hỏi sâu hơn": sổ tay đang chọn; ở chế độ tổng hợp là sổ tay chứa nguồn đầu tiên.
  const stNLM = laTatCa
    ? ds.find((s) => s.ma === (k?.vanBan || []).find((v) => v.id === ketQua?.doan?.[0]?.nguonId)?.soTayMa?.[0]) || null
    : st;
  const urlNLM = stNLM && daGanNLM(stNLM) ? urlAnToan(chuanHoaNLM(stNLM.notebookLM).url) : '';
  const goiY = useMemo(() => {
    const cs = (doc.cauHoi || []).filter((c) => c.cauHoi);
    if (!laTatCa) return cs.filter((c) => c.soTayId === chon).slice(0, 6);
    return ds.map((s) => cs.find((c) => c.soTayId === s.id)).filter(Boolean);   // mỗi sổ tay một câu
  }, [doc, chon, laTatCa, ds]);

  useEffect(() => { xemHanMucSoTay().then((h) => setHanMuc(h?.hanMuc || null)); }, []);

  // Nạp nguyên văn của sổ tay đang chọn (tệp tĩnh do tools/sotay-nlm/van-ban.mjs dựng);
  // chế độ tổng hợp nạp cả 6 tệp rồi gộp, bỏ trùng.
  useEffect(() => {
    if (!st || kho[st.ma]) return;
    const ma = st.ma;
    setKho((x) => ({ ...x, [ma]: { trangThai: 'dang' } }));
    const viec = ma === MA_TAT_CA
      ? Promise.all(ds.map((s) => docKho(s.ma).then((v) => [s.ma, v], () => [s.ma, []])))
        .then((cap) => { const vb = gopVanBan(cap); if (!vb.length) throw new Error('rỗng'); return vb; })
      : docKho(ma);
    viec.then((vanBan) => setKho((x) => ({ ...x, [ma]: { trangThai: 'ok', vanBan, chiMuc: dungChiMuc(vanBan) } })))
      .catch(() => setKho((x) => ({ ...x, [ma]: { trangThai: 'loi', vanBan: [], chiMuc: { doan: [] } } })));
  }, [st, kho, ds]);

  const chonSoTay = (s) => {
    setChon(s.id); if (s.id !== TAT_CA.id) onChon(s.id);
    setKetQua(null); setLoi(null); setDaChepNLM(null);
    setTimeout(() => oCau.current?.focus(), 50);
  };

  const hoi = async (cauMoi) => {
    const q = String(cauMoi ?? cau).trim();
    if (!q || dangHoi || !st) return;
    setCau(q); setKetQua(null); setLoi(null); setDaChepNLM(null);
    const doan = k?.chiMuc?.doan?.length ? truyHoi(k.chiMuc, q, { soDoan: 6 }) : [];
    if (!doan.length) {
      setKetQua({ cau: q, traLoi: '', doan: [] });
      return;
    }
    setDangHoi(true);
    const r = await hoiSoTay({ cauHoi: q, nguCanh: dungNguCanh(doan), tenSoTay: st.ten });
    setDangHoi(false);
    if (r.hanMuc) setHanMuc((h) => ({ ...(h || {}), ...r.hanMuc }));
    if (r.error) { setLoi({ chu: r.error, hetLuot: !!r.hetLuot }); return; }
    setKetQua({ cau: q, traLoi: r.text || '', doan });
  };

  const trichDan = ketQua?.traLoi ? docTrichDan(ketQua.traLoi, ketQua.doan) : [];
  const vbCua = (d) => (k?.vanBan || []).find((v) => v.id === d.nguonId);
  const conLai = hanMuc?.conLai;

  // Lối phụ: hỏi trên Gemini Notebook (thẻ <a> thật + chép sẵn câu hỏi).
  const NutNLM = ({ to }) => (urlNLM ? (
    <a href={urlAnToan(urlNLM)} target="_blank" rel="noopener noreferrer" id={to ? 'st-nut-nlm-to' : 'st-nut-nlm'}
      onClick={() => { const q = cau.trim(); if (q) saoChepChu(q).then(setDaChepNLM); else setDaChepNLM(true); }}
      className={to ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-violet-200 text-violet-800 text-sm font-semibold hover:bg-violet-50'
        : 'inline-flex items-center gap-1.5 text-[12px] font-semibold text-violet-700 hover:underline'}>
      <ExternalLink className="w-4 h-4" /> Hỏi sâu hơn trên Gemini Notebook
    </a>
  ) : null);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* BƯỚC 1 — CHỌN SỔ TAY */}
      <section>
        <h2 className="text-[15px] font-bold text-slate-800 mb-3 flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-violet-700 text-white text-sm flex items-center justify-center">1</span>
          Chọn sổ tay
        </h2>
        <div id="st-ds-so-tay" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onClick={() => chonSoTay(TAT_CA)} data-ma={MA_TAT_CA}
            className={`sm:col-span-2 text-left rounded-2xl p-4 border-2 transition-all ${laTatCa ? 'border-violet-600 bg-gradient-to-r from-violet-50 to-indigo-50 shadow-md' : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow'}`}>
            <div className="flex items-start gap-3">
              <span className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-violet-700 via-indigo-600 to-sky-600 text-white flex items-center justify-center"><Sparkles className="w-5 h-5" /></span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-violet-600">TỔNG HỢP · KHUYÊN DÙNG</p>
                <p className="text-[14px] font-bold text-slate-800 leading-snug">Tất cả {ds.length} sổ tay</p>
                <p className="text-[12px] text-slate-500 mt-1">Không biết câu hỏi thuộc lĩnh vực nào? Hỏi ở đây — tìm trong toàn bộ văn bản của cả {ds.length} sổ tay.</p>
              </div>
              {laTatCa && <CheckCircle2 className="w-5 h-5 text-violet-700 shrink-0 ml-auto" />}
            </div>
          </button>
          {ds.map((s, i) => {
            const on = s.id === chon;
            return (
              <button key={s.id} onClick={() => chonSoTay(s)} data-ma={s.ma}
                className={`text-left rounded-2xl p-4 border-2 transition-all ${on ? 'border-violet-600 bg-violet-50 shadow-md' : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow'}`}>
                <div className="flex items-start gap-3">
                  <span className={`shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br ${MAU_THE[i % MAU_THE.length]} text-white flex items-center justify-center`}><BookOpen className="w-5 h-5" /></span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-400">{s.ma}</p>
                    <p className="text-[14px] font-bold text-slate-800 leading-snug">{s.ten}</p>
                    {s.moTa && <p className="text-[12px] text-slate-500 mt-1 line-clamp-2">{s.moTa}</p>}
                  </div>
                  {on && <CheckCircle2 className="w-5 h-5 text-violet-700 shrink-0 ml-auto" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* BƯỚC 2 — HỎI */}
      {st && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
          <h2 className="text-[15px] font-bold text-slate-800 mb-3 flex items-center gap-2 flex-wrap">
            <span className="w-7 h-7 rounded-full bg-violet-700 text-white text-sm flex items-center justify-center">2</span>
            Đặt câu hỏi — <span className="text-violet-700">{st.ten}</span>
          </h2>
          <div className="flex gap-2 items-end">
            <textarea id="st-cau-hoi" ref={oCau} value={cau} rows={2}
              onChange={(e) => setCau(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); hoi(); } }}
              placeholder="Ví dụ: Thời hạn giải quyết khiếu nại lần đầu là bao lâu?"
              className="flex-1 border-2 border-slate-200 rounded-xl px-3.5 py-3 text-[15px] text-slate-800 outline-none focus:border-violet-500" />
            <button id="st-nut-hoi" onClick={() => hoi()} disabled={dangHoi || !cau.trim() || k?.trangThai === 'dang'}
              className="shrink-0 inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-[15px] font-bold shadow disabled:opacity-50">
              {dangHoi ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />} Hỏi
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-400">
            <span>
              {k?.trangThai === 'dang' && 'Đang nạp văn bản của sổ tay…'}
              {k?.trangThai === 'ok' && `Trả lời dựa trên ${k.vanBan.length} văn bản gốc ${laTatCa ? `của cả ${ds.length} sổ tay` : 'của sổ tay'}`}
              {k?.trangThai === 'loi' && 'Chưa nạp được văn bản của sổ tay này'}
            </span>
            {conLai != null && <span id="st-con-luot">Còn {conLai} lượt hỏi hôm nay</span>}
          </div>
          {goiY.length > 0 && !ketQua && !dangHoi && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Hoặc bấm một câu hỏi gợi ý:</p>
              <div id="st-goi-y" className="flex flex-wrap gap-1.5">
                {goiY.map((c) => (
                  <button key={c.id} onClick={() => hoi(c.cauHoi)} className="text-left text-[12px] px-2.5 py-1.5 rounded-lg bg-violet-50 text-violet-800 hover:bg-violet-100 border border-violet-100">{c.cauHoi}</button>
                ))}
              </div>
            </div>
          )}

          {dangHoi && (
            <div className="mt-4 rounded-xl bg-violet-50 border border-violet-100 p-4 text-[13px] text-violet-800 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Đang tìm trong văn bản gốc và soạn câu trả lời…
            </div>
          )}

          {loi && (
            <div id="st-loi" className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 text-[13px] text-amber-900 space-y-2">
              <p>{loi.chu}</p>
              {urlNLM && <p>Bạn vẫn có thể hỏi không giới hạn trên Gemini Notebook bằng tài khoản Google của mình: <NutNLM /></p>}
              {!urlNLM && laTatCa && <p>Muốn hỏi tiếp trên Gemini Notebook (không giới hạn), hãy chọn một sổ tay cụ thể ở trên.</p>}
            </div>
          )}

          {ketQua && !dangHoi && (
            <div id="st-tra-loi" className="mt-4 space-y-3">
              {ketQua.traLoi ? (
                <>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <p className="text-[11px] font-bold text-violet-700 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Trả lời</p>
                    <div className="text-[14px] text-slate-800 leading-relaxed whitespace-pre-line">{ketQua.traLoi}</div>
                    {!coTrichDan(ketQua.traLoi) && <p className="mt-2 text-[12px] text-amber-700 flex items-start gap-1.5"><AlertTriangle className="w-4 h-4 shrink-0" /> Câu trả lời không gắn trích dẫn — hãy đối chiếu văn bản gốc bên dưới.</p>}
                  </div>
                  {(trichDan.length ? trichDan : ketQua.doan.slice(0, 3)).length > 0 && (
                    <div>
                      <p className="text-[12px] font-bold text-slate-600 mb-1.5">{trichDan.length ? 'Nguồn trích dẫn — bấm để xem nguyên văn' : 'Các đoạn văn bản đã dùng để trả lời'}</p>
                      <div id="st-nguon-trich" className="space-y-1.5">
                        {(trichDan.length ? trichDan : ketQua.doan.slice(0, 3)).map((d) => {
                          const v = vbCua(d); const lk = v?.lienKet || '';
                          return (
                            <details key={d.id} className="rounded-lg border border-slate-200 bg-white">
                              <summary className="cursor-pointer px-3 py-2 text-[13px] text-slate-700"><b className="text-violet-700">[{d.stt}]</b> {d.soHieu}{d.nhan ? ` — ${d.nhan}` : ''}{laTatCa && v?.soTayMa?.length ? <span className="ml-1.5 text-[11px] text-slate-400">({v.soTayMa.join(', ')})</span> : null}</summary>
                              <div className="px-3 pb-3 text-[12.5px] text-slate-600 whitespace-pre-line leading-relaxed max-h-72 overflow-y-auto">{d.text}</div>
                              {urlAnToan(lk) && <a href={urlAnToan(lk)} target="_blank" rel="noopener noreferrer" className="block px-3 pb-2 text-[12px] text-violet-700 hover:underline">Mở văn bản gốc ↗</a>}
                            </details>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div id="st-khong-thay" className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-[13px] text-slate-700">
                  {laTatCa
                    ? 'Không tìm thấy nội dung phù hợp trong văn bản của cả 6 sổ tay. Hãy hỏi cụ thể hơn, hoặc chọn một sổ tay rồi hỏi trên Gemini Notebook (có thêm các văn bản chỉ có bản ảnh quét).'
                    : 'Không tìm thấy nội dung phù hợp trong các văn bản đã nạp vào sổ tay này. Hãy hỏi cụ thể hơn, hoặc hỏi trên Gemini Notebook (có thêm các văn bản chỉ có bản ảnh quét).'}
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <NutNLM to />
                {daChepNLM === true && cau.trim() && <span className="text-[12px] text-emerald-700">Đã chép câu hỏi — sang thẻ mới nhấn Ctrl+V, Enter.</span>}
                {daChepNLM === false && <span className="text-[12px] text-amber-700">Chưa chép tự động được — hãy tự chép câu hỏi sang.</span>}
              </div>
            </div>
          )}
        </section>
      )}

      <p className="text-[12px] text-slate-500 flex items-start gap-1.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
        Câu trả lời do AI soạn CHỈ từ văn bản gốc của sổ tay, chỉ để tham khảo — mở nguồn trích dẫn để kiểm chứng trước khi sử dụng. Không nhập thông tin mật hoặc thông tin cá nhân vào câu hỏi.
      </p>
    </main>
  );
}

// ============================================================================
//  TAB 1 — TỔNG QUAN: tiến độ 4 chỉ tiêu, 3 mốc thời gian, lưới 6 sổ tay
// ============================================================================
function TongQuan({ doc, onMo, onTab }) {
  const td = useMemo(() => tienDoNhiemVu(doc, { tongCBCC: (doc.huongDan || []).length }), [doc]);
  const pct = phanTramNhiemVu(td);
  const moc = [
    { ten: 'Sổ tay và câu hỏi mẫu', ngay: doc.moc.soTay, xong: td.soTay.dat && td.cauHoi.dat },
    { ten: 'Hướng dẫn cán bộ sử dụng', ngay: doc.moc.huongDan, xong: td.huongDan.dat && td.quyTac },
    { ten: 'Báo cáo đánh giá thí điểm', ngay: doc.moc.baoCao, xong: td.thoiGian.soPhepDo > 0 },
  ];

  return (
    <>
      <section className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-wider text-violet-600">Nhiệm vụ đột phá đã đăng ký</p>
            <h2 className="text-lg font-extrabold text-slate-800 mt-1">Thí điểm hỏi đáp, tra cứu bằng trí tuệ nhân tạo về các lĩnh vực của cơ quan dân cử</h2>
            <p className="text-[13px] text-slate-600 mt-1.5 leading-relaxed">
              Xây dựng các <b>sổ tay AI</b> theo lĩnh vực để cán bộ, công chức Văn phòng, các Ban và đại biểu chat, hỏi đáp, tra cứu <b>có trích dẫn nguồn</b>.
              Chủ trì: Phó Chánh Văn phòng — Tổ trưởng Tổ công tác về khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số.
            </p>
            <p className="text-[12px] text-violet-800 bg-violet-100/70 border border-violet-200 rounded-lg px-3 py-2 mt-3">
              <b>Ghi chú của nhiệm vụ:</b> chỉ nạp văn bản <b>công khai, không mật</b>; không phát sinh kinh phí.
            </p>
          </div>
          <div className="shrink-0 text-center">
            <div className="w-28 h-28 rounded-full border-8 border-violet-200 flex items-center justify-center bg-white">
              <div><p className="text-3xl font-extrabold text-violet-700">{pct}%</p><p className="text-[10px] text-slate-500 font-semibold">hoàn thành</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <TheChiTieu ten="Sổ tay AI theo lĩnh vực" daLam={td.soTay.daLam} chiTieu={CHI_TIEU.soTay} donVi="sổ tay" pct={td.soTay.pct} dat={td.soTay.dat}
          ghiChu={`Đã gắn notebook: ${td.soTay.daGanNotebook}/${td.soTay.tong}. Sổ tay tính là xong khi đã có notebook, nguồn đã kiểm tra và nạp lên notebook, có câu hỏi mẫu đã đối chiếu.`} onClick={() => onTab('notebook')} />
        <TheChiTieu ten="Câu hỏi mẫu đã đối chiếu nguồn" daLam={td.cauHoi.daLam} chiTieu={CHI_TIEU.cauHoi} donVi="câu" pct={td.cauHoi.pct} dat={td.cauHoi.dat}
          ghiChu={`Ngân hàng hiện có ${td.cauHoi.tong} câu; chỉ tiêu là ≥ ${CHI_TIEU.cauHoi} câu ĐÃ đối chiếu nguồn.`} onClick={() => onTab('cauhoi')} />
        <TheChiTieu ten="Cán bộ, công chức được hướng dẫn" daLam={td.huongDan.daLam} chiTieu={td.huongDan.tong || 0} donVi="người" pct={td.huongDan.pct} dat={td.huongDan.dat}
          ghiChu="Chỉ tiêu: 100% cán bộ, công chức Văn phòng được hướng dẫn sử dụng." onClick={() => onTab('huongdan')} />
        <TheChiTieu ten="Thời gian tra cứu giảm" daLam={td.thoiGian.giam} chiTieu={CHI_TIEU.giamThoiGian} donVi="%" pct={td.thoiGian.pct} dat={td.thoiGian.dat} soLe
          ghiChu={td.thoiGian.soPhepDo ? `Trung bình ${td.thoiGian.giayAI}s bằng sổ tay so với ${Math.round(td.thoiGian.giayThuCong / 60)} phút tra thủ công (${td.thoiGian.soPhepDo} phép đo).` : 'Chưa có phép đo nào — mỗi lần tra cứu hãy ghi lại thời gian tra thủ công để so sánh.'}
          onClick={() => onTab('tracuu')} />
      </section>

      <section className="grid md:grid-cols-3 gap-3">
        {moc.map((m) => { const con = conLaiNgay(m.ngay); return (
          <div key={m.ten} className={`rounded-2xl border p-4 ${m.xong ? 'border-emerald-200 bg-emerald-50' : con != null && con < 0 ? 'border-rose-200 bg-rose-50' : 'border-slate-200 bg-white'}`}>
            <div className="flex items-center gap-2">
              <Clock className={`w-4 h-4 ${m.xong ? 'text-emerald-600' : con != null && con < 0 ? 'text-rose-600' : 'text-slate-400'}`} />
              <p className="text-[13px] font-bold text-slate-800">{m.ten}</p>
            </div>
            <p className="text-sm font-extrabold text-slate-700 mt-1.5">Trước {ngayVN(m.ngay)}</p>
            <p className="text-[11px] mt-0.5 text-slate-500">
              {m.xong ? 'Đã hoàn thành chỉ tiêu liên quan.' : con == null ? '' : con >= 0 ? `Còn ${con} ngày.` : `Đã quá hạn ${-con} ngày.`}
            </p>
          </div>
        ); })}
      </section>

      <section>
        <h3 className="text-sm font-extrabold text-slate-700 mb-3 flex items-center gap-2"><BookOpen className="w-4 h-4 text-violet-600" /> 06 sổ tay theo lĩnh vực</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(doc.soTay || []).map((s) => {
            const t = thongKeSoTay(doc, s.id);
            const tt = trangThaiOf(s.trangThai);
            return (
              <button key={s.id} onClick={() => onMo(s.id)} className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-violet-300 hover:shadow-md transition-all">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold tracking-wider text-violet-700 bg-violet-50 border border-violet-200 rounded px-1.5 py-0.5">{s.ma}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tt.tone}`}>{tt.ten}</span>
                </div>
                <p className="text-[14px] font-bold text-slate-800 mt-2 leading-snug">{s.ten}</p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">{s.moTa}</p>
                <div className="flex items-center gap-2 mt-3 text-[11px] flex-wrap">
                  <span className={t.coNotebook ? 'text-violet-700 font-semibold' : 'text-amber-700 font-semibold'}>
                    {t.coNotebook ? 'Đã có notebook' : 'Chưa gắn notebook'}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">{t.nguonDat}/{t.nguon} nguồn đã kiểm tra</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">{t.cauHoiDat}/{t.cauHoi} câu đã đối chiếu</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

function TheChiTieu({ ten, daLam, chiTieu, donVi, pct, dat, ghiChu, onClick, soLe }) {
  const v = soLe ? (Math.round(daLam * 10) / 10) : daLam;
  return (
    <button onClick={onClick} className={`text-left rounded-2xl border p-4 transition-all hover:shadow-md ${dat ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}>
      <p className="text-[11px] font-semibold text-slate-500 leading-snug min-h-[2.2em]">{ten}</p>
      <p className="mt-1.5"><span className={`text-2xl font-extrabold ${dat ? 'text-emerald-700' : 'text-slate-800'}`}>{v}</span>
        <span className="text-[12px] text-slate-400 font-semibold"> / {chiTieu} {donVi}</span></p>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
        <div className={`h-full transition-all ${dat ? 'bg-emerald-500' : 'bg-violet-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="text-[10px] text-slate-400 mt-2 leading-relaxed line-clamp-3">{ghiChu}</p>
    </button>
  );
}

// ============================================================================
//  TAB 2 — SỔ TAY TRÊN NOTEBOOKLM (nơi cán bộ THỰC SỰ hỏi đáp)
//  Mỗi sổ tay là một notebook do Văn phòng lập và chia sẻ; cán bộ tự đăng nhập
//  tài khoản Google của mình để mở. Phân hệ này giữ vai trò CỔNG VÀO + quản lý
//  nguồn, câu hỏi mẫu, quy tắc và tiến độ thí điểm.
// ============================================================================

// Sao chép MỘT LƯỢT đường dẫn các văn bản nguồn của sổ tay để dán vào NotebookLM
// (Thêm nguồn → Trang web). Mặc định bỏ văn bản đã nạp; có ô gồm cả văn bản đã nạp.
function NapNguon({ doc, soTayId, bao }) {
  const [caDaNap, setCaDaNap] = useState(false);
  const [thuCong, setThuCong] = useState(false);   // không ghi được bộ nhớ tạm → hiện ô để tự chép
  const { urls, phaiTai, chuaHieuLuc, chuaKiemTra } = lienKetDeNap(doc, soTayId, { caDaNap });
  const saoChep = async () => {
    if (!urls.length) return;
    if (await saoChepChu(urls.join('\n'))) {
      setThuCong(false);
      bao('ok', `Đã sao chép ${urls.length} đường dẫn — mở notebook, chọn Thêm nguồn → Trang web rồi dán vào.`);
    } else {
      setThuCong(true);
      bao('canh', 'Trình duyệt không cho sao chép tự động — bôi đen danh sách bên dưới rồi bấm Ctrl+C.');
    }
  };
  return (
    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/60 p-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[12px] font-bold text-sky-900">Đường dẫn nguồn để nạp lên notebook</p>
        <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
          <input type="checkbox" checked={caDaNap} onChange={(e) => setCaDaNap(e.target.checked)} className="w-3.5 h-3.5 accent-sky-600" /> gồm cả văn bản đã nạp
        </label>
      </div>
      <button onClick={saoChep} disabled={!urls.length} className={`${nutPhu} mt-2 disabled:opacity-50 disabled:cursor-not-allowed`}>
        <Copy className="w-3.5 h-3.5" /> Sao chép {urls.length} đường dẫn nguồn
      </button>
      {thuCong && urls.length > 0 && (
        <textarea readOnly value={urls.join('\n')} rows={Math.min(urls.length, 6)} onFocus={(e) => e.target.select()} autoFocus
          className="mt-2 w-full text-[10.5px] font-mono border border-amber-300 bg-white rounded-lg px-2 py-1.5 outline-none" />
      )}
      {phaiTai.length > 0 && (
        <div className="mt-2">
          <p className="text-[11px] font-semibold text-amber-800">{phaiTai.length} văn bản phải tải tệp về rồi tải lên notebook (NotebookLM không đọc được qua đường dẫn):</p>
          <ul className="mt-1 space-y-0.5">
            {phaiTai.map((x) => (
              <li key={x.id} className="text-[11px] text-slate-600 truncate">
                · <a href={urlAnToan(x.lienKet)} target="_blank" rel="noopener noreferrer" className="text-sky-700 hover:underline" title={x.ten}>{x.soHieu || x.ten}</a> — {x.ten}
              </li>
            ))}
          </ul>
        </div>
      )}
      {chuaHieuLuc.length > 0 && (
        <p className="mt-2 text-[11px] text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
          <b>Chưa nạp {chuaHieuLuc.length} văn bản chưa có hiệu lực:</b> {chuaHieuLuc.map((x) => `${x.soHieu || x.ten} (từ ${ngayVN(x.hieuLucTu)})`).join(' · ')} — tới ngày đó mới nạp và gỡ văn bản bị thay thế.
        </p>
      )}
      <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
        Danh mục tra cứu trên Internet ngày {NGAY_TRA_CUU.split('-').reverse().join('/')}.
        {chuaKiemTra > 0 && <> <b className="text-amber-800">{chuaKiemTra} văn bản chưa được cán bộ kiểm tra</b> — đối chiếu hiệu lực ở tab "Nguồn của sổ tay" trước khi nạp.</>}
      </p>
    </div>
  );
}

// ============================================================================
//  KẾT NỐI TỰ ĐỘNG — Gemini Notebook API + máy chủ MCP của Google (bản xem trước).
//  Phần mềm KHÔNG gọi được API này từ trình duyệt hay từ Vercel: Google chỉ nhận
//  mã truy cập OAuth của chính người chủ notebook. Vì vậy công cụ tools/sotay-nlm
//  chạy trên máy người lập sổ tay, còn ở đây chỉ XEM TRƯỚC kế hoạch và NHẬP KẾT QUẢ.
// ============================================================================
function KetNoiNLM({ doc, onLuu, coQuyenGhi, bao }) {
  const [mo, setMo] = useState(false);
  const [ketQua, setKetQua] = useState(null);     // báo cáo của lần nhập gần nhất
  const oTep = useRef(null);
  const kh = useMemo(() => keHoachNLM(doc, { homNay: homNay() }), [doc]);
  const t = tongKeHoach(kh);

  const nhap = async (e) => {
    const tep = e.target.files?.[0];
    e.target.value = '';
    if (!tep) return;
    if (tep.size > 1024 * 1024) { bao('loi', 'Tệp kết quả lớn bất thường (trên 1 MB) — không nhập.'); return; }
    const { ok, loi, kq } = docKetQuaNLM(await tep.text());
    if (!ok) { bao('loi', loi); return; }
    const r = apKetQuaNLM(doc, kq, { homNay: homNay() });
    setKetQua(r);
    if (r.gan + r.nap === 0) { bao('canh', 'Tệp kết quả không có gì mới so với dữ liệu đang có.'); return; }
    onLuu(r.doc);
  };

  return (
    <section className="rounded-2xl border border-sky-200 bg-white overflow-hidden">
      <button onClick={() => setMo((v) => !v)} className="w-full text-left px-5 py-3.5 flex items-start gap-3 hover:bg-sky-50/50">
        <span className="shrink-0 w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center"><Plug className="w-5 h-5" /></span>
        <span className="flex-1">
          <span className="block text-[14px] font-extrabold text-slate-800">Lập notebook và nạp nguồn tự động <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 align-middle">Gemini Notebook API</span></span>
          <span className="block text-[12px] text-slate-600 mt-0.5 leading-relaxed">
            Google đã mở giao diện lập trình và máy chủ MCP cho NotebookLM (nay gọi là <b>Gemini Notebook</b>).
            Theo dữ liệu đang có, công cụ sẽ lập <b>{t.soTay - t.daGan}</b> notebook còn thiếu và nạp <b>{t.url + t.tep}</b> văn bản
            ({t.url} trang web · {t.tep} tệp); <b>{t.tay}</b> văn bản vẫn phải tải tay.
          </span>
        </span>
        <span className="text-[11.5px] font-semibold text-sky-700 shrink-0 mt-1">{mo ? 'Thu gọn' : 'Xem cách làm'}</span>
      </button>

      {mo && (
        <div className="px-5 pb-5 border-t border-sky-100">
          <ol className="mt-3 space-y-2 list-decimal list-inside text-[12.5px] text-slate-700 leading-relaxed">
            <li>Người lập sổ tay làm trên <b>máy của mình</b>, bằng <b>tài khoản Google cá nhân</b> (…@gmail.com — tài khoản Workspace chưa dùng được) đã từng mở <code className="font-mono">{NLM_HOST}</code>. Đăng nhập một lần theo <code className="font-mono">tools/sotay-nlm/README.md</code>.</li>
            <li>Xem trước, không gọi Google: <code className="font-mono bg-slate-100 rounded px-1">node tools/sotay-nlm/chay.mjs --thu</code></li>
            <li>Kiểm tra kết nối: <code className="font-mono bg-slate-100 rounded px-1">node tools/sotay-nlm/chay.mjs --kiem</code></li>
            <li>Chạy thật: <code className="font-mono bg-slate-100 rounded px-1">node tools/sotay-nlm/chay.mjs</code> — chạy lại không tạo trùng. Thêm <code className="font-mono">--chi-da-kiem-tra</code> nếu chỉ nạp văn bản cán bộ đã kiểm tra.</li>
            <li>Bấm <b>Nhập kết quả kết nối</b> bên dưới, chọn tệp <code className="font-mono">ket-qua-nlm.json</code> công cụ vừa ghi: phần mềm gắn địa chỉ notebook và đánh dấu "đã nạp" cho đúng những nguồn Google báo đã xử lý xong.</li>
          </ol>

          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {kh.map((s) => (
              <div key={s.soTayId} className="rounded-lg border border-slate-200 px-3 py-2 text-[11.5px] text-slate-600">
                <b className="text-slate-800">{s.ma}</b> · {s.notebook ? 'đã gắn notebook' : 'sẽ lập notebook mới'} · nạp tự động <b>{s.nguon.length}</b> · tải tay <b>{s.tay.length}</b>
                {s.boQua.length > 0 && <> · bỏ qua {s.boQua.length}</>}
              </div>
            ))}
          </div>

          <p className="mt-3 text-[12px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
            <b>Giao diện lập trình chưa làm được</b> (bản xem trước): chia sẻ notebook, xóa notebook hay xóa nguồn, hỏi đáp thay người dùng.
            Vì vậy việc <b>chia sẻ theo quyền chỉ xem</b> vẫn làm tay trong từng notebook, và cán bộ vẫn hỏi đáp trực tiếp trên NotebookLM.
            Công cụ chỉ đưa lên Google <b>đường dẫn công khai</b> trong danh mục nguồn; không gửi nguyên văn dán trong phân hệ, không tự đánh dấu hiệu lực hay "đã kiểm tra".
            {t.chuaKiemTra > 0 && <> Hiện còn <b>{t.chuaKiemTra}</b> văn bản trong kế hoạch chưa được cán bộ kiểm tra.</>}
          </p>

          {coQuyenGhi ? (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <input ref={oTep} id="st-nhap-ket-qua-nlm" type="file" accept=".json,application/json" onChange={nhap} className="hidden" />
              <button onClick={() => oTep.current?.click()} className={nutChinh}><Upload className="w-4 h-4" /> Nhập kết quả kết nối</button>
              <span className="text-[11px] text-slate-500">Tệp <code className="font-mono">tools/sotay-nlm/ket-qua-nlm.json</code></span>
            </div>
          ) : (
            <p className="mt-3 text-[11.5px] text-slate-500">Đăng nhập để nhập kết quả kết nối.</p>
          )}

          {ketQua && (
            <div id="st-bao-cao-nlm" className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[12px] text-slate-700 leading-relaxed">
              Đã gắn notebook cho <b>{ketQua.gan}</b> sổ tay · đánh dấu đã nạp <b>{ketQua.nap}</b> nguồn
              {ketQua.khongKhop > 0 && <> · {ketQua.khongKhop} mục trong tệp không khớp dữ liệu đang có</>}.
              {ketQua.xungDot.length > 0 && <p className="text-rose-700 mt-1">Không ghi đè: {ketQua.xungDot.join(', ')} đã gắn một notebook KHÁC với notebook trong tệp kết quả — kiểm tra lại rồi sửa liên kết bằng tay nếu cần.</p>}
              {ketQua.loi.length > 0 && (
                <ul className="mt-1 text-rose-700">
                  {ketQua.loi.slice(0, 12).map((x, i) => <li key={i}>· {x.ma} — {x.soHieu}: {x.loi}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function SoTayNotebook({ doc, onLuu, coQuyenGhi, onTab, onChon, bao }) {
  const [sua, setSua] = useState('');     // id sổ tay đang sửa liên kết
  const [nhap, setNhap] = useState('');
  const kiemTra = chuanHoaNLM(nhap);

  const luuLienKet = (id) => {
    if (nhap.trim() && !kiemTra.ok) { bao('loi', kiemTra.loi); return; }
    onLuu({ ...doc, soTay: doc.soTay.map((s) => (s.id === id ? { ...s, notebookLM: kiemTra.url } : s)) });
    setSua(''); setNhap('');
    bao('ok', kiemTra.url ? 'Đã gắn liên kết notebook.' : 'Đã gỡ liên kết notebook.');
  };

  const daGan = (doc.soTay || []).filter(daGanNLM).length;

  return (
    <>
      <section className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5">
        <div className="flex items-start gap-3">
          <span className="shrink-0 w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center"><NotebookPen className="w-5 h-5" /></span>
          <div className="flex-1">
            <p className="text-[15px] font-extrabold text-slate-800">Hỏi đáp thực hiện trên NotebookLM</p>
            <p className="text-[12.5px] text-slate-600 mt-1 leading-relaxed">
              Mỗi sổ tay là một <b>notebook</b> do Văn phòng lập và chia sẻ. Cán bộ <b>tự đăng nhập tài khoản Google của mình</b> rồi mở sổ tay để hỏi —
              nhờ vậy hạn mức hỏi đáp tính trên từng người và cơ quan <b>không phát sinh kinh phí</b>.
              Phân hệ này giữ vai trò cổng vào, quản lý danh mục nguồn đã kiểm tra, ngân hàng câu hỏi mẫu, Quy tắc sử dụng AI và tiến độ thí điểm.
            </p>
            <p className="text-[12px] text-violet-900 bg-violet-100/70 border border-violet-200 rounded-lg px-3 py-2 mt-3">
              NotebookLM nay được Google gọi là <b>Gemini Notebook</b> — vẫn là một sản phẩm, cùng địa chỉ.
              Đã gắn notebook cho <b>{daGan}/{(doc.soTay || []).length}</b> sổ tay. Địa chỉ đúng có dạng <code className="font-mono">{NLM_MAU}</code>.
              Tên miền cũ <code className="font-mono">notebooklm.google.com</code> vẫn vào được (Google tự chuyển sang <code className="font-mono">{NLM_HOST}</code>).
            </p>
          </div>
        </div>
      </section>

      <KetNoiNLM doc={doc} onLuu={onLuu} coQuyenGhi={coQuyenGhi} bao={bao} />

      <section className="grid sm:grid-cols-2 gap-3">
        {(doc.soTay || []).map((s) => {
          const t = thongKeSoTay(doc, s.id);
          const tt = trangThaiOf(s.trangThai);
          const dangSua = sua === s.id;
          return (
            <div key={s.id} className={`rounded-2xl border bg-white p-4 ${t.coNotebook ? 'border-violet-200' : 'border-slate-200'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold tracking-wider text-violet-700 bg-violet-50 border border-violet-200 rounded px-1.5 py-0.5">{s.ma}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tt.tone}`}>{tt.ten}</span>
              </div>
              <p className="text-[14px] font-bold text-slate-800 mt-2 leading-snug">{s.ten}</p>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-2">{s.moTa}</p>

              <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px]">
                <span className={`px-2 py-0.5 rounded-full border ${t.nguonDat > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                  {t.nguonDat}/{t.nguon} nguồn đã kiểm tra
                </span>
                <span className={`px-2 py-0.5 rounded-full border ${t.napNLM > 0 && t.conPhaiNap === 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : t.napNLM > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                  {t.napNLM} nguồn đã nạp lên notebook{t.conPhaiNap ? ` · còn ${t.conPhaiNap}` : ''}
                </span>
                <span className="px-2 py-0.5 rounded-full border bg-slate-100 text-slate-500 border-slate-200">{t.cauHoiDat}/{t.cauHoi} câu hỏi mẫu</span>
              </div>

              {t.coNotebook ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a href={t.lienKetNLM} target="_blank" rel="noopener noreferrer" className={nutChinh}>
                    <ExternalLink className="w-4 h-4" /> Mở trên NotebookLM
                  </a>
                  <button onClick={async () => { if (await saoChepChu(t.lienKetNLM)) bao('ok', 'Đã sao chép địa chỉ sổ tay.'); else bao('canh', `Trình duyệt không cho sao chép tự động — địa chỉ: ${t.lienKetNLM}`); }} className={nutPhu}>
                    <Copy className="w-3.5 h-3.5" /> Sao chép địa chỉ
                  </button>
                  {coQuyenGhi && <button onClick={() => { setSua(s.id); setNhap(s.notebookLM || ''); }} className={nutPhu}>Sửa liên kết</button>}
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Chưa gắn notebook. {coQuyenGhi ? 'Lập notebook trên NotebookLM rồi dán địa chỉ vào đây.' : 'Liên hệ Tổ công tác để được chia sẻ sổ tay.'}
                  </p>
                  {coQuyenGhi && <button onClick={() => { setSua(s.id); setNhap(''); }} className={`${nutPhu} mt-2`}><Link2 className="w-3.5 h-3.5" /> Gắn liên kết</button>}
                </div>
              )}

              {dangSua && coQuyenGhi && (
                <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/50 p-3">
                  <span className={lab}>Địa chỉ notebook (dán cả địa chỉ hoặc chỉ mã sổ tay đều được)</span>
                  <input value={nhap} onChange={(e) => setNhap(e.target.value)} placeholder={NLM_MAU} className={`${inp} font-mono text-[12px]`} />
                  {!!nhap.trim() && (
                    <p className={`text-[11px] mt-1.5 ${kiemTra.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {kiemTra.ok ? `Hợp lệ → ${kiemTra.url}` : kiemTra.loi}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <button onClick={() => luuLienKet(s.id)} className={nutChinh}><Save className="w-4 h-4" /> Lưu</button>
                    <button onClick={() => { setSua(''); setNhap(''); }} className={nutPhu}>Hủy</button>
                  </div>
                </div>
              )}

              <NapNguon doc={doc} soTayId={s.id} bao={bao} />

              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
                <button onClick={() => { onChon(s.id); onTab('nguon'); }} className="text-[11.5px] font-semibold text-violet-700 hover:text-violet-900">Chuẩn bị nguồn →</button>
                <button onClick={() => onTab('cauhoi')} className="text-[11.5px] font-semibold text-slate-500 hover:text-slate-800">Câu hỏi mẫu →</button>
              </div>
            </div>
          );
        })}
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="bg-gradient-to-r from-violet-800 to-violet-700 text-white px-5 py-3 flex items-center gap-2">
            <LogIn className="w-4 h-4 text-amber-300" /><h2 className="font-bold text-sm">Cán bộ dùng sổ tay như thế nào</h2>
          </div>
          <ol className="divide-y divide-slate-100">
            {BUOC_DUNG_NLM.map((b, i) => (
              <li key={i} className="px-5 py-3.5 flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-[11px] font-extrabold">{i + 1}</span>
                <div><p className="text-[13px] font-bold text-slate-800">{b.ten}</p>
                  <p className="text-[12px] text-slate-600 leading-relaxed mt-0.5">{b.chiTiet}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-5 py-3 flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-300" /><h2 className="font-bold text-sm">Việc của Tổ công tác khi lập sổ tay</h2>
          </div>
          <ol className="px-5 py-3 space-y-2 list-decimal list-inside">
            {BUOC_LAP_NLM.map((b, i) => <li key={i} className="text-[12.5px] text-slate-600 leading-relaxed">{b}</li>)}
          </ol>
          <p className="mx-5 mb-4 text-[12px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>Nguồn tải lên NotebookLM được gửi và lưu trên máy chủ của Google. <b>Chỉ nạp văn bản công khai, không mật</b>; tuyệt đối không nạp dự thảo chưa công bố, hồ sơ khiếu nại, tố cáo hay thông tin cá nhân.</span>
          </p>
        </div>
      </section>
    </>
  );
}

// ============================================================================
//  TAB TRA NHANH TẠI CHỖ — LỐI DỰ PHÒNG khi chưa mở được NotebookLM
//  (chưa đăng nhập được tài khoản Google, notebook chưa chia sẻ kịp, hoặc muốn
//   thử nhanh một câu). Hỏi → truy hồi đoạn trong kho của phân hệ → AI trả lời
//   có trích dẫn. Nơi hỏi đáp CHÍNH THỨC vẫn là NotebookLM.
// ============================================================================
function TraCuu({ doc, soTay, hienTai, onChon, onLuu, coQuyenGhi, bao }) {
  const [cauHoi, setCauHoi] = useState('');
  const [dangHoi, setDangHoi] = useState(false);
  const [ketQua, setKetQua] = useState(null);     // { traLoi, doan, giay, cauHoi }
  const [hanMuc, setHanMuc] = useState(null);
  const [phutThuCong, setPhutThuCong] = useState('');
  const oNhap = useRef(null);

  useEffect(() => { xemHanMucSoTay().then((h) => setHanMuc(h)); }, []);
  useEffect(() => { setKetQua(null); }, [hienTai?.id]);

  // Chỉ mục được dựng lại khi đổi sổ tay hoặc khi kho nguồn thay đổi.
  const nguon = useMemo(
    () => (doc.nguon || []).filter((n) => n.soTayId === hienTai?.id && n.kiemTra !== 'loai' && n.text),
    [doc.nguon, hienTai?.id],
  );
  const chiMuc = useMemo(() => dungChiMuc(nguon), [nguon]);
  const thongKe = hienTai ? thongKeSoTay(doc, hienTai.id) : null;
  const goiY = useMemo(
    () => (doc.cauHoi || []).filter((c) => c.soTayId === hienTai?.id).slice(0, 5),
    [doc.cauHoi, hienTai?.id],
  );

  const hoi = async (cau) => {
    const q = String(cau ?? cauHoi).trim();
    if (!q || dangHoi) return;
    if (!chiMuc.doan.length) { bao('canh', 'Sổ tay này chưa có nguyên văn văn bản nào. Hãy vào tab "Nguồn của sổ tay" để nạp trước.'); return; }
    setDangHoi(true); setKetQua(null);
    const batDau = Date.now();
    const doanChon = truyHoi(chiMuc, q, { soDoan: 6 });
    const r = await hoiSoTay({
      cauHoi: q, nguCanh: dungNguCanh(doanChon), tenSoTay: hienTai?.ten || '',
      lichSu: (doc.nhatKy || []).filter((x) => x.soTayId === hienTai?.id).slice(0, 2).map((x) => x.cauHoi),
    });
    const giay = Math.round((Date.now() - batDau) / 100) / 10;
    setDangHoi(false);
    if (r.hanMuc) setHanMuc((h) => ({ ...(h || {}), hanMuc: r.hanMuc }));
    if (r.error) { bao('loi', r.error); return; }
    setKetQua({ traLoi: r.text || '', doan: doanChon, giay, cauHoi: q });
    setCauHoi('');
  };

  // Ghi vào nhật ký + (nếu có nhập) ghi một phép đo thời gian.
  const ghiNhanKetQua = () => {
    if (!ketQua) return;
    const td = docTrichDan(ketQua.traLoi, ketQua.doan);
    const d = { ...doc };
    d.nhatKy = [{
      id: newId('nk'), soTayId: hienTai.id, cauHoi: ketQua.cauHoi,
      traLoi: ketQua.traLoi, nguon: td.map(motTrichDan), giay: ketQua.giay,
      luc: new Date().toISOString(), nguoi: '',
    }, ...(doc.nhatKy || [])].slice(0, 100);
    const phut = Number(phutThuCong);
    if (phut > 0) {
      d.doThoiGian = [{
        id: newId('dt'), soTayId: hienTai.id, cauHoi: ketQua.cauHoi,
        giayAI: ketQua.giay, phutThuCong: phut, nguoi: '', luc: new Date().toISOString(),
      }, ...(doc.doThoiGian || [])];
    }
    onLuu(d);
    setPhutThuCong('');
  };

  const themVaoNganHang = () => {
    if (!ketQua) return;
    const td = docTrichDan(ketQua.traLoi, ketQua.doan);
    const d = {
      ...doc,
      cauHoi: [...(doc.cauHoi || []), newCauHoi(hienTai.id, {
        cauHoi: ketQua.cauHoi, dapAn: ketQua.traLoi.slice(0, 1200), trichDan: td.map(motTrichDan), trangThai: 'moi',
      })],
    };
    onLuu(d);
    bao('ok', 'Đã thêm vào ngân hàng câu hỏi mẫu ở trạng thái "Chưa đối chiếu nguồn" — cần người phụ trách đối chiếu rồi xác nhận.');
  };

  const trichDan = ketQua ? docTrichDan(ketQua.traLoi, ketQua.doan) : [];
  const conLai = hanMuc?.hanMuc?.conLai;

  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
        <p className="text-[12.5px] text-slate-600 leading-relaxed">
          Đây là <b>lối tra nhanh tại chỗ</b>, dùng khi chưa mở được NotebookLM. Nơi hỏi đáp chính thức của nhiệm vụ là
          <b> notebook trên NotebookLM</b> — mỗi người đăng nhập tài khoản Google của mình, mở sổ tay được chia sẻ ở tab
          <b> “Sổ tay trên NotebookLM”</b>. Lối tra nhanh này chỉ đọc được những văn bản đã dán nguyên văn vào phân hệ và có giới hạn lượt gọi theo ngày.
        </p>
      </div>

      <ChonSoTay soTay={soTay} hienTai={hienTai} onChon={onChon} thongKe={thongKe} />

      {!chiMuc.doan.length && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-[13px] text-amber-800">
            <p className="font-bold">Sổ tay này chưa tra cứu được.</p>
            <p className="mt-1 leading-relaxed">Hỏi đáp chỉ chạy khi đã có <b>nguyên văn</b> văn bản trong sổ tay — máy chỉ được trả lời theo nguồn, không được trả lời bằng trí nhớ.
              Mở tab <b>“Nguồn của sổ tay”</b> để thêm văn bản (tải tệp .pdf/.docx/.txt hoặc dán nội dung).</p>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="bg-gradient-to-r from-violet-800 to-violet-700 text-white px-5 py-3 flex items-center justify-between flex-wrap gap-2">
          <h2 className="flex items-center gap-2 font-bold text-sm"><Sparkles className="w-4 h-4 text-amber-300" /> Hỏi đáp trong sổ tay</h2>
          <span className="text-[11px] text-violet-100">
            {chiMuc.doan.length ? `${chiMuc.soNguon} văn bản · ${chiMuc.doan.length} đoạn đã lập chỉ mục` : 'Chưa có đoạn nào'}
            {conLai != null && ` · còn ${conLai} lượt AI hôm nay`}
          </span>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex gap-2">
            <textarea ref={oNhap} value={cauHoi} onChange={(e) => setCauHoi(e.target.value)} rows={2}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) hoi(); }}
              placeholder="Nhập câu hỏi nghiệp vụ… (Ctrl + Enter để gửi)" className={inp} />
            <button onClick={() => hoi()} disabled={dangHoi || !cauHoi.trim() || !chiMuc.doan.length} className={`${nutChinh} shrink-0 self-stretch px-5`}>
              {dangHoi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{dangHoi ? 'Đang tra…' : 'Hỏi'}
            </button>
          </div>
          {!!goiY.length && (
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[11px] text-slate-400 self-center">Câu hỏi mẫu:</span>
              {goiY.map((c) => (
                <button key={c.id} onClick={() => { setCauHoi(c.cauHoi); oNhap.current?.focus(); }}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-violet-50 hover:border-violet-200 text-slate-600 text-left">
                  {c.cauHoi.length > 58 ? `${c.cauHoi.slice(0, 58)}…` : c.cauHoi}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {dangHoi && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-violet-600" />
          Đang tìm trong {chiMuc.doan.length} đoạn văn bản của sổ tay rồi hỏi AI…
        </div>
      )}

      {ketQua && (
        <section className="grid lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <p className="text-[13px] font-bold text-slate-800">Trả lời</p>
              <span className="text-[11px] text-slate-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{ketQua.giay}s</span>
            </div>
            <div className="p-5">
              <p className="text-[12px] text-slate-500 italic mb-3 pb-3 border-b border-slate-100">Câu hỏi: {ketQua.cauHoi}</p>
              {!coTrichDan(ketQua.traLoi) && (
                <div className="mb-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Câu trả lời này <b>không gắn số trích dẫn</b> — hãy đối chiếu kỹ với các đoạn nguồn bên cạnh trước khi dùng.</span>
                </div>
              )}
              <div className="text-[13.5px] text-slate-700 leading-relaxed whitespace-pre-wrap">{ketQua.traLoi}</div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 space-y-2.5">
              <div className="flex items-end gap-2 flex-wrap">
                <label className="flex-1 min-w-[200px]">
                  <span className={lab}>Nếu tra thủ công thì mất khoảng bao nhiêu phút?</span>
                  <input type="number" min="0" step="1" value={phutThuCong} onChange={(e) => setPhutThuCong(e.target.value)} placeholder="Ví dụ: 15" className={inp} />
                </label>
                <button onClick={ghiNhanKetQua} className={nutPhu} disabled={!coQuyenGhi} title={coQuyenGhi ? '' : 'Cần đăng nhập để ghi lên máy chủ'}>
                  <Save className="w-3.5 h-3.5" /> Ghi nhật ký{Number(phutThuCong) > 0 ? ' + phép đo' : ''}
                </button>
                <button onClick={themVaoNganHang} className={nutPhu} disabled={!coQuyenGhi}>
                  <Plus className="w-3.5 h-3.5" /> Đưa vào ngân hàng câu hỏi
                </button>
              </div>
              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                Số phút tra thủ công do người dùng ước lượng — đây chính là số liệu để tính chỉ tiêu “thời gian tra cứu giảm ≥ {CHI_TIEU.giamThoiGian}%”.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100">
              <p className="text-[13px] font-bold text-slate-800">Nguồn trích dẫn</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {trichDan.length ? `AI đã dẫn ${trichDan.length} đoạn` : 'AI chưa dẫn đoạn nào'} trong {ketQua.doan.length} đoạn được đưa vào tra cứu
              </p>
            </div>
            <div className="divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
              {ketQua.doan.map((d) => {
                const daDan = trichDan.some((x) => x.stt === d.stt);
                return (
                  <details key={d.id} className={`px-4 py-3 ${daDan ? 'bg-violet-50/50' : ''}`}>
                    <summary className="cursor-pointer list-none">
                      <div className="flex items-start gap-2">
                        <span className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-extrabold ${daDan ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-500'}`}>{d.stt}</span>
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-slate-700 leading-snug">{d.nhan}</p>
                          <p className="text-[11px] text-slate-500 truncate">{d.soHieu ? `${d.soHieu} — ` : ''}{d.tenNguon}</p>
                          {d.chuong && <p className="text-[10px] text-slate-400 truncate">{d.chuong}</p>}
                        </div>
                      </div>
                    </summary>
                    <p className="mt-2 ml-8 text-[11.5px] text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 rounded-lg p-2.5 max-h-56 overflow-y-auto">{d.text}</p>
                  </details>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <NhatKyTraCuu doc={doc} soTayId={hienTai?.id} />
    </>
  );
}

function ChonSoTay({ soTay, hienTai, onChon, thongKe }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-end gap-3 flex-wrap">
        <label className="flex-1 min-w-[260px]">
          <span className={lab}>Sổ tay đang tra cứu</span>
          <select value={hienTai?.id || ''} onChange={(e) => onChon(e.target.value)} className={inp}>
            {soTay.map((s) => <option key={s.id} value={s.id}>{s.ma} — {s.ten}</option>)}
          </select>
        </label>
        {thongKe && (
          <div className="flex gap-2 flex-wrap text-[11px]">
            <span className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">Nguồn: <b>{thongKe.coNguyenVan}/{thongKe.nguon}</b> đã nạp</span>
            <span className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">Đã kiểm tra: <b>{thongKe.nguonDat}</b></span>
            <span className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">Câu hỏi mẫu: <b>{thongKe.cauHoiDat}/{thongKe.cauHoi}</b></span>
          </div>
        )}
      </div>
      {hienTai?.moTa && <p className="text-[12px] text-slate-500 mt-2.5 leading-relaxed">{hienTai.moTa}</p>}
      {daGanNLM(hienTai) && (
        <a href={chuanHoaNLM(hienTai.notebookLM).url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-2 text-[12px] font-semibold text-violet-700 hover:text-violet-900">
          <ExternalLink className="w-3.5 h-3.5" /> Mở sổ tay này trên NotebookLM
        </a>
      )}
    </section>
  );
}

function NhatKyTraCuu({ doc, soTayId }) {
  const ds = (doc.nhatKy || []).filter((x) => !soTayId || x.soTayId === soTayId).slice(0, 8);
  if (!ds.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100"><p className="text-[13px] font-bold text-slate-800">Lượt tra cứu gần đây</p></div>
      <div className="divide-y divide-slate-100">
        {ds.map((x) => (
          <details key={x.id} className="px-5 py-2.5">
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3">
              <span className="text-[12.5px] text-slate-700 truncate">{x.cauHoi}</span>
              <span className="shrink-0 text-[11px] text-slate-400">{x.giay}s · {x.nguon?.length || 0} nguồn</span>
            </summary>
            <p className="mt-2 text-[12px] text-slate-600 whitespace-pre-wrap leading-relaxed">{x.traLoi}</p>
            {!!x.nguon?.length && <p className="mt-1.5 text-[11px] text-violet-700">Nguồn: {x.nguon.join(' · ')}</p>}
          </details>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
//  TAB 3 — NGUỒN CỦA SỔ TAY: thêm, nạp nguyên văn, kiểm tra hiệu lực
// ============================================================================
function KhoNguon({ doc, soTay, hienTai, onChon, onLuu, coQuyenGhi, bao }) {
  const [tim, setTim] = useState('');
  const [dangDoc, setDangDoc] = useState('');
  const [danId, setDanId] = useState('');
  const [chu, setChu] = useState('');
  const tep = useRef(null);
  const nguonId = useRef('');

  const ds = useMemo(() => loc((doc.nguon || []).filter((n) => n.soTayId === hienTai?.id), tim, ['ten', 'soHieu', 'coQuan']), [doc.nguon, hienTai?.id, tim]);
  const kt = kichThuoc(doc);

  const capNhat = (id, patch) => onLuu({ ...doc, nguon: (doc.nguon || []).map((n) => (n.id === id ? { ...n, ...patch } : n)) });
  const them = () => onLuu({ ...doc, nguon: [...(doc.nguon || []), newNguon(hienTai.id, { ten: 'Văn bản mới' })] });
  const xoa = (id) => { if (window.confirm('Xóa văn bản này khỏi sổ tay? Nguyên văn đã nạp cũng mất.')) onLuu({ ...doc, nguon: (doc.nguon || []).filter((n) => n.id !== id) }); };

  const chonTep = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const id = nguonId.current;
    setDangDoc(id);
    const r = await docTaiLieu(f);
    setDangDoc('');
    if (r.error) { bao('loi', r.error); return; }
    if (!String(r.text || '').trim()) { bao('loi', `Không trích được chữ từ "${f.name}" — tệp có thể là bản quét ảnh.`); return; }
    const cu = (doc.nguon || []).find((n) => n.id === id);
    if (!cu) return;
    const moi = ganNguyenVan(cu, r.text);
    capNhat(id, { text: moi.text, soKyTu: moi.soKyTu, ten: cu.ten && cu.ten !== 'Văn bản mới' ? cu.ten : f.name.replace(/\.[^.]+$/, '') });
    bao('ok', `Đã nạp ${moi.soKyTu.toLocaleString('vi-VN')} ký tự từ "${f.name}".${moi.batDauCat ? ' (Đã cắt bớt phần vượt giới hạn.)' : ''}`);
  };

  const luuDan = () => {
    const cu = (doc.nguon || []).find((n) => n.id === danId);
    if (!cu) return;
    const moi = ganNguyenVan(cu, chu);
    capNhat(danId, { text: moi.text, soKyTu: moi.soKyTu });
    setDanId(''); setChu('');
    bao('ok', `Đã lưu ${moi.soKyTu.toLocaleString('vi-VN')} ký tự nguyên văn.`);
  };

  return (
    <>
      <ChonSoTay soTay={soTay} hienTai={hienTai} onChon={onChon} thongKe={hienTai ? thongKeSoTay(doc, hienTai.id) : null} />

      <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
        <div className="text-[12.5px] text-violet-900 leading-relaxed">
          <p className="font-bold">Danh mục dưới đây là VIỆC CẦN LÀM, không phải khẳng định pháp lý.</p>
          <p className="mt-1">Mọi văn bản đều đang ở trạng thái <b>“Chưa xác định hiệu lực”</b> và <b>“Chưa kiểm tra”</b>. Người phụ trách phải mở Công báo hoặc Cơ sở dữ liệu quốc gia về văn bản quy phạm pháp luật để đối chiếu <b>số hiệu, ngày ban hành, tình trạng hiệu lực</b>, xác nhận văn bản <b>công khai, không mật</b>, rồi mới chuyển sang “Đã kiểm tra - đạt”. Phần mềm không tự gán hiệu lực cho bất kỳ văn bản nào.</p>
        </div>
      </div>

      {!!hienTai && (() => { const t = thongKeSoTay(doc, hienTai.id); return t.nguonDat > 0 && t.conPhaiNap > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <CloudUpload className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-[12.5px] text-amber-800 leading-relaxed">
            Còn <b>{t.conPhaiNap}</b> văn bản đã kiểm tra nhưng <b>chưa nạp lên notebook</b> của sổ tay này.
            Cán bộ chỉ hỏi được trên NotebookLM những gì đã có trong notebook — hãy tải các văn bản đó lên rồi tích “Đã nạp lên NotebookLM”.
          </p>
        </div>
      ) : null; })()}

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-[13px] font-bold text-slate-800">Văn bản nguồn ({ds.length})</p>
          <div className="flex items-center gap-2 flex-wrap">
            <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm theo tên, số hiệu… (gõ không dấu được)" className="text-[12px] border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-violet-400 w-64" />
            {coQuyenGhi && <button onClick={them} className={nutPhu}><Plus className="w-3.5 h-3.5" /> Thêm văn bản</button>}
          </div>
        </div>
        {kt.nang && (
          <p className="px-5 py-2 bg-amber-50 border-b border-amber-200 text-[11.5px] text-amber-800">
            Kho văn bản đang nặng khoảng <b>{kt.kb.toLocaleString('vi-VN')} KB</b> (ngưỡng nhắc {CANH_BAO_KB} KB). Nên bớt những văn bản không còn dùng để phân hệ mở nhanh hơn.
          </p>
        )}
        <div className="divide-y divide-slate-100">
          {!ds.length && <p className="px-5 py-8 text-center text-[13px] text-slate-400">Chưa có văn bản nào trong sổ tay này.</p>}
          {ds.map((n) => {
            const hl = hieuLucOf(n.hieuLuc), k = kiemTraOf(n.kiemTra);
            return (
              <div key={n.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex-1 min-w-[260px]">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${hl.tone}`}>{hl.ten}</span>
                      {chuaCoHieuLuc(n, homNay()) && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-violet-50 text-violet-800 border-violet-300 inline-flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" /> Chưa có hiệu lực · từ {ngayVN(n.hieuLucTu)}
                        </span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${k.tone}`}>{k.ten}</span>
                      {n.congKhai
                        ? <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-sky-50 text-sky-700 border-sky-200">Đã xác nhận công khai</span>
                        : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 text-slate-500 border-slate-200">Chưa xác nhận công khai</span>}
                      {n.soKyTu > 0
                        ? <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200">Đã nạp {n.soKyTu.toLocaleString('vi-VN')} ký tự</span>
                        : <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200">Chưa nạp nguyên văn</span>}
                    </div>
                    <div className="grid sm:grid-cols-3 gap-2">
                      <label className="sm:col-span-2"><span className={lab}>Tên văn bản</span>
                        <input value={n.ten} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { ten: e.target.value })} className={inp} /></label>
                      <label><span className={lab}>Số, ký hiệu</span>
                        <input value={n.soHieu} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { soHieu: e.target.value })} placeholder="VD: 30/2020/NĐ-CP" className={inp} /></label>
                      <label><span className={lab}>Cơ quan ban hành</span>
                        <input value={n.coQuan} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { coQuan: e.target.value })} className={inp} /></label>
                      <label><span className={lab}>Ngày ban hành</span>
                        <input type="date" value={n.ngayBanHanh} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { ngayBanHanh: e.target.value })} className={inp} /></label>
                      <label><span className={lab}>Tình trạng hiệu lực</span>
                        <select value={n.hieuLuc} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { hieuLuc: e.target.value })} className={inp}>
                          {HIEU_LUC.map((x) => <option key={x.k} value={x.k}>{x.ten}</option>)}
                        </select></label>
                      <label><span className={lab}>Có hiệu lực từ (nếu chưa thi hành)</span>
                        <input type="date" value={n.hieuLucTu || ''} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { hieuLucTu: e.target.value })} className={inp} /></label>
                      <label className="sm:col-span-3"><span className={lab}>Đường dẫn bản công khai (Công báo, cơ sở dữ liệu quốc gia…)</span>
                        <input value={n.lienKet} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { lienKet: e.target.value })} placeholder="https://…" className={inp} /></label>
                      {!!n.ghiChu && <p className="sm:col-span-3 text-[11px] text-slate-500 italic whitespace-pre-line">Gợi ý: {n.ghiChu}</p>}
                    </div>
                    <div className="flex items-center gap-3 flex-wrap mt-2.5">
                      <label className="flex items-center gap-1.5 text-[11.5px] text-slate-700">
                        <input type="checkbox" checked={!!n.congKhai} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { congKhai: e.target.checked })} className="w-4 h-4 accent-sky-600" />
                        Tôi xác nhận văn bản này <b>công khai, không mật</b>
                      </label>
                      <label className={`flex items-center gap-1.5 text-[11.5px] ${n.napNLM ? 'text-violet-800' : 'text-slate-700'}`} title="Đã tải văn bản này lên notebook tương ứng trên NotebookLM chưa">
                        <input type="checkbox" checked={!!n.napNLM} disabled={!coQuyenGhi}
                          onChange={(e) => capNhat(n.id, { napNLM: e.target.checked, ngayNapNLM: e.target.checked ? homNay() : '' })} className="w-4 h-4 accent-violet-600" />
                        <CloudUpload className="w-3.5 h-3.5" /> Đã nạp lên <b>NotebookLM</b>{n.ngayNapNLM ? ` (${ngayVN(n.ngayNapNLM)})` : ''}
                      </label>
                      <label className="flex items-center gap-1.5 text-[11.5px] text-slate-700">
                        <span>Kiểm tra nguồn:</span>
                        <select value={n.kiemTra} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { kiemTra: e.target.value, ngayKiemTra: e.target.value === 'dat' ? homNay() : n.ngayKiemTra })} className="text-[11.5px] border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-violet-400">
                          {KIEM_TRA.map((x) => <option key={x.k} value={x.k}>{x.ten}</option>)}
                        </select>
                      </label>
                      <input value={n.nguoiKiemTra} disabled={!coQuyenGhi} onChange={(e) => capNhat(n.id, { nguoiKiemTra: e.target.value })} placeholder="Người kiểm tra" className="text-[11.5px] border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-violet-400 w-40" />
                      {n.ngayKiemTra && <span className="text-[11px] text-slate-400">ngày {ngayVN(n.ngayKiemTra)}</span>}
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col gap-1.5 w-full sm:w-auto">
                    {coQuyenGhi && (<>
                      <button onClick={() => { nguonId.current = n.id; tep.current?.click(); }} disabled={!!dangDoc} className={nutPhu}>
                        {dangDoc === n.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} Nạp từ tệp
                      </button>
                      <button onClick={() => { setDanId(n.id); setChu(n.text || ''); }} className={nutPhu}><FileText className="w-3.5 h-3.5" /> Dán nguyên văn</button>
                      <p className="text-[10px] text-slate-400 leading-snug max-w-[11rem]">Nạp nguyên văn vào đây là <b>tùy chọn</b>, chỉ để tra nhanh tại chỗ. Nơi hỏi đáp chính là NotebookLM.</p>
                    </>)}
                    {n.lienKet && <a href={urlAnToan(n.lienKet)} target="_blank" rel="noopener noreferrer" className={nutPhu}><Link2 className="w-3.5 h-3.5" /> Mở bản gốc</a>}
                    {coQuyenGhi && <button onClick={() => xoa(n.id)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-rose-500 hover:bg-rose-50 text-xs font-semibold"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>}
                  </div>
                </div>

                {danId === n.id && (
                  <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/50 p-3">
                    <p className={lab}>Dán nguyên văn văn bản (phần mềm tự cắt theo Điều, khoản để làm địa chỉ trích dẫn)</p>
                    <textarea value={chu} onChange={(e) => setChu(e.target.value)} rows={10} placeholder="Dán toàn văn ở đây…" className={`${inp} font-mono text-[12px]`} />
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={luuDan} className={nutChinh}><Save className="w-4 h-4" /> Lưu nguyên văn</button>
                      <button onClick={() => { setDanId(''); setChu(''); }} className={nutPhu}>Hủy</button>
                      <span className="text-[11px] text-slate-500">{chu.length.toLocaleString('vi-VN')} ký tự</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <input ref={tep} type="file" accept=".pdf,.docx,.txt" onChange={chonTep} className="hidden" />
      </section>

      {hienTai && coQuyenGhi && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 grid sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2"><span className={lab}>Liên kết NotebookLM</span>
            <p className="text-[12px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              {daGanNLM(hienTai) ? <a href={chuanHoaNLM(hienTai.notebookLM).url} target="_blank" rel="noopener noreferrer" className="text-violet-700 font-semibold break-all">{chuanHoaNLM(hienTai.notebookLM).url}</a> : 'Chưa gắn — sửa ở tab “Sổ tay trên NotebookLM”.'}
            </p></label>
          <label><span className={lab}>Trạng thái sổ tay</span>
            <select value={hienTai.trangThai} onChange={(e) => onLuu({ ...doc, soTay: doc.soTay.map((s) => (s.id === hienTai.id ? { ...s, trangThai: e.target.value } : s)) })} className={inp}>
              {TRANG_THAI_SO_TAY.map((x) => <option key={x.k} value={x.k}>{x.ten}</option>)}
            </select></label>
          <label className="sm:col-span-3"><span className={lab}>Người phụ trách sổ tay</span>
            <input value={hienTai.phuTrach} onChange={(e) => onLuu({ ...doc, soTay: doc.soTay.map((s) => (s.id === hienTai.id ? { ...s, phuTrach: e.target.value } : s)) })} placeholder="Họ tên, phòng/ban chuẩn bị nguồn" className={inp} /></label>
        </section>
      )}
    </>
  );
}

// ============================================================================
//  TAB 4 — NGÂN HÀNG CÂU HỎI MẪU
// ============================================================================
function NganHangCauHoi({ doc, soTay, onLuu, coQuyenGhi }) {
  const [locST, setLocST] = useState('');
  const [locTT, setLocTT] = useState('');
  const [tim, setTim] = useState('');

  const ds = useMemo(() => {
    let r = doc.cauHoi || [];
    if (locST) r = r.filter((c) => c.soTayId === locST);
    if (locTT) r = r.filter((c) => c.trangThai === locTT);
    return loc(r, tim, ['cauHoi']);
  }, [doc.cauHoi, locST, locTT, tim]);

  const daDat = (doc.cauHoi || []).filter((c) => c.trangThai === 'doi-chieu').length;
  const tenST = (id) => soTay.find((s) => s.id === id)?.ma || '—';
  const capNhat = (id, patch) => onLuu({ ...doc, cauHoi: (doc.cauHoi || []).map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[13px] font-bold text-slate-800">Ngân hàng câu hỏi mẫu</p>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              Chỉ tiêu: <b>≥ {CHI_TIEU.cauHoi} câu đã đối chiếu nguồn</b>. Hiện có <b className={daDat >= CHI_TIEU.cauHoi ? 'text-emerald-700' : 'text-slate-800'}>{daDat}</b> / {(doc.cauHoi || []).length} câu.
            </p>
          </div>
          {coQuyenGhi && <button onClick={() => onLuu({ ...doc, cauHoi: [...(doc.cauHoi || []), newCauHoi(locST || soTay[0]?.id || '')] })} className={nutPhu}><Plus className="w-3.5 h-3.5" /> Thêm câu hỏi</button>}
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-3">
          <div className={`h-full ${daDat >= CHI_TIEU.cauHoi ? 'bg-emerald-500' : 'bg-violet-500'}`} style={{ width: `${Math.min(100, (daDat / CHI_TIEU.cauHoi) * 100)}%` }} />
        </div>
        <div className="flex gap-2 flex-wrap mt-3">
          <select value={locST} onChange={(e) => setLocST(e.target.value)} className="text-[12px] border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-violet-400">
            <option value="">Tất cả sổ tay</option>
            {soTay.map((s) => <option key={s.id} value={s.id}>{s.ma} — {s.ten}</option>)}
          </select>
          <select value={locTT} onChange={(e) => setLocTT(e.target.value)} className="text-[12px] border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-violet-400">
            <option value="">Mọi trạng thái</option>
            {TRANG_THAI_CAU_HOI.map((x) => <option key={x.k} value={x.k}>{x.ten}</option>)}
          </select>
          <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm trong câu hỏi…" className="text-[12px] border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-violet-400 flex-1 min-w-[200px]" />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-100">
        {!ds.length && <p className="px-5 py-8 text-center text-[13px] text-slate-400">Không có câu hỏi nào khớp bộ lọc.</p>}
        {ds.map((c, i) => {
          const tt = cauHoiOf(c.trangThai);
          return (
            <div key={c.id} className="px-5 py-3.5">
              <div className="flex items-start gap-3 flex-wrap">
                <span className="shrink-0 text-[11px] font-bold text-slate-300 pt-2 w-7">{i + 1}</span>
                <div className="flex-1 min-w-[240px]">
                  <input value={c.cauHoi} disabled={!coQuyenGhi} onChange={(e) => capNhat(c.id, { cauHoi: e.target.value })} className={`${inp} font-medium`} />
                  <div className="flex items-center gap-2 flex-wrap mt-1.5">
                    <span className="text-[10px] font-bold text-violet-700 bg-violet-50 border border-violet-200 rounded px-1.5 py-0.5">{tenST(c.soTayId)}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tt.tone}`}>{tt.ten}</span>
                    {!!c.trichDan?.length && <span className="text-[10.5px] text-slate-500">Nguồn: {c.trichDan.join(' · ')}</span>}
                    {c.ngayDoiChieu && <span className="text-[10.5px] text-slate-400">{c.nguoiDoiChieu} · {ngayVN(c.ngayDoiChieu)}</span>}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1.5 flex-wrap">
                  <select value={c.trangThai} disabled={!coQuyenGhi}
                    onChange={(e) => capNhat(c.id, { trangThai: e.target.value, ngayDoiChieu: e.target.value === 'doi-chieu' ? homNay() : c.ngayDoiChieu })}
                    className="text-[11.5px] border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-violet-400">
                    {TRANG_THAI_CAU_HOI.map((x) => <option key={x.k} value={x.k}>{x.ten}</option>)}
                  </select>
                  <input value={c.nguoiDoiChieu} disabled={!coQuyenGhi} onChange={(e) => capNhat(c.id, { nguoiDoiChieu: e.target.value })} placeholder="Người đối chiếu" className="text-[11.5px] border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-violet-400 w-36" />
                  <button onClick={() => saoChepChu(c.cauHoi)} title="Sao chép câu hỏi để dán sang NotebookLM" className="text-slate-400 hover:text-violet-700 hover:bg-violet-50 p-1.5 rounded-lg"><Copy className="w-3.5 h-3.5" /></button>
                  {coQuyenGhi && <button onClick={() => onLuu({ ...doc, cauHoi: (doc.cauHoi || []).filter((x) => x.id !== c.id) })} className="text-rose-400 hover:bg-rose-50 p-1.5 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div>
              </div>
              {!!c.dapAn && (
                <details className="ml-10 mt-2">
                  <summary className="text-[11.5px] text-violet-700 cursor-pointer font-semibold">Xem đáp án đã lưu</summary>
                  <p className="mt-1.5 text-[12px] text-slate-600 whitespace-pre-wrap leading-relaxed bg-slate-50 rounded-lg p-2.5">{c.dapAn}</p>
                </details>
              )}
            </div>
          );
        })}
      </section>
    </>
  );
}

// ============================================================================
//  TAB 5 — QUY TẮC SỬ DỤNG AI
// ============================================================================
function QuyTacAI({ doc, onLuu, coQuyenGhi, phien }) {
  const [ten, setTen] = useState('');
  const [donVi, setDonVi] = useState('');
  const q = doc.quyTac || { dieu: [], camKet: [] };
  const daKy = !!q.banHanh;

  const camKet = () => {
    if (!ten.trim()) return;
    onLuu({ ...doc, quyTac: { ...q, camKet: [{ nguoi: ten.trim(), donVi: donVi.trim(), luc: new Date().toISOString() }, ...(q.camKet || [])] } });
    setTen(''); setDonVi('');
  };

  return (
    <>
      <section className={`rounded-2xl border p-5 ${daKy ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
        <div className="flex items-start gap-3">
          {daKy ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />}
          <div className="flex-1">
            <p className={`text-[13px] font-bold ${daKy ? 'text-emerald-800' : 'text-amber-800'}`}>
              {daKy ? `Đã ban hành ngày ${ngayVN(q.banHanh)}${q.nguoiKy ? ` — người ký: ${q.nguoiKy}` : ''}` : 'Dự thảo — chưa được Chánh Văn phòng ký ban hành'}
            </p>
            <p className="text-[12px] text-slate-600 mt-1 leading-relaxed">
              Theo thẩm quyền đã đăng ký: <b>Chánh Văn phòng cho phép triển khai và ban hành Quy tắc</b>; Phó Chánh Văn phòng (Tổ trưởng Tổ công tác) chủ trì xây dựng và hướng dẫn thực hiện.
            </p>
            {coQuyenGhi && (
              <div className="flex items-end gap-2 flex-wrap mt-3">
                <label><span className={lab}>Ngày ban hành</span>
                  <input type="date" value={q.banHanh} onChange={(e) => onLuu({ ...doc, quyTac: { ...q, banHanh: e.target.value } })} className={inp} /></label>
                <label><span className={lab}>Người ký</span>
                  <input value={q.nguoiKy} onChange={(e) => onLuu({ ...doc, quyTac: { ...q, nguoiKy: e.target.value } })} placeholder="Chánh Văn phòng" className={inp} /></label>
                {daKy && <button onClick={() => onLuu({ ...doc, quyTac: { ...q, banHanh: '', nguoiKy: '' } })} className={nutPhu}><RotateCcw className="w-3.5 h-3.5" /> Gỡ ban hành</button>}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white px-5 py-3">
          <h2 className="font-bold text-sm">{q.tieuDe || 'Quy tắc sử dụng trí tuệ nhân tạo'}</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {(q.dieu || []).map((d) => (
            <div key={d.so} className="px-5 py-4">
              <p className="text-[13px] font-bold text-slate-800">Điều {d.so}. {d.ten}</p>
              {coQuyenGhi
                ? <textarea value={d.noiDung} rows={3} onChange={(e) => onLuu({ ...doc, quyTac: { ...q, dieu: q.dieu.map((x) => (x.so === d.so ? { ...x, noiDung: e.target.value } : x)) } })} className={`${inp} mt-1.5`} />
                : <p className="text-[12.5px] text-slate-600 leading-relaxed mt-1">{d.noiDung}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-[13px] font-bold text-slate-800">Cam kết đã đọc và thực hiện</p>
        <p className="text-[11.5px] text-slate-500 mt-0.5 mb-3">Cán bộ, công chức ghi tên vào đây trước khi sử dụng sổ tay. Danh sách này là minh chứng kèm theo báo cáo đánh giá thí điểm.</p>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="flex-1 min-w-[180px]"><span className={lab}>Họ và tên</span>
            <input value={ten} onChange={(e) => setTen(e.target.value)} placeholder={phien ? '' : 'Nhập họ tên'} className={inp} /></label>
          <label className="flex-1 min-w-[180px]"><span className={lab}>Phòng, ban</span>
            <input value={donVi} onChange={(e) => setDonVi(e.target.value)} className={inp} /></label>
          <button onClick={camKet} disabled={!ten.trim() || !coQuyenGhi} className={nutChinh}><CheckCircle2 className="w-4 h-4" /> Tôi cam kết</button>
        </div>
        {!!(q.camKet || []).length && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {q.camKet.map((c, i) => (
              <span key={i} className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                {c.nguoi}{c.donVi ? ` · ${c.donVi}` : ''}
              </span>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

// ============================================================================
//  TAB 6 — HƯỚNG DẪN CÁN BỘ (chỉ tiêu 100% CBCC Văn phòng)
// ============================================================================
function HuongDanCanBo({ doc, onLuu, coQuyenGhi }) {
  const [tim, setTim] = useState('');
  const ds = useMemo(() => loc(doc.huongDan || [], tim, ['hoTen', 'donVi']), [doc.huongDan, tim]);
  const tong = (doc.huongDan || []).length;
  const xong = (doc.huongDan || []).filter((h) => h.ngay).length;
  const pct = tong ? (xong / tong) * 100 : 0;
  const capNhat = (id, patch) => onLuu({ ...doc, huongDan: (doc.huongDan || []).map((h) => (h.id === id ? { ...h, ...patch } : h)) });

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[13px] font-bold text-slate-800">Hướng dẫn cán bộ, công chức sử dụng sổ tay</p>
            <p className="text-[11.5px] text-slate-500 mt-0.5">Chỉ tiêu đăng ký: <b>100% cán bộ, công chức Văn phòng được hướng dẫn</b>. Mốc thời gian: trước {ngayVN(doc.moc.huongDan)}.</p>
          </div>
          {coQuyenGhi && <button onClick={() => onLuu({ ...doc, huongDan: [...(doc.huongDan || []), newHuongDan()] })} className={nutPhu}><Plus className="w-3.5 h-3.5" /> Thêm người</button>}
        </div>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-violet-500'}`} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[13px] font-extrabold text-slate-700">{xong}/{tong || 0}</span>
        </div>
        {!tong && (
          <p className="mt-3 text-[12px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Chưa có danh sách cán bộ. Bấm <b>“Thêm người”</b> để lập danh sách cán bộ, công chức Văn phòng cần được hướng dẫn (có thể lấy theo danh sách ở phân hệ Quản lý cán bộ).
          </p>
        )}
        {!!tong && <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm theo họ tên, phòng… (gõ không dấu được)" className="mt-3 text-[12px] border border-slate-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-violet-400 w-full sm:w-72" />}
      </section>

      {!!ds.length && (
        <section className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase">
              <tr><th className="text-left px-4 py-2.5 font-semibold">Họ và tên</th><th className="text-left px-3 py-2.5 font-semibold">Phòng, ban</th>
                <th className="text-left px-3 py-2.5 font-semibold">Hình thức</th><th className="text-left px-3 py-2.5 font-semibold">Ngày hướng dẫn</th>
                <th className="text-left px-3 py-2.5 font-semibold">Người hướng dẫn</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ds.map((h) => (
                <tr key={h.id} className={h.ngay ? 'bg-emerald-50/40' : ''}>
                  <td className="px-4 py-2"><input value={h.hoTen} disabled={!coQuyenGhi} onChange={(e) => capNhat(h.id, { hoTen: e.target.value })} className={inp} /></td>
                  <td className="px-3 py-2"><input value={h.donVi} disabled={!coQuyenGhi} onChange={(e) => capNhat(h.id, { donVi: e.target.value })} className={inp} /></td>
                  <td className="px-3 py-2">
                    <select value={h.hinhThuc} disabled={!coQuyenGhi} onChange={(e) => capNhat(h.id, { hinhThuc: e.target.value })} className={inp}>
                      {HINH_THUC_HD.map((x) => <option key={x} value={x}>{x}</option>)}
                    </select></td>
                  <td className="px-3 py-2"><input type="date" value={h.ngay} disabled={!coQuyenGhi} onChange={(e) => capNhat(h.id, { ngay: e.target.value })} className={inp} /></td>
                  <td className="px-3 py-2"><input value={h.nguoiHuongDan} disabled={!coQuyenGhi} onChange={(e) => capNhat(h.id, { nguoiHuongDan: e.target.value })} className={inp} /></td>
                  <td className="px-3 py-2 text-right">
                    {coQuyenGhi && <button onClick={() => onLuu({ ...doc, huongDan: (doc.huongDan || []).filter((x) => x.id !== h.id) })} className="text-rose-400 hover:bg-rose-50 p-1.5 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}

// ============================================================================
//  TAB 7 — BÁO CÁO ĐÁNH GIÁ THÍ ĐIỂM
// ============================================================================
function BaoCao({ doc, bao }) {
  const [dangXuat, setDangXuat] = useState(false);
  const td = useMemo(() => tienDoNhiemVu(doc, { tongCBCC: (doc.huongDan || []).length }), [doc]);
  const tg = giamThoiGian(doc);

  const xuat = async () => {
    setDangXuat(true);
    try {
      const { exportBaoCaoSoTay } = await import('./lib/exporters');
      await exportBaoCaoSoTay({ doc, tienDo: td, thoiGian: tg });
      bao('ok', 'Đã xuất báo cáo đánh giá thí điểm (Word).');
    } catch (e) {
      bao('loi', `Không xuất được báo cáo: ${String(e.message || e).slice(0, 160)}`);
    }
    setDangXuat(false);
  };

  const dong = [
    ['06 sổ tay AI theo lĩnh vực', `${td.soTay.daLam}/${CHI_TIEU.soTay} sổ tay hoàn chỉnh`, td.soTay.dat],
    ['≥ 50 câu hỏi mẫu đã đối chiếu nguồn', `${td.cauHoi.daLam}/${CHI_TIEU.cauHoi} câu`, td.cauHoi.dat],
    ['Quy tắc sử dụng AI được ban hành', td.quyTac ? `Đã ban hành ngày ${ngayVN(doc.quyTac.banHanh)}` : 'Chưa ban hành', td.quyTac],
    ['100% CBCC Văn phòng được hướng dẫn', `${td.huongDan.daLam}/${td.huongDan.tong || 0} người (${Math.round(td.huongDan.pct)}%)`, td.huongDan.dat],
    [`Thời gian tra cứu giảm ≥ ${CHI_TIEU.giamThoiGian}%`, tg.soPhepDo ? `Giảm ${tg.giam}% (${tg.soPhepDo} phép đo)` : 'Chưa có phép đo', tg.dat],
  ];

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[13px] font-bold text-slate-800">Kết quả cuối cùng theo đăng ký</p>
            <p className="text-[11.5px] text-slate-500 mt-0.5">Mốc báo cáo: trước {ngayVN(doc.moc.baoCao)}</p>
          </div>
          <button onClick={xuat} disabled={dangXuat} className={nutChinh}>
            {dangXuat ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Xuất báo cáo (Word)
          </button>
        </div>
        <table className="w-full text-[13px]">
          <tbody className="divide-y divide-slate-100">
            {dong.map(([ten, ket, dat]) => (
              <tr key={ten}>
                <td className="px-5 py-3 text-slate-700">{ten}</td>
                <td className="px-3 py-3 text-slate-600 font-semibold">{ket}</td>
                <td className="px-5 py-3 text-right">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${dat ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {dat ? 'Đạt' : 'Chưa đạt'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-[13px] font-bold text-slate-800 mb-3">Đo thời gian tra cứu</p>
          {!tg.soPhepDo && <p className="text-[12.5px] text-slate-500 leading-relaxed">Chưa có phép đo nào. Mỗi lần tra cứu ở tab <b>Tra cứu</b>, hãy nhập số phút ước lượng nếu phải tra thủ công rồi bấm <b>Ghi nhật ký + phép đo</b>.</p>}
          {!!tg.soPhepDo && (
            <>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div><p className="text-[11px] text-slate-500">Bằng sổ tay AI</p><p className="text-xl font-extrabold text-violet-700">{tg.giayAI}s</p></div>
                <div><p className="text-[11px] text-slate-500">Tra thủ công</p><p className="text-xl font-extrabold text-slate-700">{Math.round(tg.giayThuCong / 60)} phút</p></div>
                <div><p className="text-[11px] text-slate-500">Giảm</p><p className={`text-xl font-extrabold ${tg.dat ? 'text-emerald-700' : 'text-amber-700'}`}>{tg.giam}%</p></div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3">Trung bình trên {tg.soPhepDo} phép đo. Ngưỡng đăng ký: giảm ≥ {CHI_TIEU.giamThoiGian}%.</p>
            </>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-[13px] font-bold text-slate-800 mb-3">Tình hình từng sổ tay</p>
          <div className="space-y-2">
            {(doc.soTay || []).map((s) => {
              const t = thongKeSoTay(doc, s.id);
              return (
                <div key={s.id} className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-slate-600 truncate"><b className="text-violet-700">{s.ma}</b> {s.ten}</span>
                  <span className="shrink-0 text-slate-500">{t.coNguyenVan}/{t.nguon} nguồn · {t.cauHoiDat}/{t.cauHoi} câu</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
