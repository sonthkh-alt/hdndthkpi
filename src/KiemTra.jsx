import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Home, ClipboardCheck, Clock, ChevronLeft, ChevronRight, Flag, Send, CheckCircle2, XCircle, AlertTriangle,
  Award, BarChart3, Printer, RotateCcw, Download, Search, Lock, Monitor, Cpu, Sparkles, Info,
  Eye, Database, Timer, LogIn, LogOut, PlayCircle, ArrowRight, Gamepad2, KeyRound, Users, FileStack, Trophy, History, Save, UserRound,
} from 'lucide-react';
import {
  LINH_VUC, CHU_DE, MUC, LOAI_DE, LOAI_DE_CU, mucCua, chuDeCua, taoDe, taoHat, phutGiay, chamBai,
  nguongDat, chuDeYeu, chuDeManh, thongKeNganHang, tongHop, loaiDeCua, rngTuHat,
} from './lib/kiemTra';
import {
  napNganHang, docBaiDangLam, ghiBaiDangLam, xoaBaiDangLam, nopBai, layDanhSach, layLichSu, toiLaAi, dangXuatTK,
} from './lib/kiemTraStore';
import { nhomCDCua } from './lib/kiemTraTaiKhoan';
import { DangNhap, DoiMatKhau, QuanTriTaiKhoan } from './KiemTraTaiKhoan';
import { getSession, onAuthChange, laQuanTriNhanSu } from './lib/auth';

// ============================================================================
//  PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" (#/kiemtra)
//  ĐĂNG NHẬP bằng tài khoản người học → Trang chính (ĐỀ CHUẨN 48 CÂU là phần trung tâm, lịch sử bài
//  làm) → Quy chế → Làm bài (có giờ) → Kết quả (Mức 1–4, điểm mạnh/yếu theo chủ đề, xem lại đáp án).
//  Mọi người có tab Kết quả của tôi. CHỈ Quản trị có thêm: Kết quả của cơ quan · Tài khoản · Ngân hàng.
//  Quản trị = tài khoản người học được máy chủ trả `quanTri` (sonhn, sau khi đổi mật khẩu mặc định), hoặc
//  phiên Supabase sonthkh@gmail.com khi CHƯA đăng nhập tài khoản người học nào.
// ============================================================================

const ICON_LV = { QL: FileStack, TH: Monitor, CS: Cpu, AI: Sparkles };
const MAU_LV = {
  QL: { tile: 'from-rose-500 to-red-700', chip: 'bg-rose-50 text-rose-700 border-rose-200', bar: 'bg-rose-500' },
  TH: { tile: 'from-sky-500 to-blue-700', chip: 'bg-sky-50 text-sky-700 border-sky-200', bar: 'bg-sky-500' },
  CS: { tile: 'from-emerald-500 to-teal-700', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500' },
  AI: { tile: 'from-violet-500 to-purple-700', chip: 'bg-violet-50 text-violet-700 border-violet-200', bar: 'bg-violet-500' },
};
const MAU_MUC = {
  1: { nen: 'bg-slate-500', chip: 'bg-slate-100 text-slate-700 border-slate-200', vien: 'border-slate-300', chu: 'text-slate-700' },
  2: { nen: 'bg-sky-600', chip: 'bg-sky-50 text-sky-700 border-sky-200', vien: 'border-sky-300', chu: 'text-sky-700' },
  3: { nen: 'bg-emerald-600', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', vien: 'border-emerald-300', chu: 'text-emerald-700' },
  4: { nen: 'bg-amber-500', chip: 'bg-amber-50 text-amber-800 border-amber-200', vien: 'border-amber-300', chu: 'text-amber-700' },
};
const CHU = ['A', 'B', 'C', 'D'];
const pct = (d, t) => (t ? Math.round((d / t) * 100) : 0);
const ngayGio = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function KiemTra({ onHome }) {
  const [tk, setTk] = useState(undefined);       // undefined = đang hỏi máy chủ, null = chưa đăng nhập
  const [loiTk, setLoiTk] = useState('');
  const [man, setMan] = useState('chinh');
  const [nh, setNh] = useState(null);
  const [loiNap, setLoiNap] = useState('');
  const [phien, setPhien] = useState(null);      // phiên Supabase — chỉ để nhận ra Quản trị
  const [bai, setBai] = useState(null);          // bài đang làm
  const [ketQua, setKetQua] = useState(null);    // { kq, luu, loi, bai }
  const [dangDo, setDangDo] = useState(null);
  const [lichSu, setLichSu] = useState({ ds: null, loi: '' });
  const [doiMk, setDoiMk] = useState(false);
  const [hoiMk, setHoiMk] = useState('');   // mật khẩu vừa gõ ở lần đăng nhập đầu → hỏi có đổi không

  useEffect(() => {
    let alive = true;
    toiLaAi().then((r) => { if (alive) { setTk(r.tk); setLoiTk(r.loi); } });
    getSession().then((s) => alive && setPhien(s || null));
    const off = onAuthChange((s) => setPhien(s || null));
    return () => { alive = false; off(); };
  }, []);
  // Đã vào bằng tài khoản người học thì quyền theo đúng tài khoản đó, dù trình duyệt còn phiên Quản trị hệ thống.
  const laQT = tk ? !!tk.quanTri : laQuanTriNhanSu(phien?.user?.email);
  const vao = !!tk || laQT;
  useEffect(() => {   // ngân hàng câu hỏi chỉ nạp khi đã vào được
    if (!vao) return undefined;
    let alive = true;
    napNganHang().then((x) => alive && setNh(x)).catch((e) => alive && setLoiNap(String(e.message || e)));
    return () => { alive = false; };
  }, [vao]);
  const taiLichSu = useCallback(() => layLichSu().then(setLichSu), []);
  const u = tk?.u;
  useEffect(() => {
    if (!u) return;
    setLichSu({ ds: null, loi: '' });
    taiLichSu();
  }, [u, taiLichSu]);
  useEffect(() => { if (u && nh) setDangDo(docBaiDangLam(u, nh.length)); }, [u, nh]);

  const luuNhap = useCallback((b) => ghiBaiDangLam(u, b), [u]);
  const vaoDe = () => { setMan('quyche'); window.scrollTo({ top: 0 }); };
  const batDauBai = () => {
    const b = { tt: { hoTen: tk.hoTen, chucVu: tk.chucVu, donVi: tk.donVi }, nhom: tk.nhom, soNH: nh.length, loai: LOAI_DE[0].id, hat: taoHat(), traLoi: {}, danhDau: [], batDau: Date.now(), roiTrang: 0, idx: 0 };
    luuNhap(b); setBai(b); setDangDo(null); setMan('lambai'); window.scrollTo({ top: 0 });
  };
  const tiepTuc = () => { setBai(dangDo); setDangDo(null); setMan('lambai'); };
  const boBaiCu = () => { xoaBaiDangLam(u); setDangDo(null); };

  const guiLen = useCallback(async (b, de) => {
    const r = await nopBai(b, de.cau.map((c) => c.id));
    if (r.luu || !r.tamThoi) xoaBaiDangLam(u);   // lỗi tạm thời thì giữ bài trên máy để gửi lại
    setKetQua((k) => ({ ...k, luu: r.luu, loi: r.loi, guiLai: !r.luu && r.tamThoi, hetPhien: r.hetPhien }));
    if (r.luu) taiLichSu();
  }, [u, taiLichSu]);
  const nop = useCallback(async (b0) => {
    const de = taoDe(nh, b0.loai, b0.hat, b0.nhom);
    const b = { ...b0, lamTrong: Math.min(de.giay, Math.round((Date.now() - b0.batDau) / 1000)) };
    luuNhap(b);
    setMan('dangnop');
    // Kết quả hiển thị luôn chấm tại chỗ (có chiTiet để xem lại); máy chủ chấm lại cùng một ngân hàng.
    setKetQua({ kq: chamBai(nh, de, b.traLoi), luu: false, loi: '', bai: b, de });
    await guiLen(b, de);
    setBai(null);
    setMan('ketqua');
    window.scrollTo({ top: 0 });
  }, [nh, luuNhap, guiLen]);

  const veChinh = () => { setKetQua(null); setMan('chinh'); setDangDo(docBaiDangLam(u, nh.length)); window.scrollTo({ top: 0 }); };
  const dangXuat = async () => { await dangXuatTK(); setTk(null); setHoiMk(''); setKetQua(null); setBai(null); setDangDo(null); setMan('chinh'); };
  const quanTri = ['thongke', 'taikhoan', 'nganhang'].includes(man);

  return (
    <div className="min-h-screen bg-slate-50">
      <DauTrang onHome={onHome} man={man} setMan={setMan} laQT={laQT} tk={tk} dangLam={man === 'lambai'} onDoiMk={() => setDoiMk(true)} onDangXuat={dangXuat} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {loiNap && <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">Không nạp được ngân hàng câu hỏi: {loiNap}</div>}
        {tk === undefined && <div className="py-24 text-center text-slate-400 text-sm">Đang kiểm tra phiên đăng nhập…</div>}
        {tk === null && !quanTri && <ManDangNhap loi={loiTk} onVao={(t, mk) => { setLoiTk(''); setTk(t); setHoiMk(mk); }} laQT={laQT} setMan={setMan} />}
        {tk && !nh && !loiNap && <div className="py-24 text-center text-slate-400 text-sm">Đang nạp ngân hàng câu hỏi…</div>}
        {tk && nh && man === 'chinh' && <TrangChinh nh={nh} tk={tk} lichSu={lichSu} dangDo={dangDo} onVaoDe={vaoDe} onTiepTuc={tiepTuc} onBoCu={boBaiCu} onDoiMk={() => setDoiMk(true)} />}
        {tk && nh && man === 'quyche' && <QuyChe tk={tk} dangDo={dangDo} onQuay={() => setMan('chinh')} onBatDau={batDauBai} />}
        {tk && nh && man === 'lambai' && bai && <LamBai nh={nh} bai={bai} setBai={setBai} luuNhap={luuNhap} onNop={nop} />}
        {man === 'dangnop' && <div className="py-24 text-center text-slate-500 text-sm">Đang chấm và lưu kết quả…</div>}
        {tk && nh && man === 'ketqua' && ketQua && <KetQua nh={nh} ketQua={ketQua} onGuiLai={() => guiLen(ketQua.bai, ketQua.de)} onLamLai={vaoDe} onVe={veChinh} />}
        {tk && man === 'canhan' && <KetQuaCuaToi tk={tk} lichSu={lichSu} onVaoDe={vaoDe} />}
        {man === 'thongke' && (laQT ? <ThongKe /> : <CanQuyen />)}
        {man === 'taikhoan' && (laQT ? <QuanTriTaiKhoan /> : <CanQuyen />)}
        {man === 'nganhang' && (laQT ? nh && <NganHang nh={nh} /> : <CanQuyen />)}
      </main>
      {hoiMk && tk && <DoiMatKhau key={tk.u} tk={tk} cuSan={hoiMk} onXong={(t) => { setTk(t); setHoiMk(''); }} onDong={() => setHoiMk('')} />}
      {doiMk && tk && <DoiMatKhau tk={tk} onXong={(t) => { setTk(t); setDoiMk(false); }} onDong={() => setDoiMk(false)} />}
      {ketQua?.hetPhien && man === 'ketqua' && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"><div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
          <DangNhap nho loiDau="Phiên đăng nhập đã hết hạn. Đăng nhập lại để lưu bài vừa nộp." onVao={(t, mk) => { setHoiMk(mk); if (t.u !== u) { setKetQua(null); setMan('chinh'); } else { setKetQua((k) => ({ ...k, hetPhien: false })); guiLen(ketQua.bai, ketQua.de); } setTk(t); }} />
        </div></div>
      )}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 text-[11px] text-slate-400 print:hidden">
        Bản demo thử nghiệm, sử dụng nội bộ — kết quả kiểm tra dùng để tham khảo, phục vụ xây dựng kế hoạch bồi dưỡng kỹ năng số; không thay thế đánh giá, xếp loại cán bộ.
      </footer>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function DauTrang({ onHome, man, setMan, laQT, tk, dangLam, onDoiMk, onDangXuat }) {
  const nut = (id, nhan, Ic) => (
    <button key={id} onClick={() => setMan(id)} disabled={dangLam}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors disabled:opacity-40 ${man === id ? 'bg-white text-blue-900 border-white' : 'bg-white/10 border-white/25 hover:bg-white/20'}`}>
      <Ic className="w-3.5 h-3.5" />{nhan}
    </button>
  );
  return (
    <header className="bg-gradient-to-br from-[#0b1d45] via-[#123a7a] to-[#1d4ed8] text-white print:hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => { if (!dangLam || window.confirm('Bài đang làm vẫn được giữ lại, đồng hồ vẫn chạy. Về Trang chủ?')) onHome(); }}
            title="Về Trang chủ" className="shrink-0 w-10 h-10 rounded-xl bg-white/10 border border-white/25 hover:bg-white/20 flex items-center justify-center"><Home className="w-5 h-5" /></button>
          <div className="shrink-0 w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow-lg ring-2 ring-white/40 p-1.5">
            <img src="/quoc-huy.svg" alt="Quốc huy Việt Nam" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-sky-200">Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-300 text-amber-950">Bản demo thử nghiệm</span>
            </div>
            <h1 className="text-base sm:text-xl font-extrabold leading-tight">Kiểm tra trình độ tin học, chuyển đổi số, AI</h1>
            <p className="text-white/80 text-[11px] sm:text-xs mt-0.5">Đề chuẩn {LOAI_DE[0].soCau} câu theo chức danh · {LINH_VUC.length} lĩnh vực · {CHU_DE.length} chủ đề · xếp 4 mức trình độ</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {tk && nut('chinh', 'Trang chính', ClipboardCheck)}
          {tk && nut('canhan', 'Kết quả của tôi', UserRound)}
          {laQT && nut('thongke', 'Kết quả của cơ quan', BarChart3)}
          {laQT && nut('taikhoan', 'Tài khoản', Users)}
          {laQT && nut('nganhang', 'Ngân hàng câu hỏi', Database)}
          {tk && (
            <span className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-lg bg-white/10 border border-white/25 text-[12px]">
              <b id="kt-ten-tk">{tk.hoTen}</b>
              <button id="kt-doi-mk" onClick={onDoiMk} disabled={dangLam} title="Đổi mật khẩu" aria-label="Đổi mật khẩu" className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40"><KeyRound className="w-3.5 h-3.5" /></button>
              <button id="kt-dang-xuat" onClick={onDangXuat} disabled={dangLam} title="Đăng xuất" aria-label="Đăng xuất" className="p-1.5 rounded hover:bg-white/20 disabled:opacity-40"><LogOut className="w-3.5 h-3.5" /></button>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

function ManDangNhap({ loi, onVao, laQT, setMan }) {
  return (
    <div className="max-w-md mx-auto py-4 sm:py-10">
      <DangNhap loiDau={loi} onVao={onVao} />
      <p className="mt-4 text-center text-[13px] text-slate-500">
        {laQT ? <button id="kt-qt-tk" onClick={() => setMan('taikhoan')} className="font-semibold text-blue-700 underline">Vào quản lý tài khoản (phiên Quản trị)</button>
          : <a href="#/okr?login=1" className="underline">Quản trị hệ thống đăng nhập tại đây</a>}
      </p>
    </div>
  );
}

// Tệp sinh bằng `python3 tools/kiemtra/tao-word.py` (chạy lại khi sửa ngân hàng).
const TEP_BO_CAU_HOI = '/kiem-tra/Bo-cau-hoi-on-tap-nang-luc-so.docx';

function CanQuyen() {
  return (
    <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-2xl border border-slate-200 text-center">
      <Lock className="w-10 h-10 mx-auto text-slate-400" />
      <p className="mt-3 font-bold text-slate-700">Chỉ Quản trị được xem mục này</p>
      <p className="mt-1 text-sm text-slate-500">Kết quả của cơ quan gắn với họ tên từng người nên chỉ tài khoản quản trị xem được. Kết quả của anh/chị nằm ở mục Kết quả của tôi.</p>
      <a href="#/okr?login=1" className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold"><LogIn className="w-4 h-4" />Đăng nhập</a>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function TrangChinh({ nh, tk, lichSu, dangDo, onVaoDe, onTiepTuc, onBoCu, onDoiMk }) {
  const tke = useMemo(() => thongKeNganHang(nh), [nh]);
  const conLai = dangDo ? loaiDeCua(dangDo.loai).phut * 60 - (Date.now() - dangDo.batDau) / 1000 : 0;
  const ds = lichSu.ds || [];
  const caoNhat = ds.reduce((a, b) => (!a || b.kq.muc > a.kq.muc || (b.kq.muc === a.kq.muc && b.kq.diem > a.kq.diem) ? b : a), null);
  const d = LOAI_DE[0];
  return (
    <div className="space-y-6">
      {tk.choQT && (
        <div id="kt-cho-qt" className="p-3 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3 flex-wrap text-sm text-blue-900">
          <span>Tài khoản <b>{tk.u}</b> được giao quyền <b>quản trị</b>. Đặt mật khẩu khác mật khẩu mặc định thì các mục Kết quả của cơ quan, Tài khoản, Ngân hàng câu hỏi sẽ mở.</span>
          <button onClick={onDoiMk} className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-bold">Đổi mật khẩu</button>
        </div>
      )}
      {tk.macDinh && !tk.choQT && (
        <div id="kt-nhac-mk" className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 flex-wrap text-sm text-amber-900">
          <span>Anh/chị đang dùng <b>mật khẩu mặc định</b>, đồng nghiệp có thể vào nhầm tài khoản này. Nên đổi mật khẩu riêng.</span>
          <button onClick={onDoiMk} className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold">Đổi mật khẩu</button>
        </div>
      )}
      {dangDo && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-amber-900">
            {dangDo.lamTrong !== undefined ? <>Bài <b>{loaiDeCua(dangDo.loai).ten}</b> đã nộp nhưng chưa lưu được lên máy chủ.</>
              : <>Có một bài đang làm dở ({loaiDeCua(dangDo.loai).ten}, đã trả lời {Object.keys(dangDo.traLoi || {}).length} câu).{conLai > 0 ? ` Còn ${phutGiay(conLai)} phút.` : ' Đã hết giờ — tiếp tục để nộp bài.'}</>}
          </div>
          <div className="flex gap-2">
            <button id="kt-tiep-tuc" onClick={onTiepTuc} className="px-4 py-2 rounded-lg bg-amber-500 text-white text-sm font-bold">{dangDo.lamTrong !== undefined ? 'Gửi lại' : 'Tiếp tục làm bài'}</button>
            <button onClick={() => window.confirm('Hủy bài này? Câu đã trả lời sẽ mất.') && onBoCu()} className="px-3 py-2 rounded-lg border border-amber-300 text-amber-800 text-sm">Hủy bài này</button>
          </div>
        </div>
      )}

      <section id="kt-thi-thu" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#7f1d1d] via-[#b91c1c] to-[#ea580c] text-white shadow-xl shadow-red-200 p-6 sm:p-10">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/10" aria-hidden="true" />
        <div className="relative grid lg:grid-cols-[1.5fr_1fr] gap-8 items-center">
          <div>
            <p className="text-sm font-semibold text-amber-200">{tk.hoTen} · {tk.chucVu}</p>
            <h2 className="mt-1 font-black leading-none text-4xl sm:text-6xl">Thi thử <span className="text-amber-300">{d.soCau} câu</span></h2>
            <p className="mt-4 max-w-xl text-white/90 leading-relaxed text-[15px]">
              {d.phut} phút, đủ {CHU_DE.length} chủ đề và 4 mức khó. Đề ưu tiên câu hỏi gắn với công việc của nhóm <b>{(nhomCDCua(tk.nhom)?.ten || 'cán bộ, công chức').toLowerCase().replace('hđnd', 'HĐND').replace('đoàn đbqh', 'Đoàn ĐBQH').replace('các ban', 'các Ban').replace('văn phòng', 'Văn phòng')}</b>. Mỗi lần thi là một đề mới, nộp bài là biết mức đạt và nội dung cần học thêm.
            </p>
            <button id="kt-vao-thi-thu" onClick={onVaoDe} className="mt-6 inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-amber-300 hover:bg-amber-200 text-red-900 text-xl font-black shadow-lg transition-transform hover:scale-[1.02]"><PlayCircle className="w-7 h-7" />Vào thi thử</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 rounded-2xl bg-white/15 border border-white/20 p-4 flex items-center gap-4">
              <Trophy className="w-10 h-10 text-amber-300 shrink-0" />
              <div><p className="text-[12px] text-white/80">Kết quả thi thử cao nhất</p><p className="text-2xl font-black">{caoNhat ? `Mức ${caoNhat.kq.muc} · ${caoNhat.kq.dung}/${caoNhat.kq.tongCau} câu` : 'Chưa thi lần nào'}</p></div>
            </div>
            <div className="rounded-2xl bg-white/15 border border-white/20 p-4"><p className="text-[12px] text-white/80">Số lần thi thử</p><p className="text-2xl font-black">{lichSu.ds ? ds.length : '…'}</p></div>
            <div className="rounded-2xl bg-white/15 border border-white/20 p-4"><p className="text-[12px] text-white/80">Kho câu hỏi</p><p className="text-2xl font-black">{nh.length.toLocaleString('vi-VN')}</p></div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-5">
        <section id="kt-lich-su" className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="font-extrabold text-slate-800 flex items-center gap-2"><History className="w-5 h-5 text-blue-700" />Bài đã làm của tôi</h3>
          <p className="text-[12px] text-slate-500">Lưu trên máy chủ theo tài khoản <b>{tk.u}</b>, đăng nhập máy nào cũng xem được.</p>
          {lichSu.loi && <p className="mt-3 text-[13px] text-amber-800">Chưa tải được lịch sử: {lichSu.loi}</p>}
          {lichSu.ds && !ds.length && !lichSu.loi && <p className="mt-6 mb-4 text-center text-sm text-slate-400">Chưa có bài nào. Bấm "Vào thi thử" để làm bài đầu tiên.</p>}
          <ul className="mt-3 divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {ds.map((b) => (
              <li key={b.id} className="py-2 flex items-center gap-3 text-[13px]">
                <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full border ${MAU_MUC[b.kq.muc]?.chip}`}>{b.kq.chuaVung ? 'Chưa đạt Mức 1' : `Mức ${b.kq.muc}`}</span>
                <span className="text-slate-700"><b>{b.kq.dung}/{b.kq.tongCau}</b> câu · {b.kq.diem} điểm</span>
                <span className="text-slate-400">{loaiDeCua(b.loai).ten}{b.nguon === 'game' ? ' · trong game' : ''}</span>
                <span className="ml-auto text-slate-400 whitespace-nowrap">{ngayGio(b.nopLuc)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-3">
          <a id="kt-game" href="/nghi-truong-so-cds/" target="_blank" rel="noopener noreferrer" className="w-full text-left bg-white rounded-2xl border border-slate-200 hover:border-rose-400 p-4 flex items-center gap-3">
            <span className="shrink-0 w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center"><Gamepad2 className="w-5 h-5" /></span>
            <span><b className="text-slate-800">Học qua game Nghị trường số</b><span className="block text-[12px] text-slate-500">Sa bàn 3D, 10 chặng, Đấu trường, thi thử. Dùng chung tài khoản này.</span></span>
          </a>
          <a id="kt-tai-bo" href={TEP_BO_CAU_HOI} download className="w-full text-left bg-white rounded-2xl border border-slate-200 hover:border-blue-400 p-4 flex items-center gap-3">
            <span className="shrink-0 w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"><Download className="w-5 h-5" /></span>
            <span><b className="text-slate-800">Tải Bộ câu hỏi ôn tập (Word)</b><span className="block text-[12px] text-slate-500">{nh.length.toLocaleString('vi-VN')} câu theo chủ đề và mức khó. Đáp án, giải thích ở phần cuối tệp.</span></span>
          </a>
        </section>
      </div>

      <section>
        <h3 className="font-extrabold text-slate-800 mb-3">Bốn mức trình độ</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MUC.map((m) => (
            <div key={m.m} className={`bg-white rounded-2xl border-2 ${MAU_MUC[m.m].vien} p-4`}>
              <div className="flex items-center gap-2"><span className={`w-9 h-9 rounded-xl ${MAU_MUC[m.m].nen} text-white font-extrabold flex items-center justify-center`}>{m.m}</span><p className="font-extrabold text-slate-800">{m.ngan}</p></div>
              <p className="mt-2 text-[13px] text-slate-600 leading-relaxed">{m.moTa}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-slate-500 flex gap-2"><Info className="w-4 h-4 shrink-0 mt-0.5" /><span>
          Xếp mức theo nguyên tắc <b>tích lũy</b>: đạt Mức k khi làm đúng từ 60% số câu trở lên ở mọi mức từ 1 đến k. Làm đúng câu khó nhưng hổng kiến thức nền thì chưa được xếp mức cao.</span>
        </p>
      </section>

      <section>
        <h3 className="font-extrabold text-slate-800 mb-3">Nội dung kiểm tra</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {LINH_VUC.map((lv) => {
            const Ic = ICON_LV[lv.id];
            return (
              <div key={lv.id} className="bg-white rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  <span className={`shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br ${MAU_LV[lv.id].tile} text-white flex items-center justify-center`}><Ic className="w-5 h-5" /></span>
                  <p className="font-extrabold text-slate-800 text-sm leading-tight">{lv.ten}</p>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {CHU_DE.filter((c) => c.lv === lv.id).map((c) => (
                    <li key={c.id} className="text-[13px] text-slate-600 flex justify-between gap-2">
                      <span>{c.ten}</span>
                      <span className="shrink-0 text-[11px] text-slate-400">{tke[c.id]?.tong || 0} câu</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function QuyChe({ tk, dangDo, onQuay, onBatDau }) {
  const d = LOAI_DE[0];
  const vao = () => { if (!dangDo || window.confirm('Đang có một bài làm dở. Bắt đầu đề mới thì bài cũ sẽ mất. Tiếp tục?')) onBatDau(); };
  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <h2 className="font-extrabold text-slate-800 text-xl flex items-center gap-2"><Clock className="w-5 h-5 text-blue-700" />Trước khi vào bài</h2>
      <p className="mt-1 text-sm text-slate-500">Người làm bài: <b className="text-slate-700">{tk.hoTen}</b> · {tk.chucVu} · {tk.donVi}</p>
      <div id="kt-thong-tin-de" className="mt-5 grid grid-cols-3 gap-3 text-center">
        {[[`${d.soCau} câu`, `${CHU_DE.length} chủ đề`], [`${d.phut} phút`, 'hết giờ tự nộp'], ['4 mức', `mỗi mức ${d.soCau / 4} câu`]].map(([a, b]) => (
          <div key={a} className="p-4 rounded-xl border-2 border-red-100 bg-red-50"><p className="text-xl sm:text-2xl font-extrabold text-red-700">{a}</p><p className="text-[12px] sm:text-[13px] text-slate-500">{b}</p></div>
        ))}
      </div>
      <ul className="mt-6 space-y-2 text-sm text-slate-600 list-disc pl-5">
        <li>Mỗi câu có 4 phương án, chỉ <b>một</b> phương án đúng; câu bỏ trống không có điểm, không bị trừ điểm.</li>
        <li>Đồng hồ chạy ngay khi vào bài; tải lại trang không dừng giờ. <b>Hết giờ, hệ thống tự nộp bài.</b></li>
        <li>Câu xếp từ dễ đến khó; được quay lại sửa đáp án, đánh dấu câu để xem lại trước khi nộp.</li>
        <li>Tự làm bài, không tra cứu, không hỏi AI. Số lần rời khỏi trang bài làm được ghi nhận kèm kết quả.</li>
        <li>Phím tắt: <b>A/B/C/D</b> hoặc <b>1–4</b> để chọn, <b>←/→</b> để chuyển câu.</li>
        <li>Kết quả lưu vào tài khoản của anh/chị; Quản trị xem được để tổng hợp nhu cầu bồi dưỡng của cơ quan.</li>
      </ul>
      <div className="mt-6 flex gap-3 flex-wrap">
        <button onClick={onQuay} className="px-4 py-3 rounded-xl border border-slate-300 text-slate-600 text-sm font-semibold">← Quay lại</button>
        <button id="kt-vao-bai" onClick={vao} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold">Vào làm bài <ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function LamBai({ nh, bai, setBai, luuNhap, onNop }) {
  const de = useMemo(() => taoDe(nh, bai.loai, bai.hat, bai.nhom), [nh, bai.loai, bai.hat, bai.nhom]);
  const tra = useMemo(() => new Map(nh.map((c) => [c.id, c])), [nh]);
  const N = de.cau.length;
  const [bay, setBay] = useState(Date.now());
  const [xacNhan, setXacNhan] = useState(false);
  const daNop = useRef(false);
  const baiRef = useRef(bai);
  baiRef.current = bai;

  const capNhat = useCallback((f) => {
    setBai((b) => { const m = f(b); luuNhap(m); return m; });
  }, [setBai, luuNhap]);

  const conLai = Math.max(0, de.giay - (bay - bai.batDau) / 1000);
  const nopNgay = useCallback(() => { if (daNop.current) return; daNop.current = true; onNop(baiRef.current); }, [onNop]);

  useEffect(() => { const t = setInterval(() => setBay(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (conLai <= 0) nopNgay(); }, [conLai, nopNgay]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'hidden') capNhat((b) => ({ ...b, roiTrang: (b.roiTrang || 0) + 1 })); };
    const onUnload = (e) => { if (!daNop.current) { e.preventDefault(); e.returnValue = ''; } };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onUnload);
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('beforeunload', onUnload); };
  }, [capNhat]);

  const idx = Math.min(bai.idx || 0, N - 1);
  const cau = de.cau[idx];
  const goc = tra.get(cau.id);
  const chon = bai.traLoi[cau.id];
  const daTra = Object.keys(bai.traLoi).length;
  const danhDau = new Set(bai.danhDau || []);
  const di = (i) => capNhat((b) => ({ ...b, idx: Math.max(0, Math.min(N - 1, i)) }));
  const chonPA = (iGoc) => capNhat((b) => ({ ...b, traLoi: { ...b.traLoi, [cau.id]: iGoc } }));
  const doiDanhDau = () => capNhat((b) => {
    const s = new Set(b.danhDau || []); s.has(cau.id) ? s.delete(cau.id) : s.add(cau.id);
    return { ...b, danhDau: [...s] };
  });

  useEffect(() => {
    const onKey = (e) => {
      if (xacNhan || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const vt = ['A', 'B', 'C', 'D'].indexOf(k) >= 0 ? ['A', 'B', 'C', 'D'].indexOf(k) : ['1', '2', '3', '4'].indexOf(k);
      if (vt >= 0) { chonPA(cau.thuTu[vt]); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { di(idx + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { di(idx - 1); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const sapHet = conLai <= 300;
  const m = mucCua(cau.m);
  const cd = chuDeCua(cau.cd);
  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-5">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 -mx-4 sm:mx-0 px-4 sm:px-5 py-3 bg-white/95 backdrop-blur border-b sm:border sm:rounded-2xl border-slate-200 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-sm text-slate-600"><b className="text-slate-800">{bai.tt.hoTen}</b> · {loaiDeCua(bai.loai).ten} · đã trả lời <b id="kt-da-tra">{daTra}</b>/{N}</div>
          <div id="kt-dong-ho" className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-extrabold tabular-nums ${sapHet ? 'bg-rose-600 text-white animate-pulse' : 'bg-blue-50 text-blue-800'}`}>
            <Timer className="w-4 h-4" />{phutGiay(conLai)}
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden"><div className="h-full bg-blue-600 transition-all" style={{ width: `${pct(daTra, N)}%` }} /></div>

        <article className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-extrabold text-blue-800">Câu {idx + 1}/{N}</span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${MAU_MUC[cau.m].chip}`}>{m.ten}</span>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${MAU_LV[cd?.lv]?.chip || ''}`}>{cd?.ten}</span>
            <span className="text-[11px] text-slate-400 ml-auto">Gợi ý {m.giay} giây</span>
          </div>
          <h2 id="kt-cau-hoi" className="mt-4 text-[17px] sm:text-lg font-bold text-slate-800 leading-relaxed whitespace-pre-line">{goc.q}</h2>
          <div className="mt-5 space-y-2.5">
            {cau.thuTu.map((iGoc, vt) => {
              const dc = chon === iGoc;
              return (
                <button key={vt} data-pa={vt} onClick={() => chonPA(iGoc)}
                  className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border-2 transition-colors ${dc ? 'border-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'}`}>
                  <span className={`shrink-0 w-8 h-8 rounded-lg font-extrabold flex items-center justify-center ${dc ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{CHU[vt]}</span>
                  <span className="text-[15px] text-slate-700 leading-relaxed pt-1">{goc.a[iGoc]}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex items-center justify-between gap-2 flex-wrap">
            <button onClick={() => di(idx - 1)} disabled={idx === 0} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-sm font-semibold disabled:opacity-40"><ChevronLeft className="w-4 h-4" />Câu trước</button>
            <button onClick={doiDanhDau} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold ${danhDau.has(cau.id) ? 'bg-amber-100 border-amber-300 text-amber-800' : 'border-slate-300 text-slate-600'}`}>
              <Flag className="w-4 h-4" />{danhDau.has(cau.id) ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</button>
            {idx < N - 1
              ? <button id="kt-tiep" onClick={() => di(idx + 1)} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-bold">Câu tiếp<ChevronRight className="w-4 h-4" /></button>
              : <button onClick={() => setXacNhan(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold"><Send className="w-4 h-4" />Nộp bài</button>}
          </div>
        </article>
      </div>

      <aside className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 lg:sticky lg:top-4">
          <p className="font-bold text-slate-700 text-sm">Bảng câu hỏi</p>
          <div className="mt-3 grid grid-cols-8 lg:grid-cols-6 gap-1.5">
            {de.cau.map((c, i) => {
              const co = bai.traLoi[c.id] !== undefined;
              const dd = danhDau.has(c.id);
              return (
                <button key={c.id} onClick={() => di(i)} title={`Câu ${i + 1} · ${mucCua(c.m).ngan}`}
                  className={`relative h-8 rounded-lg text-[12px] font-bold border ${i === idx ? 'ring-2 ring-blue-500 ring-offset-1' : ''} ${co ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300'}`}>
                  {i + 1}{dd && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white" />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-600" />Đã trả lời</span>
            <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded border border-slate-300" />Chưa trả lời</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" />Đánh dấu</span>
          </div>
          <button id="kt-nop" onClick={() => setXacNhan(true)} className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"><Send className="w-4 h-4" />Nộp bài</button>
        </div>
      </aside>

      {xacNhan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <p className="font-extrabold text-slate-800 text-lg">Nộp bài?</p>
            <p className="mt-2 text-sm text-slate-600">Đã trả lời <b>{daTra}/{N}</b> câu{N - daTra > 0 && <>, còn <b className="text-rose-600">{N - daTra} câu bỏ trống</b></>}{danhDau.size > 0 && <>, {danhDau.size} câu đang đánh dấu xem lại</>}. Sau khi nộp không sửa được nữa.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setXacNhan(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-sm font-semibold">Làm tiếp</button>
              <button id="kt-xac-nhan-nop" onClick={nopNgay} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold">Nộp bài</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function ThanhTyLe({ dung, tong, mau = 'bg-blue-600', nguong }) {
  const p = pct(dung, tong);
  return (
    <div className="relative h-2.5 rounded-full bg-slate-100 overflow-hidden">
      <div className={`h-full ${mau}`} style={{ width: `${p}%` }} />
      {nguong !== undefined && <div className="absolute top-0 bottom-0 w-0.5 bg-slate-700/60" style={{ left: `${nguong}%` }} />}
    </div>
  );
}

function KetQua({ nh, ketQua, onGuiLai, onLamLai, onVe }) {
  const { kq, luu, loi, bai, de, guiLai } = ketQua;
  const [xemLai, setXemLai] = useState(false);
  const [chiSai, setChiSai] = useState(false);
  const m = mucCua(kq.muc);
  const mau = MAU_MUC[kq.muc];
  const yeu = chuDeYeu(kq);
  const manh = chuDeManh(kq);
  const tiep = kq.muc < 4 ? mucCua(kq.muc + 1) : null;
  const tra = useMemo(() => new Map(nh.map((c) => [c.id, c])), [nh]);

  return (
    <div className="space-y-5">
      <div className={`p-3 rounded-xl border text-sm flex gap-2 items-start print:hidden ${luu ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
        {luu ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />}
        <span id="kt-trang-thai-luu">{luu ? 'Đã lưu kết quả vào tài khoản của anh/chị trên máy chủ.' : `Kết quả CHƯA được lưu lên máy chủ: ${loi}`}</span>
        {guiLai && <button id="kt-gui-lai" onClick={onGuiLai} className="ml-auto shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500 text-white font-bold"><Save className="w-3.5 h-3.5" />Lưu lại</button>}
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Phiếu kết quả kiểm tra trình độ tin học, chuyển đổi số, AI</p>
            <p className="mt-0.5 font-extrabold text-slate-800">{bai.tt.hoTen} <span className="font-normal text-slate-500">· {bai.tt.chucVu} · {bai.tt.donVi}</span></p>
          </div>
          <p className="text-[12px] text-slate-500">{loaiDeCua(bai.loai).ten} {kq.tongCau} câu · làm trong {phutGiay(bai.lamTrong)} / {phutGiay(de.giay)} · {ngayGio(new Date(bai.batDau + bai.lamTrong * 1000).toISOString())}</p>
        </div>
        <div className="grid md:grid-cols-[280px_1fr]">
          <div className={`p-6 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-slate-100`}>
            <Award className={`w-10 h-10 ${mau.chu}`} />
            <p className="mt-2 text-[12px] font-bold uppercase tracking-wider text-slate-400">Trình độ đạt</p>
            <p id="kt-muc" className={`text-5xl font-black ${mau.chu}`}>Mức {kq.muc}</p>
            <p className="font-extrabold text-slate-700">{m.ngan}</p>
            {kq.chuaVung && <p className="mt-2 text-[12px] px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200">Chưa đạt chuẩn Mức 1 — cần bồi dưỡng kiến thức nền</p>}
            <div className="mt-4 grid grid-cols-2 gap-4 w-full">
              <div><p className="text-2xl font-extrabold text-slate-800">{kq.diem}</p><p className="text-[11px] text-slate-400">điểm / 100</p></div>
              <div><p className="text-2xl font-extrabold text-slate-800">{kq.dung}/{kq.tongCau}</p><p className="text-[11px] text-slate-400">câu đúng</p></div>
            </div>
          </div>
          <div className="p-6 space-y-5">
            <div>
              <p className="font-bold text-slate-700 text-sm mb-2">Kết quả theo mức độ câu hỏi <span className="font-normal text-slate-400">(vạch đứng = chuẩn đạt 60%)</span></p>
              <div className="space-y-2">
                {MUC.map((x) => {
                  const r = kq.theoMuc[x.m];
                  const dat = r.tong && r.dung >= nguongDat(r.tong);
                  return (
                    <div key={x.m} className="grid grid-cols-[110px_1fr_90px] gap-3 items-center">
                      <span className="text-[13px] text-slate-600">{x.ten.replace(' — ', ' · ')}</span>
                      <ThanhTyLe dung={r.dung} tong={r.tong} mau={MAU_MUC[x.m].nen} nguong={60} />
                      <span className={`text-[12px] font-bold ${dat ? 'text-emerald-700' : 'text-rose-600'}`}>{r.dung}/{r.tong} {dat ? '✓ đạt' : '✗ chưa'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {LINH_VUC.map((lv) => {
                const x = kq.linhVuc[lv.id]; const Ic = ICON_LV[lv.id];
                return (
                  <div key={lv.id} className="p-3 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2"><span className={`w-8 h-8 rounded-lg bg-gradient-to-br ${MAU_LV[lv.id].tile} text-white flex items-center justify-center`}><Ic className="w-4 h-4" /></span><p className="font-bold text-slate-700 text-[13px] leading-tight">{lv.ten}</p></div>
                    <p className="mt-2 text-[13px] text-slate-600">Đúng <b>{x.dung}/{x.tong}</b> ({pct(x.dung, x.tong)}%)</p>
                    <ThanhTyLe dung={x.dung} tong={x.tong} mau={MAU_LV[lv.id].bar} />
                    <p className={`mt-1.5 text-[12px] font-bold ${MAU_MUC[x.muc].chu}`}>Lĩnh vực: Mức {x.muc}{x.chuaVung ? ' (chưa vững)' : ''}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="font-extrabold text-slate-800 mb-3">Kết quả theo {CHU_DE.length} chủ đề</p>
          <div className="space-y-2">
            {CHU_DE.map((c) => {
              const x = kq.theoCD[c.id];
              if (!x?.tong) return null;
              return (
                <div key={c.id} className="grid grid-cols-[1fr_120px_40px] gap-3 items-center">
                  <span className="text-[13px] text-slate-600 truncate" title={c.ten}><b className="text-slate-400 mr-1">{c.id}</b>{c.ten}</span>
                  <ThanhTyLe dung={x.dung} tong={x.tong} mau={MAU_LV[c.lv].bar} />
                  <span className="text-[12px] font-bold text-slate-600 text-right">{x.dung}/{x.tong}</span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <p className="font-extrabold text-slate-800">Nhận xét và định hướng bồi dưỡng</p>
            <p className="mt-2 text-[13px] text-slate-600 leading-relaxed"><b>{m.ten}:</b> {m.moTa}</p>
            <p className="mt-2 text-[13px] text-slate-600 leading-relaxed"><b>Định hướng:</b> {kq.chuaVung ? mucCua(1).dinhHuong : (tiep ? tiep.dinhHuong : m.dinhHuong)}</p>
            {tiep && !kq.chuaVung && <p className="mt-2 text-[12px] text-slate-500">Để đạt {tiep.ten}: làm đúng từ 60% số câu mức {tiep.m} trở lên (bài này: {kq.theoMuc[tiep.m].dung}/{kq.theoMuc[tiep.m].tong}, cần {nguongDat(kq.theoMuc[tiep.m].tong)}).</p>}
          </div>
          {manh.length > 0 && <div><p className="text-[13px] font-bold text-emerald-700">Điểm mạnh (đúng tất cả)</p><ul className="mt-1 text-[13px] text-slate-600 list-disc pl-5">{manh.map((c) => <li key={c.id}>{c.ten}</li>)}</ul></div>}
          {yeu.length > 0 && <div><p className="text-[13px] font-bold text-rose-700">Cần ưu tiên bồi dưỡng (đúng dưới 50%)</p><ul className="mt-1 text-[13px] text-slate-600 list-disc pl-5">{yeu.map((c) => <li key={c.id}>{c.ten}</li>)}</ul></div>}
        </section>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <button onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-bold"><Printer className="w-4 h-4" />In / lưu phiếu kết quả (PDF)</button>
        <button id="kt-xem-lai" onClick={() => setXemLai((v) => !v)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"><Eye className="w-4 h-4" />{xemLai ? 'Ẩn bài làm' : 'Xem lại bài làm và đáp án'}</button>
        <button onClick={onLamLai} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"><RotateCcw className="w-4 h-4" />Thi đề khác</button>
        <button id="kt-ve-chinh" onClick={onVe} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"><ClipboardCheck className="w-4 h-4" />Về trang chính</button>
      </div>

      {xemLai && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 print:hidden">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <p className="font-extrabold text-slate-800">Bài làm và đáp án</p>
            <label className="text-[13px] text-slate-600 inline-flex items-center gap-2"><input type="checkbox" checked={chiSai} onChange={(e) => setChiSai(e.target.checked)} />Chỉ hiện câu sai hoặc bỏ trống</label>
          </div>
          <ol className="space-y-3">
            {de.cau.map((c, i) => {
              const g = tra.get(c.id); const ct = kq.chiTiet.find((x) => x.id === c.id);
              if (chiSai && ct?.ok) return null;
              return (
                <li key={c.id} className={`p-4 rounded-xl border ${ct?.ok ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'}`}>
                  <p className="text-[13px] font-bold text-slate-500">Câu {i + 1} · {mucCua(c.m).ngan} · {chuDeCua(c.cd)?.ten} {ct?.ok ? <CheckCircle2 className="inline w-4 h-4 text-emerald-600" /> : <XCircle className="inline w-4 h-4 text-rose-600" />}</p>
                  <p className="mt-1 font-semibold text-slate-800 whitespace-pre-line">{g.q}</p>
                  <ul className="mt-2 space-y-1">
                    {c.thuTu.map((iGoc, vt) => (
                      <li key={vt} className={`text-[13px] px-2 py-1 rounded ${iGoc === 0 ? 'bg-emerald-100 text-emerald-900 font-semibold' : ct?.chon === iGoc ? 'bg-rose-100 text-rose-800 line-through' : 'text-slate-600'}`}>
                        {CHU[vt]}. {g.a[iGoc]}{iGoc === 0 ? ' ✓' : ''}{ct?.chon === iGoc && iGoc !== 0 ? ' (anh/chị chọn)' : ''}
                      </li>
                    ))}
                  </ul>
                  {ct?.chon === null && <p className="mt-1 text-[12px] text-rose-600">Bỏ trống</p>}
                  <p className="mt-2 text-[13px] text-slate-600"><b>Giải thích:</b> {g.g}</p>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
/** Kết quả của CHÍNH người đang đăng nhập (ai cũng có), tính từ lịch sử bài làm trên máy chủ. */
function KetQuaCuaToi({ tk, lichSu, onVaoDe }) {
  const ds = useMemo(() => (lichSu.ds || []).filter((b) => b.kq), [lichSu.ds]);   // mới → cũ
  const th = useMemo(() => tongHop(ds), [ds]);
  if (lichSu.ds === null) return <div className="py-24 text-center text-slate-400 text-sm">Đang tải kết quả…</div>;
  if (!ds.length) return (
    <div id="kt-ca-nhan" className="max-w-xl mx-auto mt-10 p-8 bg-white rounded-2xl border border-slate-200 text-center">
      <UserRound className="w-10 h-10 mx-auto text-slate-400" />
      <p className="mt-3 font-bold text-slate-700">{lichSu.loi ? 'Chưa tải được kết quả' : 'Anh/chị chưa có bài thi nào'}</p>
      <p className="mt-1 text-sm text-slate-500">{lichSu.loi || 'Làm một bài để biết mức trình độ và chủ đề cần học thêm.'}</p>
      {!lichSu.loi && <button onClick={onVaoDe} className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 text-white font-bold"><PlayCircle className="w-5 h-5" />Vào thi thử</button>}
    </div>
  );
  const moi = ds[0];
  const cao = ds.reduce((a, b) => (b.kq.muc > a.kq.muc || (b.kq.muc === a.kq.muc && b.kq.diem > a.kq.diem) ? b : a));
  const chenh = ds[1] ? Math.round((moi.kq.diem - ds[1].kq.diem) * 10) / 10 : null;
  const tenMuc = (kq) => (kq.chuaVung ? 'Chưa đạt Mức 1' : `Mức ${kq.muc}`);
  const yeu = CHU_DE.map((c) => ({ c, ...th.theoCD[c.id] })).filter((x) => x.tong >= 2 && x.dung / x.tong < 0.6)
    .sort((a, b) => a.dung / a.tong - b.dung / b.tong).slice(0, 5);
  const gan = ds.slice(0, 12).reverse();
  return (
    <div id="kt-ca-nhan" className="space-y-5">
      <div><h2 className="font-extrabold text-slate-800 text-xl">Kết quả của tôi</h2>
        <p className="text-[13px] text-slate-500">{tk.hoTen}{tk.chucVu ? ` · ${tk.chucVu}` : ''}{tk.donVi ? ` · ${tk.donVi}` : ''}</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Bài mới nhất', tenMuc(moi.kq), `${moi.kq.diem} điểm${chenh === null ? '' : chenh === 0 ? ', bằng bài trước' : `, ${chenh > 0 ? 'tăng' : 'giảm'} ${Math.abs(chenh)} so với bài trước`}`, MAU_MUC[moi.kq.muc].chu],
          ['Cao nhất', tenMuc(cao.kq), `${cao.kq.dung}/${cao.kq.tongCau} câu đúng`, MAU_MUC[cao.kq.muc].chu],
          ['Số bài đã làm', ds.length, `gần nhất ${ngayGio(moi.nopLuc)}`, 'text-slate-800'],
          ['Điểm trung bình', th.diemTB, 'trên thang 100', 'text-slate-800']].map(([n, so, phu, mau]) => (
          <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4"><p className="text-[12px] text-slate-500">{n}</p><p className={`text-2xl font-extrabold ${mau}`}>{so}</p><p className="text-[12px] text-slate-500">{phu}</p></div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="font-extrabold text-slate-800">Điểm qua các lần thi</p>
          <p className="text-[12px] text-slate-500">{gan.length === ds.length ? 'Từ bài đầu tới bài mới nhất' : `${gan.length} bài gần nhất`}, màu theo mức đạt</p>
          <div className="mt-4 h-40 flex items-end gap-2">
            {gan.map((b) => (
              <div key={b.id} title={`${ngayGio(b.nopLuc)}: ${b.kq.diem} điểm, ${tenMuc(b.kq)}`} className="flex-1 max-w-[56px] h-full flex flex-col justify-end items-center gap-1">
                <span className="text-[11px] font-bold text-slate-600">{Math.round(b.kq.diem)}</span>
                <div className={`w-full rounded-t ${MAU_MUC[b.kq.muc].nen}`} style={{ height: `${Math.max(2, b.kq.diem * 0.75)}%` }} />
                <span className="text-[10px] text-slate-500">{ngayGio(b.nopLuc).slice(0, 5)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="font-extrabold text-slate-800 mb-3">Theo lĩnh vực (bài mới nhất)</p>
          <div className="space-y-3">
            {LINH_VUC.map((lv) => { const x = moi.kq.linhVuc?.[lv.id]; return x?.tong ? (
              <div key={lv.id}>
                <div className="flex justify-between gap-2 text-[13px]"><span className="text-slate-700">{lv.ten}</span><span className="shrink-0 font-bold text-slate-600">{x.dung}/{x.tong} · Mức {x.muc}{x.chuaVung ? ' (chưa vững)' : ''}</span></div>
                <div className="mt-1"><ThanhTyLe dung={x.dung} tong={x.tong} mau={MAU_LV[lv.id].bar} /></div>
              </div>) : null; })}
          </div>
        </section>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="font-extrabold text-slate-800">Tỷ lệ đúng theo {CHU_DE.length} chủ đề (tất cả các bài)</p>
        <p className="mt-1 mb-3 text-[13px] text-slate-600">{yeu.length ? <>Nên học thêm trước: <b>{yeu.map((x) => x.c.ten).join('; ')}</b>.</> : 'Chủ đề nào cũng đúng từ 60% trở lên.'}</p>
        <div className="grid md:grid-cols-2 gap-x-8 gap-y-2">
          {CHU_DE.map((c) => { const x = th.theoCD[c.id]; return x.tong ? (
            <div key={c.id} className="grid grid-cols-[1fr_100px_44px] sm:grid-cols-[1fr_140px_44px] gap-3 items-center">
              <span className="text-[13px] text-slate-600 truncate" title={c.ten}><b className="text-slate-400 mr-1">{c.id}</b>{c.ten}</span>
              <ThanhTyLe dung={x.dung} tong={x.tong} mau={MAU_LV[c.lv].bar} nguong={60} />
              <span className="text-[12px] font-bold text-slate-600 text-right">{pct(x.dung, x.tong)}%</span>
            </div>) : null; })}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="font-extrabold text-slate-800 mb-2">Các bài đã làm</p>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead><tr className="text-left text-slate-500 border-b border-slate-200"><th className="py-2 pr-3">Nộp lúc</th><th className="pr-3">Đề</th><th className="pr-3">Mức</th><th className="pr-3 text-right">Đúng</th><th className="pr-3 text-right">Điểm</th><th className="text-right">Thời gian làm</th></tr></thead>
            <tbody>{ds.map((b) => (
              <tr key={b.id} className="border-b border-slate-100 whitespace-nowrap">
                <td className="py-2 pr-3 text-slate-600">{ngayGio(b.nopLuc)}</td>
                <td className="pr-3">{loaiDeCua(b.loai).ten}{b.nguon === 'game' ? ' (game)' : ''}</td>
                <td className="pr-3"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${MAU_MUC[b.kq.muc].chip}`}>{tenMuc(b.kq)}</span></td>
                <td className="pr-3 text-right">{b.kq.dung}/{b.kq.tongCau}</td><td className="pr-3 text-right font-bold">{b.kq.diem}</td>
                <td className="text-right text-slate-600">{b.giayLam ? phutGiay(b.giayLam) : ''}</td>
              </tr>))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function ThongKe() {
  const [ds, setDs] = useState(null);
  const [loi, setLoi] = useState('');
  const [tim, setTim] = useState('');
  const [locMuc, setLocMuc] = useState('');
  const [locDV, setLocDV] = useState('');
  const [locDe, setLocDe] = useState('');
  const [moiNguoi, setMoiNguoi] = useState(true);

  const tai = useCallback(async () => { setDs(null); const r = await layDanhSach(); setDs(r.ds); setLoi(r.loi); }, []);
  useEffect(() => { tai(); }, [tai]);

  const loc = useMemo(() => {
    let a = ds || [];
    if (locDe) a = a.filter((b) => b.loai === locDe);
    if (moiNguoi) {  // bài MỚI NHẤT của mỗi người (ds đã xếp mới → cũ); bài cũ trước khi có tài khoản nhận theo họ tên
      const thay = new Set();
      a = a.filter((b) => { const k = b.u || b.tt?.hoTen; return thay.has(k) ? false : (thay.add(k), true); });
    }
    const t = tim.trim().toLowerCase();
    return a.filter((b) => (!locMuc || String(b.kq?.muc) === locMuc) && (!locDV || b.tt?.donVi === locDV)
      && (!t || `${b.tt?.hoTen} ${b.u || ''} ${b.tt?.chucVu}`.toLowerCase().includes(t)));
  }, [ds, tim, locMuc, locDV, locDe, moiNguoi]);
  const th = useMemo(() => tongHop(loc), [loc]);
  const dsDV = useMemo(() => [...new Set((ds || []).map((b) => b.tt?.donVi).filter(Boolean))].sort(), [ds]);

  const xuat = async () => {
    const XLSX = await import('xlsx');
    const aoa = [
      ['KẾT QUẢ KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI'],
      [`Xuất ngày ${ngayGio(new Date().toISOString())} · ${loc.length} bài`],
      [],
      ['TT', 'Nộp lúc', 'Họ và tên', 'Tên đăng nhập', 'Chức vụ', 'Đơn vị', 'Đề', 'Số câu', 'Đúng', 'Điểm/100', 'Mức', 'Chưa vững Mức 1',
        ...LINH_VUC.map((l) => l.ngan), ...CHU_DE.map((c) => c.id), 'Thời gian làm (phút)', 'Rời trang (lần)', 'Quá giờ'],
      ...loc.map((b, i) => [
        i + 1, ngayGio(b.nopLuc), b.tt?.hoTen, b.u || '', b.tt?.chucVu, b.tt?.donVi, loaiDeCua(b.loai).ten, b.kq?.tongCau, b.kq?.dung,
        b.kq?.diem, b.kq?.muc, b.kq?.chuaVung ? 'x' : '',
        ...LINH_VUC.map((l) => `Mức ${b.kq?.linhVuc?.[l.id]?.muc ?? ''}`),
        ...CHU_DE.map((c) => { const x = b.kq?.theoCD?.[c.id]; return x?.tong ? `${x.dung}/${x.tong}` : ''; }),
        b.giayLam ? Math.round(b.giayLam / 6) / 10 : '', b.roiTrang || 0, b.quaGio ? 'x' : '',
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [5, 16, 24, 13, 20, 28, 12, 7, 6, 8, 6, 8, ...LINH_VUC.map(() => 11), ...CHU_DE.map(() => 6), 10, 9, 7].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ket qua');
    XLSX.writeFile(wb, `ket-qua-kiem-tra-ky-nang-so-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  if (ds === null) return <div className="py-24 text-center text-slate-400 text-sm">Đang tải kết quả…</div>;
  return (
    <div className="space-y-5">
      {loi && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">{loi}</div>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[12px] text-slate-500">Số bài {moiNguoi ? '(mỗi người bài mới nhất)' : ''}</p>
          <p className="text-3xl font-extrabold text-slate-800">{th.soBai}</p>
          <p className="text-[12px] text-slate-500">Điểm trung bình <b>{th.diemTB}</b>/100</p>
        </div>
        {MUC.map((m) => (
          <div key={m.m} className={`bg-white rounded-2xl border-2 ${MAU_MUC[m.m].vien} p-4`}>
            <p className={`text-[12px] font-bold ${MAU_MUC[m.m].chu}`}>{m.ten}</p>
            <p className="text-3xl font-extrabold text-slate-800">{th.theoMuc[m.m]}</p>
            <p className="text-[12px] text-slate-500">{pct(th.theoMuc[m.m], th.soBai)}%</p>
          </div>
        ))}
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <p className="font-extrabold text-slate-800 mb-3">Tỷ lệ trả lời đúng theo chủ đề — chủ đề thấp là ưu tiên bồi dưỡng chung</p>
        <div className="grid md:grid-cols-2 gap-x-8 gap-y-2">
          {CHU_DE.map((c) => { const x = th.theoCD[c.id]; return (
            <div key={c.id} className="grid grid-cols-[1fr_140px_44px] gap-3 items-center">
              <span className="text-[13px] text-slate-600 truncate" title={c.ten}><b className="text-slate-400 mr-1">{c.id}</b>{c.ten}</span>
              <ThanhTyLe dung={x.dung} tong={x.tong} mau={MAU_LV[c.lv].bar} />
              <span className="text-[12px] font-bold text-slate-600 text-right">{pct(x.dung, x.tong)}%</span>
            </div>); })}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <div className="relative"><Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" /><input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm họ tên, tên đăng nhập…" className="pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
          <select value={locMuc} onChange={(e) => setLocMuc(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="">Mọi mức</option>{MUC.map((m) => <option key={m.m} value={m.m}>{m.ten}</option>)}</select>
          <select value={locDV} onChange={(e) => setLocDV(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm max-w-[240px]"><option value="">Mọi đơn vị</option>{dsDV.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          <select value={locDe} onChange={(e) => setLocDe(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="">Mọi loại đề</option>{[...LOAI_DE, ...LOAI_DE_CU].map((d) => <option key={d.id} value={d.id}>{d.ten}</option>)}</select>
          <label className="text-[13px] text-slate-600 inline-flex items-center gap-1.5"><input type="checkbox" checked={moiNguoi} onChange={(e) => setMoiNguoi(e.target.checked)} />Mỗi người chỉ lấy bài mới nhất</label>
          <div className="ml-auto flex gap-2">
            <button onClick={tai} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-sm"><RotateCcw className="w-4 h-4" />Tải lại</button>
            <button onClick={xuat} disabled={!loc.length} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-40"><Download className="w-4 h-4" />Xuất Excel</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead><tr className="text-left text-slate-500 border-b border-slate-200">
              <th className="py-2 pr-3">Nộp lúc</th><th className="pr-3">Họ và tên</th><th className="pr-3">Tài khoản</th><th className="pr-3">Chức vụ</th><th className="pr-3">Đơn vị</th><th className="pr-3">Đề</th><th className="pr-3 text-right">Điểm</th><th className="pr-3">Mức</th><th className="pr-3">{LINH_VUC.map((l) => l.id).join(' · ')}</th><th>Ghi nhận</th>
            </tr></thead>
            <tbody>
              {loc.map((b) => (
                <tr key={b.id} className="border-b border-slate-100">
                  <td className="py-2 pr-3 whitespace-nowrap text-slate-500">{ngayGio(b.nopLuc)}</td>
                  <td className="pr-3 font-semibold text-slate-800">{b.tt?.hoTen}</td>
                  <td className="pr-3 whitespace-nowrap">{b.u || '—'}</td>
                  <td className="pr-3">{b.tt?.chucVu}</td>
                  <td className="pr-3">{b.tt?.donVi}</td>
                  <td className="pr-3 whitespace-nowrap">{loaiDeCua(b.loai).ten}{b.nguon === 'game' ? ' (game)' : ''}</td>
                  <td className="pr-3 text-right font-bold">{b.kq?.diem}</td>
                  <td className="pr-3"><span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${MAU_MUC[b.kq?.muc]?.chip || ''}`}>Mức {b.kq?.muc}</span>{b.kq?.chuaVung && <span className="ml-1 text-rose-600 text-[11px]">chưa vững</span>}</td>
                  <td className="pr-3 whitespace-nowrap">{LINH_VUC.map((l) => b.kq?.linhVuc?.[l.id]?.muc ?? '–').join(' · ')}</td>
                  <td className="text-[12px] text-slate-500">{[b.roiTrang ? `rời trang ${b.roiTrang} lần` : '', b.quaGio ? 'quá giờ' : ''].filter(Boolean).join(', ')}</td>
                </tr>
              ))}
              {!loc.length && <tr><td colSpan={10} className="py-8 text-center text-slate-400">Chưa có bài làm nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Trong ngân hàng, đáp án đúng luôn đứng ĐẦU nên phải xáo phương án, không thì vẫn lộ dù bỏ tô màu.
function phuongAnXao(c) {
  const rnd = rngTuHat(`xem:${c.id}`);
  return c.a.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(([, x]) => x);
}

function NganHang({ nh }) {
  const tk = useMemo(() => thongKeNganHang(nh), [nh]);
  const [cd, setCd] = useState('');
  const [muc, setMuc] = useState('');
  const [tim, setTim] = useState('');
  const [trang, setTrang] = useState(0);
  const CO = 25;
  const loc = useMemo(() => {
    const t = tim.trim().toLowerCase();
    return nh.filter((c) => (!cd || c.cd === cd) && (!muc || String(c.m) === muc) && (!t || `${c.id} ${c.q} ${c.a.join(' ')}`.toLowerCase().includes(t)));
  }, [nh, cd, muc, tim]);
  useEffect(() => setTrang(0), [cd, muc, tim]);
  const soTrang = Math.max(1, Math.ceil(loc.length / CO));

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-slate-200 p-5 overflow-x-auto">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <p className="font-extrabold text-slate-800">Cơ cấu ngân hàng: {nh.length.toLocaleString('vi-VN')} câu hỏi</p>
          <a id="kt-tai-bo" href={TEP_BO_CAU_HOI} download className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold"><Download className="w-4 h-4" />Tải Bộ câu hỏi (Word)</a>
        </div>
        <table className="text-[13px] w-full">
          <thead><tr className="text-slate-500 border-b border-slate-200"><th className="text-left py-2">Chủ đề</th>{MUC.map((m) => <th key={m.m} className="px-3">Mức {m.m}</th>)}<th className="px-3">Cộng</th></tr></thead>
          <tbody>
            {CHU_DE.map((c) => (
              <tr key={c.id} className="border-b border-slate-100">
                <td className="py-1.5"><b className="text-slate-400 mr-1">{c.id}</b>{c.ten}</td>
                {MUC.map((m) => <td key={m.m} className="text-center px-3">{tk[c.id][m.m]}</td>)}
                <td className="text-center px-3 font-bold">{tk[c.id].tong}</td>
              </tr>
            ))}
            <tr className="font-bold"><td className="py-1.5">Cộng</td>{MUC.map((m) => <td key={m.m} className="text-center px-3">{nh.filter((c) => c.m === m.m).length}</td>)}<td className="text-center px-3">{nh.length}</td></tr>
          </tbody>
        </table>
        <p className="mt-3 text-[12px] text-slate-500 flex gap-1.5"><AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />Ngân hàng câu hỏi nằm trong mã của trang (chấm điểm chạy được cả khi mất mạng) nên người rành kỹ thuật có thể dò được đáp án. Bài kiểm tra phục vụ TỰ ĐÁNH GIÁ và lập kế hoạch bồi dưỡng; nếu dùng làm sát hạch chính thức thì cần tổ chức làm bài tập trung có giám sát.</p>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 flex-wrap mb-3">
          <select value={cd} onChange={(e) => setCd(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="">Mọi chủ đề</option>{CHU_DE.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.ten}</option>)}</select>
          <select value={muc} onChange={(e) => setMuc(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm"><option value="">Mọi mức</option>{MUC.map((m) => <option key={m.m} value={m.m}>{m.ten}</option>)}</select>
          <div className="relative flex-1 min-w-[200px]"><Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" /><input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm trong câu hỏi, phương án…" className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
          <span className="text-[13px] text-slate-500">{loc.length} câu</span>
        </div>
        <p className="mb-3 text-[13px] text-slate-500">Mục này chỉ hiện câu hỏi và các phương án (đã đảo thứ tự). Đáp án, giải thích xem ở phần cuối tệp Word.</p>
        <ol id="kt-ds-cau" className="space-y-3">
          {loc.slice(trang * CO, trang * CO + CO).map((c) => (
            <li key={c.id} className="p-4 rounded-xl border border-slate-200">
              <p className="text-[12px] text-slate-400 font-bold">{c.id} · {chuDeCua(c.cd)?.ten} · <span className={MAU_MUC[c.m].chu}>{mucCua(c.m).ten}</span></p>
              <p className="mt-1 font-semibold text-slate-800 whitespace-pre-line">{c.q}</p>
              <ul className="mt-2 space-y-1">{phuongAnXao(c).map((x) => <li key={x} className="text-[13px] px-2 py-1 text-slate-600">• {x}</li>)}</ul>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex items-center justify-center gap-2">
          <button onClick={() => setTrang((t) => Math.max(0, t - 1))} disabled={trang === 0} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-sm text-slate-600">Trang {trang + 1}/{soTrang}</span>
          <button onClick={() => setTrang((t) => Math.min(soTrang - 1, t + 1))} disabled={trang >= soTrang - 1} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </section>
    </div>
  );
}
