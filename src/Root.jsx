import { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import Portal from './Portal.jsx';
import { moduleByRoute, moduleByVersion, isExternal } from './lib/modules';

// ============================================================================
//  BỘ ĐIỀU HƯỚNG (ROUTER) — trang chủ dạng cổng phân hệ.
//    #/            → Trang chủ (Portal): các phân hệ hiển thị dạng thẻ/biểu tượng
//    #/okr         → Đánh giá OKR/KPI cán bộ, công chức        (App, bộ tiêu chí 'sonha')
//    #/kiemdiem    → Kiểm điểm, xếp loại đảng viên             (App, bộ tiêu chí 'kiemdiem')
//    #/bieuquyet   → Biểu quyết Online (82 đại biểu HĐND tỉnh) (module riêng)
//    #/tieuchi     → Đánh giá tiêu chí HĐND tỉnh, xã, phường   (module riêng)
//    #/kh1933      → Triển khai Đề án HĐND — 50 nhiệm vụ KH 1933/KH-TT (module riêng)
//    #/kiemtra     → Kiểm tra trình độ tin học, chuyển đổi số, AI (trắc nghiệm có giờ, module riêng)
//    #/troly       → Trợ lý AI nghiệp vụ dân cử                (module riêng, cần đăng nhập)
//    #/sotay       → Sổ tay AI (hỏi đáp có trích dẫn nguồn)     (module riêng)
//    #/tusach      → Tủ sách (giới thiệu sách của cán bộ cơ quan) (module riêng)
//    #/vtvl        → Bộ biểu Vị trí việc làm (nhập liệu, kiểm tra tệp) (module riêng)
//    #/tintuc      → Tin tức Thanh Hóa (tin trong tỉnh, ưu tiên HĐND)   (trang riêng, không có thẻ)
//    #/canbo       → Quản lý cán bộ (hồ sơ 2C)                 (App, tab 'hr')
//    #/hoso        → Hồ sơ cán bộ — dữ liệu QLCCVC tỉnh        (module riêng, CHỈ Quản trị)
//    #/hotro       → Hướng dẫn & hỗ trợ                        (App, tab 'guide')
//    #/giamsat     → Giám sát số Thanh Hóa                     (hệ thống RIÊNG, tự chuyển tiếp)
//    #/onedata     → Một dữ liệu – Không báo cáo lại           (hệ thống RIÊNG, tự chuyển tiếp)
//    #/lichcongtac → Quản lý lịch công tác tuần                (hệ thống RIÊNG, tự chuyển tiếp)
//    #/thunghiem   → Phòng thử nghiệm bộ tiêu chí              (App, các bản classic/improved/sg)
//  Ứng dụng đánh giá (App.jsx) và module Tiêu chí HĐND đều được tải theo nhu cầu (lazy).
// ============================================================================
const App = lazy(() => import('./App.jsx'));
const TieuChiHDND = lazy(() => import('./TieuChiHDND.jsx'));
const HuongDan = lazy(() => import('./HuongDan.jsx'));
const TroLyAI = lazy(() => import('./TroLyAI.jsx'));
const BieuQuyet = lazy(() => import('./BieuQuyet.jsx'));
const SoTayAI = lazy(() => import('./SoTayAI.jsx'));
const TuSach = lazy(() => import('./TuSach.jsx'));
const KeHoach1933 = lazy(() => import('./KeHoach1933.jsx'));
const VTVL = lazy(() => import('./VTVL.jsx'));
const KiemTra = lazy(() => import('./KiemTra.jsx'));
const TinTuc = lazy(() => import('./TinTuc.jsx'));
const HoSoCanBo = lazy(() => import('./HoSoCanBo.jsx'));

const HOME = { view: 'home' };

function parseHash() {
  const full = (window.location.hash || '').replace(/^#\/?/, '').trim();
  const [raw, qs] = full.split('?');
  if (!raw) return HOME;
  // Trang tin không phải phân hệ (không có thẻ ở Trang chủ) nên bắt riêng ở đây.
  if (raw === 'tintuc') return { view: 'tintuc', moduleId: 'tintuc' };
  const m = moduleByRoute(raw);
  if (!m) return HOME;
  if (m.target.kind === 'tieuchi') return { view: 'tieuchi', moduleId: m.id };
  if (m.target.kind === 'bieuquyet') return { view: 'bieuquyet', moduleId: m.id };
  if (m.target.kind === 'troly') return { view: 'troly', moduleId: m.id };
  if (m.target.kind === 'sotay') return { view: 'sotay', moduleId: m.id };
  if (m.target.kind === 'tusach') return { view: 'tusach', moduleId: m.id };
  if (m.target.kind === 'kh1933') return { view: 'kh1933', moduleId: m.id };
  if (m.target.kind === 'kiemtra') return { view: 'kiemtra', moduleId: m.id };
  if (m.target.kind === 'vtvl') return { view: 'vtvl', moduleId: m.id };
  if (m.target.kind === 'hoso') return { view: 'hoso', moduleId: m.id };
  if (m.target.kind === 'huongdan') return { view: 'huongdan', moduleId: m.id };
  // Phân hệ chạy ở địa chỉ riêng: giữ đường dẫn #/<route> để chia sẻ được, mở ra thì tự chuyển tiếp.
  if (isExternal(m)) return { view: 'external', moduleId: m.id, url: m.target.url, title: m.title };
  // ?v=<bộ tiêu chí> dùng cho phân hệ "Phòng thử nghiệm" (đổi bộ tiêu chí ngay trong ứng dụng).
  // ?login=1 mở thẳng màn Đăng nhập (bấm "Đăng nhập" ở Trang chủ).
  const params = new URLSearchParams(qs || '');
  const v = params.get('v');
  const version = (m.labVersions || []).includes(v) ? v : m.target.version;
  return {
    view: 'app', moduleId: m.id, version, tab: m.target.tab || 'dash',
    login: params.get('login') === '1',
    title: m.title, isLab: m.id === 'lab',
  };
}

const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 text-sm">Đang tải phân hệ…</div>
);

// Màn chuyển tiếp sang phân hệ chạy ở địa chỉ riêng (có nút bấm tay phòng khi trình duyệt chặn).
function GoExternal({ url, title, onHome }) {
  useEffect(() => { window.location.replace(url); }, [url]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center">
      <p className="text-sm text-slate-500">Đang chuyển sang phân hệ <b className="text-slate-700">{title}</b>…</p>
      <a href={url} className="text-sm font-bold text-teal-700 underline">{url}</a>
      <button onClick={onHome} className="mt-2 text-[13px] font-semibold text-slate-500 hover:text-slate-800">← Về Trang chủ</button>
    </div>
  );
}

export default function Root() {
  const [state, setState] = useState(parseHash);

  useEffect(() => {
    const onHash = () => setState(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Điều hướng bằng hash để người dùng lưu/chia sẻ được đường dẫn từng phân hệ.
  const goRoute = useCallback((route) => {
    window.location.hash = route ? `#/${route}` : '#/';
    setState(parseHash());
    window.scrollTo({ top: 0 });
  }, []);
  const openModule = useCallback((m, opts = {}) => {
    if (!m) return;
    // Phân hệ ở địa chỉ riêng → mở tab mới, giữ nguyên Trang chủ đang xem.
    if (isExternal(m)) { window.open(m.target.url, '_blank', 'noopener,noreferrer'); return; }
    const p = [];
    // Phòng thử nghiệm: mang theo bộ tiêu chí đang hiển thị (?v=...)
    if (m.labVersions && m.target?.version) p.push(`v=${m.target.version}`);
    if (opts.login) p.push('login=1');   // mở thẳng màn Đăng nhập
    goRoute(`${m.route}${p.length ? `?${p.join('&')}` : ''}`);
  }, [goRoute]);
  const goHome = useCallback(() => goRoute(''), [goRoute]);

  // Đổi bộ tiêu chí ngay trong ứng dụng đánh giá: bộ tiêu chí có phân hệ riêng
  // (OKR/KPI, Kiểm điểm) thì chuyển hẳn sang phân hệ đó; các bản đang thử nghiệm
  // (Cổ điển, Cải tiến, Singapore) mở trong phân hệ "Phòng thử nghiệm".
  const pickVersion = useCallback((v) => {
    const m = moduleByVersion(v);
    if (m && m.id !== 'lab') { goRoute(m.route); return; }
    window.location.hash = `#/thunghiem?v=${v}`;
    setState(parseHash());
  }, [goRoute]);

  if (state.view === 'home') return <Portal onOpen={openModule} />;
  if (state.view === 'external') return <GoExternal url={state.url} title={state.title} onHome={goHome} />;

  // Mỗi phân hệ có module riêng thì render module đó; còn lại là ứng dụng đánh giá (App).
  const noiDung = () => {
    if (state.view === 'bieuquyet') return <BieuQuyet onHome={goHome} />;
    if (state.view === 'tieuchi') return <TieuChiHDND onHome={goHome} />;
    if (state.view === 'troly') return <TroLyAI onHome={goHome} />;
    if (state.view === 'sotay') return <SoTayAI onHome={goHome} />;
    if (state.view === 'tusach') return <TuSach onHome={goHome} />;
    if (state.view === 'kh1933') return <KeHoach1933 onHome={goHome} />;
    if (state.view === 'kiemtra') return <KiemTra onHome={goHome} />;
    if (state.view === 'vtvl') return <VTVL onHome={goHome} />;
    if (state.view === 'hoso') return <HoSoCanBo onHome={goHome} />;
    if (state.view === 'tintuc') return <TinTuc onHome={goHome} />;
    if (state.view === 'huongdan') return <HuongDan onHome={goHome} onOpenModule={goRoute} />;
    // Thanh chọn bộ tiêu chí CHỈ hiện ở phân hệ "Phòng thử nghiệm" — các phân hệ
    // nghiệp vụ đã được chọn từ Trang chủ nên không cần chọn lại trong ứng dụng.
    return (
      <App key={state.moduleId} version={state.version} onHome={goHome}
        onPickVersion={state.isLab ? pickVersion : undefined}
        moduleTitle={state.title} initialTab={state.tab} initialLogin={state.login} />
    );
  };

  return <Suspense fallback={<Loading />}>{noiDung()}</Suspense>;
}
