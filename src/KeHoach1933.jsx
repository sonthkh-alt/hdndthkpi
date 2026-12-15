import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home, ListChecks, LayoutDashboard, Users, FileText, Search, ChevronDown, ChevronRight, ChevronLeft,
  CheckCircle2, AlertTriangle, Clock, CalendarClock, Flag, Printer, Download, FileSpreadsheet, Save, LogIn, Info,
  Target, Milestone, Building2, UserRound,
} from 'lucide-react';
import {
  KE_HOACH, NHOM, KY, LANH_DAO_VP, VAI_TRO, NHIEM_VU, CHU_TRI, LO_TRINH, CHI_TIEU, CO_CHE, TRANG_THAI, LUU_Y,
  trangThaiCua, nhomHienThi, thongKe, demTheo, mocTrongKhoang, denHanToi, locNhiemVu, phanViec, mocTrongNam,
  baoCaoTuan, homNayVN, ngayVN, dauTuan, congNgay, trangThaiTen, MAX_GHI_CHU,
} from './lib/keHoach1933';
import { fetchKH, readKH, capNhatNhiemVu, luuDeNghi } from './lib/keHoach1933Store';
import { getSession, onAuthChange } from './lib/auth';

// ============================================================================
//  PHÂN HỆ "TRIỂN KHAI ĐỀ ÁN HĐND — KẾ HOẠCH 1933" (#/kh1933)
//  Theo dõi 50 nhiệm vụ của Kế hoạch số 1933/KH-TT (Thường trực HĐND tỉnh) triển khai
//  Nghị quyết số 98/NQ-HĐND. Bốn màn: Tổng quan · Danh mục nhiệm vụ · Phân công Văn phòng ·
//  Báo cáo tuần. Khách XEM; người đăng nhập CẬP NHẬT trạng thái từng nhiệm vụ.
// ============================================================================

const ldTen = (k) => (LANH_DAO_VP.find((x) => x.k === k) || {}).ten || '';
const thangVN = (iso) => { const [y, m] = iso.split('-'); return `Tháng ${Number(m)}/${y}`; };

// Màu theo NHÓM HIỂN THỊ (đã gộp quá hạn vào "chậm") — viết đủ tên lớp để Tailwind không loại bỏ.
const MAU = {
  xong: { nen: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', chu: 'text-emerald-700', ten: 'Hoàn thành' },
  dang: { nen: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700 border-sky-200', chu: 'text-sky-700', ten: 'Đang thực hiện' },
  cham: { nen: 'bg-rose-500', chip: 'bg-rose-50 text-rose-700 border-rose-200', chu: 'text-rose-700', ten: 'Chậm, quá hạn' },
  chua: { nen: 'bg-slate-300', chip: 'bg-slate-50 text-slate-600 border-slate-200', chu: 'text-slate-600', ten: 'Chưa triển khai' },
};
const THU_TU = ['xong', 'dang', 'cham', 'chua'];
const CT_MAU = {
  vp: 'bg-red-50 text-red-800 border-red-200',
  ban: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  bpc: 'bg-violet-50 text-violet-700 border-violet-200',
};
const VT_MAU = {
  ct: 'bg-red-700 text-white',
  th: 'bg-amber-500 text-white',
  ph: 'bg-slate-500 text-white',
};

function ChipTrangThai({ st }) {
  const n = nhomHienThi(st);
  const nhan = st.quaHan && st.t !== 'cham' ? 'Quá hạn' : trangThaiTen(st.t);
  return <span className={`shrink-0 text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${MAU[n].chip}`}>{nhan}</span>;
}

function ThanhTienDo({ tk, cao = 'h-3' }) {
  return (
    <div className={`w-full ${cao} rounded-full bg-slate-100 overflow-hidden flex`}>
      {THU_TU.map((k) => (tk[k] ? <div key={k} className={MAU[k].nen} style={{ width: `${(tk[k] / tk.tong) * 100}%` }} title={`${MAU[k].ten}: ${tk[k]}`} /> : null))}
    </div>
  );
}

function ChuThich() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
      {THU_TU.map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-sm ${MAU[k].nen}`} />{MAU[k].ten}</span>)}
    </div>
  );
}

const TABS = [
  { k: 'tongquan', ten: 'Tổng quan', icon: LayoutDashboard },
  { k: 'danhmuc', ten: 'Danh mục 50 nhiệm vụ', icon: ListChecks },
  { k: 'phancong', ten: 'Phân công Văn phòng', icon: Users },
  { k: 'baocao', ten: 'Báo cáo tuần', icon: FileText },
];

export default function KeHoach1933({ onHome }) {
  const [doc, setDoc] = useState(readKH);
  const [nguon, setNguon] = useState('');
  const [phien, setPhien] = useState(null);
  const [tab, setTab] = useState('tongquan');
  const [moSan, setMoSan] = useState(null);
  const [thongBao, setThongBao] = useState(null);
  const [dangLuu, setDangLuu] = useState(false);

  // Mốc "hôm nay" theo giờ Việt Nam; phép kiểm đặt window.__KH1933_HOM_NAY để thử các ngày khác.
  const homNay = (typeof window !== 'undefined' && window.__KH1933_HOM_NAY) || homNayVN();
  const coQuyenGhi = !!phien;
  const tenNguoi = phien?.user?.user_metadata?.full_name || (phien?.user?.email || '').split('@')[0] || '';

  const bao = useCallback((kieu, chu) => { setThongBao({ kieu, chu }); setTimeout(() => setThongBao(null), 5200); }, []);

  useEffect(() => {
    let alive = true;
    getSession().then((s) => { if (alive) setPhien(s || null); });
    const off = onAuthChange((s) => setPhien(s || null));
    fetchKH().then((r) => { if (alive) { setDoc(r.doc); setNguon(r.nguon); } });
    return () => { alive = false; off && off(); };
  }, []);

  const capNhat = async (nv, t, g) => {
    setDangLuu(true);
    const r = await capNhatNhiemVu(nv, { t, g }, tenNguoi);
    setDangLuu(false);
    if (r.ok) { setDoc(r.doc); bao('ok', `Đã cập nhật nhiệm vụ ${nv}: ${trangThaiTen(t)}.`); return true; }
    bao('loi', r.reason === 'khong-doc-duoc' ? 'Không đọc được dữ liệu trên máy chủ — chưa ghi gì, vui lòng thử lại.' : 'Chưa lưu được lên máy chủ — kiểm tra lại đăng nhập rồi thử lại.');
    return false;
  };
  const ghiDeNghi = async (tuan, text) => {
    setDangLuu(true);
    const r = await luuDeNghi(tuan, text);
    setDangLuu(false);
    if (r.ok) { setDoc(r.doc); bao('ok', 'Đã lưu nội dung đề nghị cho ý kiến.'); }
    else bao('loi', 'Chưa lưu được lên máy chủ.');
  };
  const moNhiemVu = (tt) => { setMoSan(tt); setTab('danhmuc'); };
  const daMo = useCallback(() => setMoSan(null), []);

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif" }}>
      <header className="bg-gradient-to-br from-[#450a0a] via-[#7f1d1d] to-[#991b1b] text-white print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={onHome} title="Về Trang chủ (chọn phân hệ khác)" className="shrink-0 w-10 h-10 rounded-xl bg-white/10 border border-white/25 hover:bg-white/20 flex items-center justify-center transition-colors"><Home className="w-5 h-5" /></button>
            <div className="shrink-0 w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow-lg ring-2 ring-white/40 p-1.5">
              <img src="/quoc-huy.svg" alt="Quốc huy Việt Nam" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-amber-200">Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-300 text-amber-950">Bản demo thử nghiệm</span>
              </div>
              <h1 className="text-base sm:text-xl font-extrabold leading-tight">Triển khai Đề án HĐND — Kế hoạch số {KE_HOACH.so}</h1>
              <p className="text-white/80 text-[11px] sm:text-xs mt-0.5">Nâng cao hiệu quả hoạt động của HĐND các cấp tỉnh Thanh Hóa, nhiệm kỳ 2026 - 2031 · 50 nhiệm vụ · 09 nhóm</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {dangLuu && <span className="text-[11px] px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20">Đang lưu…</span>}
            <span className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${coQuyenGhi ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-50' : 'bg-amber-400/20 border-amber-200/30 text-amber-50'}`}>
              {coQuyenGhi ? `Đã đăng nhập · cập nhật được${tenNguoi ? ` · ${tenNguoi}` : ''}` : 'Khách · chỉ xem'}
            </span>
            {!coQuyenGhi && (
              <a href="#/okr?login=1" title="Đăng nhập (dùng chung tài khoản của hệ thống), sau đó quay lại phân hệ này để cập nhật tiến độ"
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white text-red-900 hover:bg-amber-50 inline-flex items-center gap-1.5"><LogIn className="w-3.5 h-3.5" /> Đăng nhập</a>
            )}
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {TABS.map((t) => { const Ic = t.icon; const on = tab === t.k; return (
            <button key={t.k} id={`kh-tab-${t.k}`} onClick={() => setTab(t.k)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-semibold rounded-t-xl transition-colors ${on ? 'bg-slate-50 text-red-900' : 'text-white/85 hover:bg-white/10'}`}>
              <Ic className="w-4 h-4" />{t.ten}
            </button>
          ); })}
        </nav>
      </header>

      {thongBao && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 print:hidden">
          <div className={`rounded-xl border px-4 py-2.5 text-[13px] flex items-start gap-2 ${thongBao.kieu === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
            {thongBao.kieu === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
            <span>{thongBao.chu}</span>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {tab === 'tongquan' && <TongQuan doc={doc} homNay={homNay} nguon={nguon} onMo={moNhiemVu} onTab={setTab} />}
        {tab === 'danhmuc' && <DanhMuc doc={doc} homNay={homNay} coQuyenGhi={coQuyenGhi} onCapNhat={capNhat} moSan={moSan} onDaMo={daMo} />}
        {tab === 'phancong' && <PhanCong doc={doc} homNay={homNay} onMo={moNhiemVu} />}
        {tab === 'baocao' && <BaoCao doc={doc} homNay={homNay} coQuyenGhi={coQuyenGhi} onLuuDeNghi={ghiDeNghi} />}
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 pb-10 text-[11px] text-slate-400 leading-relaxed print:hidden">
        Bản demo thử nghiệm phục vụ nội bộ. Danh mục nhiệm vụ chép nguyên văn Phụ lục Kế hoạch số {KE_HOACH.so} của Thường trực HĐND tỉnh;
        trạng thái thực hiện do Văn phòng cập nhật. Ô ghi chú là nội dung công khai — không ghi nội dung mật, thông tin cá nhân.
      </footer>
    </div>
  );
}

// ============================================================================
//  ① TỔNG QUAN
// ============================================================================
function TongQuan({ doc, homNay, nguon, onMo, onTab }) {
  const tk = useMemo(() => thongKe(doc, homNay), [doc, homNay]);
  const ct = useMemo(() => demTheo(NHIEM_VU, 'ct'), []);
  const sapToi = useMemo(() => mocTrongKhoang(doc, homNay, denHanToi(homNay), homNay), [doc, homNay]);
  const quaHan = useMemo(() => NHIEM_VU.map((nv) => ({ nv, st: trangThaiCua(nv, doc, homNay) })).filter(({ st }) => st.quaHan || st.t === 'cham'), [doc, homNay]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-red-100 bg-white p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-10 h-10 rounded-xl bg-red-50 text-red-800 flex items-center justify-center"><Flag className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-800">Kế hoạch số {KE_HOACH.so} · ký số ngày {KE_HOACH.ngay}</p>
            <p className="text-[13.5px] text-slate-700 leading-relaxed mt-1">{KE_HOACH.ten}</p>
            <p className="text-[11.5px] text-slate-500 mt-1.5">Căn cứ: {KE_HOACH.canCu}.</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { ten: 'Nhiệm vụ', so: 50, phu: '09 nhóm nhiệm vụ', icon: ListChecks },
          { ten: 'Văn phòng chủ trì', so: ct.vp, phu: 'trong 50 nhiệm vụ', icon: Building2 },
          { ten: 'Các Ban chủ trì', so: (ct.ban || 0) + (ct.bpc || 0), phu: `Ban Pháp chế đầu mối ${ct.bpc}`, icon: Users },
          { ten: 'Đã hoàn thành', so: `${tk.xong}/50`, phu: `${tk.phanTram}% số nhiệm vụ`, icon: CheckCircle2 },
        ].map((t) => { const Ic = t.icon; return (
          <div key={t.ten} className="rounded-xl border border-slate-200 bg-white p-3.5">
            <Ic className="w-4 h-4 text-red-800" />
            <p className="text-2xl font-extrabold text-slate-800 mt-1.5">{t.so}</p>
            <p className="text-[12px] text-slate-600 font-semibold">{t.ten}</p>
            <p className="text-[11px] text-slate-400">{t.phu}</p>
          </div>
        ); })}
      </div>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-[15px] font-extrabold text-slate-800">Tiến độ chung</h2>
          <span className="text-[11px] text-slate-400">
            {tk.daCapNhat ? `${tk.daCapNhat}/50 nhiệm vụ đã được cập nhật trạng thái` : 'Chưa có nhiệm vụ nào được cập nhật trạng thái'}
            {nguon === 'bo-nho-tam' && ' · đang hiện bản lưu trên máy (chưa đọc được máy chủ)'}
          </span>
        </div>
        <div className="mt-3"><ThanhTienDo tk={tk} cao="h-4" /></div>
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {THU_TU.map((k) => (
            <div key={k} className="flex items-center gap-2"><span className={`w-3 h-3 rounded-sm ${MAU[k].nen}`} /><span className="text-[12.5px] text-slate-600">{MAU[k].ten}</span><b className={`ml-auto sm:ml-0 text-[14px] ${MAU[k].chu}`}>{tk[k]}</b></div>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><CalendarClock className="w-4 h-4 text-amber-600" />Việc đến hạn tới {ngayVN(denHanToi(homNay))}</h2>
          {sapToi.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {sapToi.map(({ nv, moc, st }) => (
                <li key={`${nv.tt}-${moc.han}`}>
                  <button onClick={() => onMo(nv.tt)} className="w-full text-left py-2 flex items-start gap-3 hover:bg-slate-50 rounded-lg px-1">
                    <span className="shrink-0 w-14 text-center rounded-lg bg-amber-50 border border-amber-200 py-1">
                      <span className="block text-[15px] font-extrabold text-amber-800 leading-none">{moc.han.slice(8, 10)}/{moc.han.slice(5, 7)}</span>
                      <span className="block text-[9.5px] text-amber-700 mt-0.5">còn {Math.max(0, Math.round((Date.parse(moc.han) - Date.parse(homNay)) / 864e5))} ngày</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold text-slate-800">NV{nv.tt}. {moc.viec}</span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">{nv.chuTri} · lãnh đạo VP: {ldTen(nv.ldvp)}</span>
                    </span>
                    <ChipTrangThai st={st} />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-[13px] text-slate-500">Không có mốc nào đến hạn trong thời gian này.</p>}
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-600" />Chậm, quá hạn</h2>
          {quaHan.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {quaHan.map(({ nv, st }) => (
                <li key={nv.tt}>
                  <button onClick={() => onMo(nv.tt)} className="w-full text-left py-2 flex items-start gap-3 hover:bg-slate-50 rounded-lg px-1">
                    <span className="shrink-0 text-[12px] font-extrabold text-rose-700 w-10">NV{nv.tt}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold text-slate-800 line-clamp-2">{nv.ten}</span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">Thời hạn: {nv.thoiHan}{st.g ? ` · ${st.g}` : ''}</span>
                    </span>
                    <ChipTrangThai st={st} />
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-[13px] text-slate-500">Không có nhiệm vụ chậm hoặc quá hạn.</p>}
        </section>
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <section className="min-w-0 lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-[15px] font-extrabold text-slate-800">Tiến độ theo 09 nhóm nhiệm vụ</h2>
            <ChuThich />
          </div>
          <div className="mt-3 space-y-2.5">
            {NHOM.map((g) => {
              const ds = NHIEM_VU.filter((nv) => nv.nhom === g.ma);
              const t = thongKe(doc, homNay, ds);
              return (
                <div key={g.ma}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12px] text-slate-700 min-w-0 truncate"><b className="text-red-800">{g.ma}.</b> {g.ten}</p>
                    <span className="shrink-0 text-[11px] text-slate-500">{t.xong}/{t.tong}</span>
                  </div>
                  <div className="mt-1"><ThanhTienDo tk={t} cao="h-2.5" /></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="min-w-0 lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800">Phân bố theo thời hạn chính</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">Số nhiệm vụ theo mốc thời hạn đầu tiên; 2027 là năm “nước rút”.</p>
          <div className="mt-4 h-44 flex items-end gap-1.5">
            {KY.map((ky) => {
              const ds = NHIEM_VU.filter((nv) => nv.ky === ky.k);
              const t = thongKe(doc, homNay, ds);
              return (
                <div key={ky.k} className="flex-1 min-w-0 flex flex-col items-center gap-1">
                  <span className="text-[11px] font-extrabold text-slate-700">{ds.length}</span>
                  <div className="w-full rounded-t-md overflow-hidden flex flex-col-reverse" style={{ height: `${(ds.length / 13) * 120}px` }}>
                    {THU_TU.map((k) => (t[k] ? <div key={k} className={MAU[k].nen} style={{ height: `${(t[k] / t.tong) * 100}%` }} /> : null))}
                  </div>
                  <span className="text-[9.5px] text-slate-500 text-center leading-tight h-6 break-words w-full">{ky.ten.replace('Thường xuyên, hằng năm', 'Thường xuyên')}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><Milestone className="w-4 h-4 text-red-800" />Lộ trình các mốc, sản phẩm trọng tâm</h2>
        <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LO_TRINH.map((p) => (
            <div key={p.ky} className={`rounded-xl border p-3.5 ${p.mau === 'cam' ? 'border-amber-200 bg-amber-50/60' : p.mau === 'do' ? 'border-red-200 bg-red-50/50' : p.mau === 'xanh' ? 'border-sky-200 bg-sky-50/50' : 'border-slate-200 bg-slate-50'}`}>
              <p className={`text-[12px] font-extrabold uppercase tracking-wide ${p.mau === 'cam' ? 'text-amber-800' : p.mau === 'do' ? 'text-red-800' : p.mau === 'xanh' ? 'text-sky-800' : 'text-slate-600'}`}>{p.ky}</p>
              <ul className="mt-1.5 space-y-1">
                {p.viec.map((v) => <li key={v} className="text-[12px] text-slate-700 flex gap-1.5"><span className="text-slate-400">•</span><span>{v}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><Target className="w-4 h-4 text-red-800" />Chỉ tiêu định lượng của Đề án</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {CHI_TIEU.map((c) => (
              <button key={c.viec} onClick={() => onMo(c.nv)} className="text-left rounded-xl border border-slate-200 p-3 hover:border-red-300 hover:bg-red-50/40">
                <p className="text-xl font-extrabold text-red-800">{c.so}</p>
                <p className="text-[11.5px] text-slate-600 leading-snug mt-0.5">{c.viec}</p>
                <p className="text-[10.5px] text-slate-400 mt-1">Nhiệm vụ {c.nv}</p>
              </button>
            ))}
          </div>
        </section>
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><Clock className="w-4 h-4 text-red-800" />Cơ chế theo dõi, báo cáo</h2>
          <ul className="mt-3 space-y-2">
            {CO_CHE.map((c) => (
              <li key={c.moc} className="flex items-start gap-3">
                <span className="shrink-0 min-w-[84px] text-center text-[11.5px] font-extrabold text-white bg-red-800 rounded-lg px-2 py-1">{c.moc}</span>
                <span className="text-[12.5px] text-slate-700 pt-0.5">{c.viec}</span>
              </li>
            ))}
          </ul>
          <button onClick={() => onTab('baocao')} className="mt-4 text-[12.5px] font-bold text-red-800 inline-flex items-center gap-1 hover:underline">Lập báo cáo tuần (giao ban) <ChevronRight className="w-4 h-4" /></button>
        </section>
      </div>
    </div>
  );
}

// ============================================================================
//  ② DANH MỤC 50 NHIỆM VỤ — lọc, tìm, xem chi tiết, cập nhật trạng thái
// ============================================================================
function DanhMuc({ doc, homNay, coQuyenGhi, onCapNhat, moSan, onDaMo }) {
  const [loc, setLoc] = useState({ tim: '', nhom: '', ky: '', ct: '', ldvp: '', trangThai: '' });
  const [mo, setMo] = useState(() => new Set(moSan ? [moSan] : []));
  const ds = useMemo(() => locNhiemVu(doc, homNay, loc), [doc, homNay, loc]);
  const datLoc = (k, v) => setLoc((x) => ({ ...x, [k]: v }));
  const coLoc = Object.values(loc).some(Boolean);

  useEffect(() => {
    if (!moSan) return;
    setMo((s) => new Set([...s, moSan]));
    const id = setTimeout(() => { document.getElementById(`kh-nv-${moSan}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); onDaMo(); }, 60);
    return () => clearTimeout(id);
  }, [moSan, onDaMo]);

  const xuatExcel = async () => {
    const { exportDanhMuc1933 } = await import('./lib/exporters');
    const rows = NHIEM_VU.map((nv) => {
      const st = trangThaiCua(nv, doc, homNay);
      return [nv.tt, nv.nhom, nv.ten, nv.sanPham, nv.thoiHan, nv.chiDao, nv.chuTri, nv.phoiHop, nv.capBanHanh,
        ldTen(nv.ldvp), VAI_TRO[nv.vt].ten, trangThaiTen(st.t), st.quaHan ? 'Quá hạn' : '', st.g, st.ngay ? ngayVN(st.ngay) : '', st.nguoi];
    });
    exportDanhMuc1933(rows, ngayVN(homNay).replace(/\//g, '-'));
  };

  const chon = 'text-[12.5px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-red-200';
  const theoNhom = NHOM.map((g) => ({ g, ds: ds.filter((nv) => nv.nhom === g.ma) })).filter((x) => x.ds.length);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-2.5">
        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input id="kh-tim" value={loc.tim} onChange={(e) => datLoc('tim', e.target.value)} placeholder="Tìm nhiệm vụ, sản phẩm, cơ quan chủ trì… (gõ không dấu được)"
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-200" />
          </div>
          <button onClick={xuatExcel} className="text-[12.5px] font-semibold px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1.5"><FileSpreadsheet className="w-4 h-4" />Xuất Excel</button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={loc.nhom} onChange={(e) => datLoc('nhom', e.target.value)} className={chon} aria-label="Nhóm nhiệm vụ">
            <option value="">Tất cả 09 nhóm</option>
            {NHOM.map((g) => <option key={g.ma} value={g.ma}>{g.ma}. {g.ten.length > 46 ? `${g.ten.slice(0, 46)}…` : g.ten}</option>)}
          </select>
          <select value={loc.ky} onChange={(e) => datLoc('ky', e.target.value)} className={chon} aria-label="Thời hạn">
            <option value="">Mọi thời hạn</option>
            {KY.map((k) => <option key={k.k} value={k.k}>{k.ten}</option>)}
          </select>
          <select value={loc.ct} onChange={(e) => datLoc('ct', e.target.value)} className={chon} aria-label="Chủ trì">
            <option value="">Mọi cơ quan chủ trì</option>
            {CHU_TRI.map((c) => <option key={c.k} value={c.k}>{c.ten}</option>)}
          </select>
          <select value={loc.ldvp} onChange={(e) => datLoc('ldvp', e.target.value)} className={chon} aria-label="Lãnh đạo Văn phòng">
            <option value="">Mọi lãnh đạo VP</option>
            {LANH_DAO_VP.map((l) => <option key={l.k} value={l.k}>{l.ten}</option>)}
          </select>
          <select id="kh-loc-tt" value={loc.trangThai} onChange={(e) => datLoc('trangThai', e.target.value)} className={chon} aria-label="Trạng thái">
            <option value="">Mọi trạng thái</option>
            {THU_TU.map((k) => <option key={k} value={k}>{MAU[k].ten}</option>)}
          </select>
          {coLoc && <button onClick={() => setLoc({ tim: '', nhom: '', ky: '', ct: '', ldvp: '', trangThai: '' })} className="text-[12px] font-semibold text-red-800 px-2 hover:underline">Bỏ lọc</button>}
          <span className="ml-auto self-center text-[12px] text-slate-500" id="kh-dem">{ds.length}/50 nhiệm vụ</span>
        </div>
      </section>

      {!coQuyenGhi && (
        <p className="text-[12px] text-slate-500 flex items-start gap-1.5"><Info className="w-4 h-4 shrink-0 text-slate-400" />Khách xem được toàn bộ danh mục và trạng thái; muốn cập nhật trạng thái thì đăng nhập.</p>
      )}

      {theoNhom.map(({ g, ds: dsNhom }) => (
        <section key={g.ma}>
          <h2 className="text-[13px] font-extrabold text-red-900 uppercase tracking-wide mb-2">{g.ma}. {g.ten} <span className="text-slate-400 normal-case font-semibold">({dsNhom.length})</span></h2>
          <div className="space-y-2">
            {dsNhom.map((nv) => (
              <TheNhiemVu key={nv.tt} nv={nv} doc={doc} homNay={homNay} mo={mo.has(nv.tt)}
                onToggle={() => setMo((s) => { const n = new Set(s); if (n.has(nv.tt)) n.delete(nv.tt); else n.add(nv.tt); return n; })}
                coQuyenGhi={coQuyenGhi} onCapNhat={onCapNhat} />
            ))}
          </div>
        </section>
      ))}
      {!ds.length && <p className="text-[13px] text-slate-500">Không có nhiệm vụ nào khớp điều kiện lọc.</p>}
    </div>
  );
}

function TheNhiemVu({ nv, doc, homNay, mo, onToggle, coQuyenGhi, onCapNhat }) {
  const st = trangThaiCua(nv, doc, homNay);
  const nhatKy = (doc.nhatKy || []).filter((e) => e.nv === nv.tt).slice(-3).reverse();
  const [t, setT] = useState(st.t);
  const [g, setG] = useState(st.g);
  const daSua = t !== st.t || g !== st.g;
  // Trạng thái trên máy chủ đổi (vừa lưu xong, hoặc người khác cập nhật) → ô nhập theo bản mới.
  useEffect(() => { setT(st.t); setG(st.g); }, [st.t, st.g]);

  return (
    <article id={`kh-nv-${nv.tt}`} className={`rounded-xl border bg-white transition-shadow ${mo ? 'border-red-200 shadow-sm' : 'border-slate-200'}`}>
      <button onClick={onToggle} className="w-full text-left p-3 sm:p-3.5 flex items-start gap-3" aria-expanded={mo}>
        <span className="shrink-0 w-9 h-9 rounded-lg bg-red-800 text-white text-[13px] font-extrabold flex items-center justify-center">{nv.tt}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-slate-800 leading-snug">{nv.ten}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] text-slate-600 inline-flex items-center gap-1"><Clock className="w-3 h-3" />{nv.thoiHan}</span>
            <span className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded border ${CT_MAU[nv.ct]}`}>{nv.chuTri.length > 38 ? `${nv.chuTri.slice(0, 38)}…` : nv.chuTri}</span>
            {st.mocToi && st.t !== 'xong' && <span className="text-[10.5px] text-amber-700">· mốc tới {ngayVN(st.mocToi.han)}</span>}
          </span>
        </span>
        <span className="shrink-0 flex flex-col items-end gap-1.5">
          <ChipTrangThai st={st} />
          {mo ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
        </span>
      </button>

      {mo && (
        <div className="px-3 sm:px-3.5 pb-3.5 pt-0 border-t border-slate-100">
          <dl className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-[12.5px]">
            {[
              ['Sản phẩm, kết quả', nv.sanPham, true],
              ['Thời hạn', nv.thoiHan],
              ['Lãnh đạo, chỉ đạo', nv.chiDao],
              ['Chủ trì tham mưu, thực hiện', nv.chuTri],
              ['Phối hợp', nv.phoiHop],
              ['Cấp ban hành, phê duyệt', nv.capBanHanh],
            ].map(([k, v, rong]) => (
              <div key={k} className={rong ? 'sm:col-span-2' : ''}>
                <dt className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">{k}</dt>
                <dd className="text-slate-700 leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
          {LUU_Y[nv.tt] && <p className="mt-2 text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">Lưu ý: {LUU_Y[nv.tt]}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className={`font-bold px-2 py-0.5 rounded ${VT_MAU[nv.vt]}`}>{VAI_TRO[nv.vt].ten}</span>
            <span className="text-slate-500">Lãnh đạo Văn phòng chỉ đạo: <b className="text-slate-700">{ldTen(nv.ldvp)}</b> <i className="text-slate-400">(theo dự thảo Kế hoạch của Văn phòng)</i></span>
          </div>

          {nv.moc.length > 0 && (
            <div className="mt-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-slate-400">Các mốc phải bảo đảm</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {nv.moc.map((m) => (
                  <li key={m.han + m.viec} className={`text-[11.5px] rounded-lg border px-2 py-1 ${m.han < homNay ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
                    <b>{ngayVN(m.han)}</b> · {m.viec}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(st.daCapNhat || nhatKy.length > 0) && (
            <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              {st.g && <p className="text-[12.5px] text-slate-700"><b>Ghi chú:</b> {st.g}</p>}
              <ul className="mt-1 space-y-0.5">
                {nhatKy.map((e) => (
                  <li key={e.ngay} className="text-[11px] text-slate-500">{ngayVN(homNayVN(new Date(e.ngay)))} · {trangThaiTen(e.t)}{e.nguoi ? ` · ${e.nguoi}` : ''}</li>
                ))}
              </ul>
            </div>
          )}

          {coQuyenGhi && (
            <div className="mt-3 rounded-lg border border-red-100 bg-red-50/40 p-2.5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-red-900">Cập nhật trạng thái</p>
              <div className="flex flex-wrap gap-1.5">
                {TRANG_THAI.map((x) => (
                  <button key={x.k} onClick={() => setT(x.k)} data-tt={x.k}
                    className={`text-[12px] font-semibold px-2.5 py-1.5 rounded-lg border ${t === x.k ? `${MAU[x.k].nen} text-white border-transparent` : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                    {x.ten}
                  </button>
                ))}
              </div>
              <textarea value={g} onChange={(e) => setG(e.target.value.slice(0, MAX_GHI_CHU))} rows={2}
                placeholder="Kết quả, sản phẩm đã có; vướng mắc, đề xuất (nội dung công khai — không ghi nội dung mật)"
                className="w-full text-[12.5px] rounded-lg border border-slate-200 px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-red-200" />
              <div className="flex items-center gap-2">
                <button disabled={!daSua} onClick={() => onCapNhat(nv.tt, t, g)}
                  className="text-[12.5px] font-bold px-3 py-1.5 rounded-lg bg-red-800 text-white disabled:opacity-40 inline-flex items-center gap-1.5"><Save className="w-4 h-4" />Lưu cập nhật</button>
                <span className="text-[11px] text-slate-400">{g.length}/{MAX_GHI_CHU}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

// ============================================================================
//  ③ PHÂN CÔNG VĂN PHÒNG — phần việc của từng lãnh đạo Văn phòng
// ============================================================================
function PhanCong({ doc, homNay, onMo }) {
  const [k, setK] = useState('son');
  const ld = LANH_DAO_VP.find((x) => x.k === k);
  const pv = useMemo(() => phanViec(k), [k]);
  const tk = thongKe(doc, homNay, pv.ds);
  const moc = useMemo(() => [...mocTrongNam(pv.ds, 2026), ...mocTrongNam(pv.ds, 2027)], [pv]);
  const theoThang = moc.reduce((acc, m) => { const t = m.han.slice(0, 7); (acc[t] ||= []).push(m); return acc; }, {});

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {LANH_DAO_VP.map((l) => {
          const n = NHIEM_VU.filter((nv) => nv.ldvp === l.k).length;
          return (
            <button key={l.k} id={`kh-ld-${l.k}`} onClick={() => setK(l.k)}
              className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${k === l.k ? 'bg-red-800 border-red-800 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-red-300'}`}>
              <span className="block text-[13px] font-extrabold">{l.ten}</span>
              <span className={`block text-[11px] ${k === l.k ? 'text-white/80' : 'text-slate-500'}`}>{l.chucVu} · {n} nhiệm vụ</span>
            </button>
          );
        })}
      </div>

      <p className="text-[12px] text-slate-500 flex items-start gap-1.5"><Info className="w-4 h-4 shrink-0 text-slate-400" />
        Phân công lãnh đạo Văn phòng theo dự thảo Kế hoạch của Văn phòng, đã đối chiếu sang số thứ tự 50 nhiệm vụ của Kế hoạch số {KE_HOACH.so}; sẽ cập nhật khi Kế hoạch của Văn phòng được ban hành.
      </p>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="shrink-0 w-11 h-11 rounded-full bg-red-50 text-red-800 flex items-center justify-center"><UserRound className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold text-slate-800">{ld.ten} — {ld.chucVu}</p>
            <p className="text-[12.5px] text-slate-600 leading-relaxed mt-0.5">{ld.mang}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            ['Nhiệm vụ chỉ đạo', pv.ds.length, 'text-slate-800'],
            ['Văn phòng chủ trì', pv.vaiTro.ct || 0, 'text-red-800'],
            ['Tổng hợp từ các Ban', pv.vaiTro.th || 0, 'text-amber-600'],
            ['Phục vụ Ban chủ trì', pv.vaiTro.ph || 0, 'text-slate-600'],
          ].map(([ten, so, mau]) => (
            <div key={ten} className="rounded-xl border border-slate-200 p-3">
              <p className={`text-2xl font-extrabold ${mau}`}>{so}</p>
              <p className="text-[11.5px] text-slate-500 font-semibold">{ten}</p>
            </div>
          ))}
        </div>
        <div className="mt-4"><ThanhTienDo tk={tk} /></div>
        <div className="mt-2 flex items-center justify-between gap-2 flex-wrap"><ChuThich /><span className="text-[11.5px] text-slate-500">Hoàn thành {tk.xong}/{tk.tong}</span></div>
      </section>

      <div className="grid lg:grid-cols-5 gap-4">
        <section className="min-w-0 lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-[15px] font-extrabold text-slate-800 flex items-center gap-2"><CalendarClock className="w-4 h-4 text-amber-600" />Các mốc phải bảo đảm đến hết năm 2027</h2>
          <ol className="mt-3 relative border-l-2 border-red-100 ml-1.5 space-y-3">
            {Object.entries(theoThang).map(([thang, ds]) => (
              <li key={thang} className="pl-4 relative">
                <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ${thang < homNay.slice(0, 7) ? 'bg-slate-300' : 'bg-red-700'}`} />
                <p className="text-[12px] font-extrabold text-red-900">{thangVN(`${thang}-01`)}</p>
                <ul className="mt-0.5 space-y-0.5">
                  {ds.map((m) => (
                    <li key={`${m.nv}-${m.han}-${m.viec}`}>
                      <button onClick={() => onMo(m.nv)} className="text-left text-[12px] text-slate-700 hover:text-red-800">
                        <b>NV{m.nv}</b> · {m.viec} <span className="text-slate-400">({ngayVN(m.han).slice(0, 5)})</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="min-w-0 lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          {['ct', 'th', 'ph'].map((vt) => {
            const ds = pv.ds.filter((nv) => nv.vt === vt);
            if (!ds.length) return null;
            return (
              <div key={vt}>
                <h3 className="text-[13px] font-extrabold text-slate-800 flex items-center gap-2"><span className={`text-[10.5px] px-2 py-0.5 rounded ${VT_MAU[vt]}`}>{ds.length}</span>{VAI_TRO[vt].ten}</h3>
                <ul className="mt-1.5 divide-y divide-slate-100">
                  {ds.map((nv) => { const st = trangThaiCua(nv, doc, homNay); return (
                    <li key={nv.tt}>
                      <button onClick={() => onMo(nv.tt)} className="w-full text-left py-1.5 flex items-start gap-2 hover:bg-slate-50 rounded px-1">
                        <span className="shrink-0 w-8 text-[12px] font-extrabold text-red-800">{nv.tt}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] text-slate-700 leading-snug">{nv.ten}</span>
                          <span className="block text-[11px] text-slate-400">{nv.thoiHan}{vt !== 'ct' ? ` · ${nv.chuTri}` : ''}</span>
                        </span>
                        <ChipTrangThai st={st} />
                      </button>
                    </li>
                  ); })}
                </ul>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}

// ============================================================================
//  ④ BÁO CÁO TUẦN (giao ban) — xem trên trang, in, xuất Word
// ============================================================================
function BaoCao({ doc, homNay, coQuyenGhi, onLuuDeNghi }) {
  const tuanNay = dauTuan(homNay);
  const [tuan, setTuan] = useState(tuanNay);
  // Tuần hiện tại tính theo hôm nay; tuần đã qua tính tới hết Chủ nhật của tuần đó.
  const mocXem = tuan === tuanNay ? homNay : congNgay(tuan, 6);
  const bc = useMemo(() => baoCaoTuan(doc, mocXem), [doc, mocXem]);
  const [deNghi, setDeNghi] = useState(bc.deNghi);
  useEffect(() => { setDeNghi(bc.deNghi); }, [bc.deNghi, tuan]);

  const xuatWord = async () => {
    const { exportBaoCaoTuan1933 } = await import('./lib/exporters');
    await exportBaoCaoTuan1933({ ...bc, deNghi }, { ngayVN, trangThaiTen, ldTen });
  };

  const th = 'text-left text-[11px] font-bold uppercase tracking-wide text-slate-500 bg-slate-50 px-2.5 py-2 border-b border-slate-200';
  const td = 'px-2.5 py-2 text-[12.5px] text-slate-700 align-top border-b border-slate-100';
  const tk = bc.tk;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap print:hidden">
        <button onClick={() => setTuan(congNgay(tuan, -7))} className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center" title="Tuần trước"><ChevronLeft className="w-4 h-4" /></button>
        <span className="text-[13px] font-semibold text-slate-700 px-1">Tuần {ngayVN(bc.tu)} – {ngayVN(bc.den)}{tuan === tuanNay ? ' (tuần này)' : ''}</span>
        <button disabled={tuan >= tuanNay} onClick={() => setTuan(congNgay(tuan, 7))} className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center disabled:opacity-40" title="Tuần sau"><ChevronRight className="w-4 h-4" /></button>
        {tuan !== tuanNay && <button onClick={() => setTuan(tuanNay)} className="text-[12px] font-semibold text-red-800 hover:underline">Về tuần này</button>}
        <span className="ml-auto flex gap-2">
          <button onClick={() => window.print()} className="text-[12.5px] font-semibold px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center gap-1.5"><Printer className="w-4 h-4" />In</button>
          <button id="kh-xuat-word" onClick={xuatWord} className="text-[12.5px] font-bold px-3 py-2 rounded-lg bg-red-800 text-white hover:bg-red-900 inline-flex items-center gap-1.5"><Download className="w-4 h-4" />Xuất Word</button>
        </span>
      </div>
      {tuan !== tuanNay && <p className="text-[11.5px] text-amber-700 print:hidden">Tuần đã qua: phần kết quả lấy theo nhật ký cập nhật trong tuần đó; trạng thái từng nhiệm vụ là trạng thái hiện tại.</p>}

      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 print:border-0 print:p-0" id="kh-bao-cao">
        <p className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">Văn phòng Đoàn ĐBQH và HĐND tỉnh Thanh Hóa</p>
        <h2 className="text-center text-[17px] font-extrabold text-slate-900 mt-2">BÁO CÁO</h2>
        <p className="text-center text-[14px] font-bold text-slate-800">Tiến độ triển khai Kế hoạch số {KE_HOACH.so} của Thường trực HĐND tỉnh</p>
        <p className="text-center text-[12.5px] italic text-slate-500">(Tuần từ ngày {ngayVN(bc.tu)} đến ngày {ngayVN(bc.den)})</p>

        <h3 className="mt-5 text-[13.5px] font-extrabold text-slate-800">1. Tình hình chung</h3>
        <p className="text-[13px] text-slate-700 mt-1 leading-relaxed">
          Tổng số {tk.tong} nhiệm vụ: hoàn thành <b className="text-emerald-700">{tk.xong}</b>; đang thực hiện <b className="text-sky-700">{tk.dang}</b>; chậm, quá hạn <b className="text-rose-700">{tk.cham}</b>; chưa triển khai <b>{tk.chua}</b>. Trong tuần cập nhật {bc.ketQua.length} nhiệm vụ.
        </p>

        <h3 className="mt-4 text-[13.5px] font-extrabold text-slate-800">2. Kết quả trong tuần</h3>
        <div className="mt-1.5 overflow-x-auto"><table className="w-full border border-slate-200 rounded-lg">
          <thead><tr><th className={`${th} w-12`}>NV</th><th className={th}>Kết quả, sản phẩm</th><th className={`${th} w-36`}>Tình trạng</th></tr></thead>
          <tbody>
            {bc.ketQua.length ? bc.ketQua.map((x) => (
              <tr key={x.nv.tt}><td className={`${td} font-bold`}>{x.nv.tt}</td><td className={td}>{x.nv.ten}{x.g ? <span className="block text-slate-500 mt-0.5">→ {x.g}</span> : null}</td><td className={td}>{trangThaiTen(x.t)}</td></tr>
            )) : <tr><td colSpan={3} className={`${td} italic text-slate-400 text-center`}>Không có nhiệm vụ cập nhật trong tuần</td></tr>}
          </tbody>
        </table></div>

        <h3 className="mt-4 text-[13.5px] font-extrabold text-slate-800">3. Nhiệm vụ chậm, quá hạn; vướng mắc</h3>
        <div className="mt-1.5 overflow-x-auto"><table className="w-full border border-slate-200">
          <thead><tr><th className={`${th} w-12`}>NV</th><th className={`${th} w-56`}>Thời hạn</th><th className={th}>Tình hình, nguyên nhân</th></tr></thead>
          <tbody>
            {bc.cham.length ? bc.cham.map(({ nv, st }) => (
              <tr key={nv.tt}><td className={`${td} font-bold`}>{nv.tt}</td><td className={td}>{nv.thoiHan}</td><td className={td}>{st.quaHan ? <b className="text-rose-700">Quá hạn. </b> : null}{st.g}</td></tr>
            )) : <tr><td colSpan={3} className={`${td} italic text-slate-400 text-center`}>Không có</td></tr>}
          </tbody>
        </table></div>

        <h3 className="mt-4 text-[13.5px] font-extrabold text-slate-800">4. Việc trọng tâm tuần tới (đến hạn trong 02 tuần)</h3>
        <div className="mt-1.5 overflow-x-auto"><table className="w-full border border-slate-200">
          <thead><tr><th className={`${th} w-12`}>NV</th><th className={th}>Việc, sản phẩm</th><th className={`${th} w-24`}>Hạn</th><th className={`${th} w-64`}>Chủ trì · lãnh đạo VP</th></tr></thead>
          <tbody>
            {bc.toi.length ? bc.toi.map(({ nv, moc }) => (
              <tr key={`${nv.tt}-${moc.han}`}><td className={`${td} font-bold`}>{nv.tt}</td><td className={td}>{moc.viec}</td><td className={td}>{ngayVN(moc.han)}</td><td className={td}>{nv.chuTri} · {ldTen(nv.ldvp)}</td></tr>
            )) : <tr><td colSpan={4} className={`${td} italic text-slate-400 text-center`}>Không có mốc đến hạn</td></tr>}
          </tbody>
        </table></div>

        <h3 className="mt-4 text-[13.5px] font-extrabold text-slate-800">5. Đề nghị Thường trực HĐND tỉnh, lãnh đạo Văn phòng cho ý kiến</h3>
        {coQuyenGhi ? (
          <div className="mt-1.5 print:hidden">
            <textarea id="kh-de-nghi" value={deNghi} onChange={(e) => setDeNghi(e.target.value.slice(0, 2000))} rows={3}
              placeholder="Nội dung cần xin ý kiến (để trống nếu không có)"
              className="w-full text-[13px] rounded-lg border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-200" />
            <button disabled={deNghi === bc.deNghi} onClick={() => onLuuDeNghi(bc.tu, deNghi)}
              className="mt-1.5 text-[12.5px] font-bold px-3 py-1.5 rounded-lg bg-red-800 text-white disabled:opacity-40 inline-flex items-center gap-1.5"><Save className="w-4 h-4" />Lưu nội dung đề nghị</button>
          </div>
        ) : null}
        <p className={`mt-1.5 text-[13px] text-slate-700 whitespace-pre-line ${coQuyenGhi ? 'hidden print:block' : ''}`}>{deNghi.trim() || 'Không có.'}</p>
      </article>
    </div>
  );
}
