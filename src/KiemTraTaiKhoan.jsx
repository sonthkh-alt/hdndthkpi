import { useCallback, useEffect, useRef, useState } from 'react';
import { LogIn, KeyRound, UserPlus, Upload, RotateCcw, Lock, Unlock, Search, ShieldCheck, X, Download } from 'lucide-react';
import { NHOM_CD, docBangDanhSach, kiemMatKhauMoi, taoTenDangNhap } from './lib/kiemTraTaiKhoan';
import { dangNhapTK, doiMatKhauTK, layTaiKhoan, viecTaiKhoan, lapTaiKhoanTuHoSo } from './lib/kiemTraStore';

// ============================================================================
//  MÀN HÌNH TÀI KHOẢN của phân hệ Kiểm tra trình độ: đăng nhập · đổi mật khẩu ·
//  quản lý tài khoản (chỉ Quản trị). Logic ở src/lib/kiemTraTaiKhoan.js, api/taikhoan.js.
// ============================================================================
const o = 'w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-[15px] focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-500';

export function DangNhap({ onVao, loiDau, nho }) {
  const [u, setU] = useState('');
  const [mk, setMk] = useState('');
  const [loi, setLoi] = useState(loiDau || '');
  const [ban, setBan] = useState(false);
  const gui = async (e) => {
    e.preventDefault();
    if (ban) return;
    setBan(true); setLoi('');
    const r = await dangNhapTK(u.trim().toLowerCase(), mk);
    setBan(false);
    if (r.tk) onVao(r.tk, r.lanDau ? mk : ''); else setLoi(r.loi || 'Không đăng nhập được.');
  };
  return (
    <form onSubmit={gui} className={nho ? '' : 'bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm'}>
      <h2 className="font-extrabold text-slate-800 text-xl flex items-center gap-2"><LogIn className="w-5 h-5 text-blue-700" />Đăng nhập để vào ứng dụng</h2>
      <p className="mt-1 text-[13px] text-slate-500">Dùng tài khoản cá nhân do Văn phòng cấp. Bài thi và tiến trình học được lưu riêng cho từng người trên máy chủ.</p>
      <label className="block mt-5"><span className="text-sm font-semibold text-slate-700">Tên đăng nhập</span>
        <input id="kt-u" className={o} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>
      <p className="mt-1 text-[12px] text-slate-500">Tên + chữ cái đầu của họ, tên đệm, viết liền không dấu. Ví dụ: Nguyễn Văn An → <b>annv</b>. Không dùng email.</p>
      <label className="block mt-4"><span className="text-sm font-semibold text-slate-700">Mật khẩu</span>
        <input id="kt-mk" type="password" className={o} value={mk} onChange={(e) => setMk(e.target.value)} autoComplete="current-password" required /></label>
      {loi && <p id="kt-loi-dn" role="alert" className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[13px]">{loi}</p>}
      <button id="kt-dang-nhap" disabled={ban} className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold disabled:opacity-60">{ban ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
      <p className="mt-3 text-[12px] text-slate-500">Quên mật khẩu hoặc chưa có tài khoản: liên hệ Quản trị để được đặt lại.</p>
    </form>
  );
}

/** Đổi mật khẩu. Có `cuSan` (mật khẩu vừa gõ) = hộp HỎI ở lần đăng nhập đầu: chỉ nhập mật khẩu mới, hoặc bỏ qua. */
export function DoiMatKhau({ tk, onXong, onDong, cuSan = '' }) {
  const [cu, setCu] = useState(cuSan); const [moi, setMoi] = useState(''); const [lai, setLai] = useState('');
  const [loi, setLoi] = useState(''); const [ban, setBan] = useState(false);
  const gui = async (e) => {
    e.preventDefault();
    const l = kiemMatKhauMoi(moi) || (moi !== lai ? 'Hai lần nhập mật khẩu mới chưa giống nhau.' : '');
    if (l) { setLoi(l); return; }
    setBan(true);
    const r = await doiMatKhauTK(cu, moi);
    setBan(false);
    if (r.tk) onXong(r.tk); else setLoi(r.loi);
  };
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <form onSubmit={gui} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-start"><p className="font-extrabold text-slate-800 text-lg flex items-center gap-2"><KeyRound className="w-5 h-5 text-blue-700" />{cuSan ? 'Anh/chị có muốn đổi mật khẩu không?' : 'Đổi mật khẩu'}</p>
          <button type="button" onClick={onDong} aria-label="Đóng"><X className="w-5 h-5 text-slate-400" /></button></div>
        {cuSan && <p id="kt-hoi-mk" className="mt-2 text-[13px] text-slate-600">Đây là lần đầu <b>{tk.hoTen}</b> đăng nhập và đang dùng mật khẩu mặc định. Đặt mật khẩu nào cũng được, ngắn hay dài tùy ý.</p>}
        <input type="text" value={tk.u} readOnly hidden autoComplete="username" />
        {[['Mật khẩu hiện tại', cu, setCu, 'kt-mk-cu', 'current-password'], ['Mật khẩu mới', moi, setMoi, 'kt-mk-moi', 'new-password'], ['Nhập lại mật khẩu mới', lai, setLai, 'kt-mk-lai', 'new-password']].filter((x) => !cuSan || x[3] !== 'kt-mk-cu').map(([n, v, f, id, ac]) => (
          <label key={id} className="block mt-3"><span className="text-sm font-semibold text-slate-700">{n}</span><input id={id} type="password" className={o} value={v} onChange={(e) => f(e.target.value)} autoComplete={ac} required /></label>
        ))}
        {loi && <p role="alert" className="mt-3 text-[13px] text-rose-700">{loi}</p>}
        <button id="kt-luu-mk" disabled={ban} className="mt-5 w-full px-4 py-2.5 rounded-xl bg-blue-700 text-white font-bold disabled:opacity-60">{cuSan ? 'Đổi mật khẩu' : 'Lưu mật khẩu mới'}</button>
        {cuSan && <button id="kt-de-sau" type="button" onClick={onDong} className="mt-2 w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold">Không đổi, vào luôn</button>}
      </form>
    </div>
  );
}

const DON_VI = ['Lãnh đạo HĐND tỉnh', 'Lãnh đạo Đoàn ĐBQH tỉnh', 'Lãnh đạo các ban HĐND tỉnh', 'Lãnh đạo Văn phòng', 'Đại biểu dân cử'];

/** Quản trị thêm MỘT người (chức vụ giữ đúng như gõ). */
function ThemNguoi({ dsDonVi, onThem, onDong }) {
  const [r, setR] = useState({ hoTen: '', donVi: '', chucVu: '' });
  const [ban, setBan] = useState(false);
  const gui = async (e) => { e.preventDefault(); setBan(true); const ok = await onThem(r); setBan(false); if (ok) onDong(); };
  const u = taoTenDangNhap(r.hoTen);
  return (
    <form id="kt-form-them" onSubmit={gui} className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block"><span className="text-sm font-semibold text-slate-700">Họ và tên</span><input id="kt-t-ten" className={o} value={r.hoTen} onChange={(e) => setR({ ...r, hoTen: e.target.value })} maxLength={80} required /></label>
        <label className="block"><span className="text-sm font-semibold text-slate-700">Đơn vị</span><input id="kt-t-dv" list="kt-ds-dv" className={o} value={r.donVi} onChange={(e) => setR({ ...r, donVi: e.target.value })} maxLength={120} required /></label>
        <datalist id="kt-ds-dv">{[...new Set([...DON_VI, ...dsDonVi])].filter(Boolean).map((x) => <option key={x} value={x} />)}</datalist>
        <label className="block sm:col-span-2"><span className="text-sm font-semibold text-slate-700">Chức vụ</span><input id="kt-t-cv" className={o} value={r.chucVu} onChange={(e) => setR({ ...r, chucVu: e.target.value })} maxLength={160} /></label>
      </div>
      <p className="mt-2 text-[13px] text-slate-600">Tên đăng nhập: <b className="font-mono text-blue-800">{u || '…'}</b> (trùng thì thêm số 2), mật khẩu mặc định.</p>
      <div className="mt-3 flex gap-2"><button id="kt-t-luu" disabled={ban} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-bold disabled:opacity-50">Thêm tài khoản</button>
        <button type="button" onClick={onDong} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold">Hủy</button></div>
    </form>
  );
}

/** Quản trị: lập, thêm từng người, nhập bổ sung, đặt lại mật khẩu, khóa, sửa nhóm chức danh. */
export function QuanTriTaiKhoan() {
  const [ds, setDs] = useState(null);
  const [tin, setTin] = useState(null);     // { ok, chu }
  const [tim, setTim] = useState('');
  const [ban, setBan] = useState(false);
  const [moThem, setMoThem] = useState(false);
  const tep = useRef(null);
  const daLap = useRef(false);

  const tai = useCallback(async () => {
    const r = await layTaiKhoan();
    setDs(r.ds);
    if (r.loi) setTin({ ok: false, chu: r.loi });
    return r;
  }, []);
  const lap = useCallback(async () => {
    setBan(true);
    const r = await lapTaiKhoanTuHoSo();
    setBan(false);
    setTin(r.ok ? { ok: true, chu: r.daLap ? 'Bộ tài khoản đã được lập từ trước.' : `Đã lập ${r.them.length} tài khoản theo danh sách của Văn phòng.` } : { ok: false, chu: r.loi });
    await tai();
  }, [tai]);
  useEffect(() => {
    // Chưa có tài khoản nào thì lập ngay từ danh sách đã chốt, Quản trị không phải bấm gì thêm.
    tai().then((r) => { if (!r.loi && !r.ds.length && !daLap.current) { daLap.current = true; lap(); } });
  }, [tai, lap]);

  const nhap = async (f) => {
    if (!f) return;
    setBan(true);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await f.arrayBuffer());
      const rows = docBangDanhSach(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }));
      if (!rows.length) setTin({ ok: false, chu: 'Không thấy cột "Họ và tên" trong trang đầu của tệp.' });
      else {
        const r = await viecTaiKhoan({ viec: 'nhap', ds: rows });
        setTin(r.ok ? { ok: true, chu: `Tệp có ${rows.length} người: thêm ${r.them.length} tài khoản mới${r.them.length ? ` (${r.them.join(', ')})` : ''}, ${r.daCo} người đã có tài khoản giữ nguyên.` } : { ok: false, chu: r.loi });
        await tai();
      }
    } catch (e) { setTin({ ok: false, chu: `Không đọc được tệp: ${String(e.message || e).slice(0, 100)}` }); }
    setBan(false);
    if (tep.current) tep.current.value = '';
  };
  const lam = async (than, chu) => {
    const r = await viecTaiKhoan(than);
    setTin(r.ok ? { ok: true, chu } : { ok: false, chu: r.loi });
    if (r.ok) setDs((a) => a.map((x) => (x.u === than.u ? { ...x, ...r.tk } : x)));
  };
  const them = async (n) => {
    const r = await viecTaiKhoan({ viec: 'them', ...n });
    setTin(r.ok ? { ok: true, chu: `Đã thêm ${r.tk.hoTen}: tên đăng nhập ${r.tk.u}, mật khẩu mặc định.` } : { ok: false, chu: r.loi });
    if (r.ok) await tai();
    return r.ok;
  };
  const xuat = async () => {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet([['TT', 'Họ và tên', 'Đơn vị', 'Chức vụ', 'Tên đăng nhập', 'Mật khẩu'],
      ...ds.map((t, i) => [i + 1, t.hoTen, t.donVi, t.chucVu, t.u, t.macDinh ? 'mặc định' : 'người dùng tự đặt'])]);
    ws['!cols'] = [5, 26, 34, 30, 16, 20].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Tai khoan'); XLSX.writeFile(wb, 'danh-sach-tai-khoan-kiem-tra.xlsx');
  };

  if (ds === null) return <div className="py-24 text-center text-slate-400 text-sm">Đang tải danh sách tài khoản…</div>;
  const t = tim.trim().toLowerCase();
  const loc = ds.filter((x) => !t || `${x.u} ${x.hoTen} ${x.donVi} ${x.chucVu}`.toLowerCase().includes(t));
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div><h2 className="font-extrabold text-slate-800 text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-blue-700" />Tài khoản người học</h2>
          <p className="text-[13px] text-slate-500">{ds.length} tài khoản · {ds.filter((x) => x.macDinh).length} người còn dùng mật khẩu mặc định · {ds.filter((x) => x.vaoLuc).length} người đã từng đăng nhập</p></div>
        <div className="flex gap-2 flex-wrap">
          {!ds.length && <button disabled={ban} onClick={lap} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"><UserPlus className="w-4 h-4" />Lập theo danh sách của Văn phòng</button>}
          {!!ds.length && <button id="kt-them-nguoi" onClick={() => setMoThem((x) => !x)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold"><UserPlus className="w-4 h-4" />Thêm người</button>}
          <button disabled={ban} onClick={() => tep.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold disabled:opacity-50"><Upload className="w-4 h-4" />Nhập từ Excel</button>
          <button disabled={!ds.length} onClick={xuat} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold disabled:opacity-50"><Download className="w-4 h-4" />Xuất danh sách</button>
          <input id="kt-tep-tk" ref={tep} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => nhap(e.target.files?.[0])} />
        </div>
      </div>
      {tin && <p id="kt-tin-tk" className={`mt-3 p-3 rounded-xl border text-sm ${tin.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>{tin.chu}</p>}
      {moThem && <ThemNguoi dsDonVi={ds.map((x) => x.donVi)} onThem={them} onDong={() => setMoThem(false)} />}
      <div className="relative mt-4 max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" /><input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm tên, đơn vị, tên đăng nhập…" className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-slate-500 border-b border-slate-200"><th className="py-2 pr-3">Tên đăng nhập</th><th className="pr-3">Họ và tên</th><th className="pr-3">Đơn vị · Chức vụ</th><th className="pr-3">Nhóm câu hỏi ưu tiên</th><th className="pr-3">Mật khẩu</th><th>Thao tác</th></tr></thead>
          <tbody>{loc.map((x) => (
            <tr key={x.u} className={`border-b border-slate-100 ${x.khoa ? 'opacity-50' : ''}`}>
              <td className="py-2 pr-3 font-mono font-bold text-blue-800">{x.u}</td><td className="pr-3 font-semibold text-slate-800 whitespace-nowrap">{x.hoTen}{(x.quanTri || x.choQT) && <span className={`ml-1.5 text-[11px] font-bold px-1.5 py-0.5 rounded border ${x.quanTri ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>{x.quanTri ? 'Quản trị' : 'Quản trị, chờ đổi mật khẩu'}</span>}</td>
              <td className="pr-3 text-slate-600">{x.donVi} · {x.chucVu}</td>
              <td className="pr-3"><select aria-label={`Nhóm của ${x.hoTen}`} value={x.nhom} onChange={(e) => lam({ viec: 'sua', u: x.u, nhom: e.target.value }, `Đã đổi nhóm của ${x.hoTen}.`)} className="px-2 py-1 rounded border border-slate-300 max-w-[230px]">{NHOM_CD.map((n) => <option key={n.id} value={n.id}>{n.ten}</option>)}</select></td>
              <td className="pr-3 whitespace-nowrap">{x.macDinh ? <span className="text-amber-700">mặc định</span> : <span className="text-emerald-700">đã đổi</span>}</td>
              <td className="whitespace-nowrap">
                <button onClick={() => window.confirm(`Đặt lại mật khẩu của ${x.hoTen} về mặc định?`) && lam({ viec: 'datlai', u: x.u }, `Đã đặt lại mật khẩu của ${x.hoTen} về mặc định.`)} title="Đặt lại mật khẩu mặc định" className="p-1.5 rounded border border-slate-300 mr-1"><RotateCcw className="w-3.5 h-3.5" /></button>
                <button onClick={() => lam({ viec: 'khoa', u: x.u, khoa: !x.khoa }, `${x.khoa ? 'Đã mở khóa' : 'Đã khóa'} tài khoản ${x.u}.`)} title={x.khoa ? 'Mở khóa' : 'Khóa tài khoản'} className="p-1.5 rounded border border-slate-300">{x.khoa ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}</button>
              </td>
            </tr>))}
          {!loc.length && <tr><td colSpan={6} className="py-8 text-center text-slate-400">Chưa có tài khoản nào.</td></tr>}</tbody>
        </table>
      </div>
    </section>
  );
}
