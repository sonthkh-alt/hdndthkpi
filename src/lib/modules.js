// ============================================================================
//  DANH MỤC PHÂN HỆ (MODULE) CỦA HỆ THỐNG — dùng chung cho Trang chủ và bộ định tuyến.
//  Mỗi phân hệ có một đường dẫn dạng #/<route>; `target` cho biết mở gì:
//    { kind: 'app', version, tab }  → mở ứng dụng đánh giá cán bộ với bộ tiêu chí tương ứng
//    { kind: 'bieuquyet' }          → mở module Biểu quyết Online
//    { kind: 'tieuchi' }            → mở module Đánh giá tiêu chí HĐND tỉnh, xã, phường
//    { kind: 'troly' }              → mở module Trợ lý AI nghiệp vụ dân cử
//    { kind: 'sotay' }              → mở module Sổ tay AI (hỏi đáp có trích dẫn nguồn)
//    { kind: 'tusach' }             → mở module Tủ sách (giới thiệu sách của cán bộ cơ quan)
//    { kind: 'kh1933' }             → mở module Triển khai Đề án HĐND — theo dõi 50 nhiệm vụ Kế hoạch 1933/KH-TT
//    { kind: 'kiemtra' }            → mở module Kiểm tra trình độ tin học, chuyển đổi số, AI (trắc nghiệm có giờ, xếp Mức 1-4)
//    { kind: 'vtvl' }               → mở module Bộ biểu Vị trí việc làm (nhập liệu, kiểm tra lỗi khi nhập tệp)
//    { kind: 'huongdan' }           → mở module Hướng dẫn & hỗ trợ
//    { kind: 'hoso' }               → mở module Hồ sơ cán bộ (dữ liệu QLCCVC tỉnh, CHỈ Quản trị — `adminOnly`)
//    { kind: 'external', url }      → phân hệ chạy trên ĐỊA CHỈ RIÊNG (mã nguồn, cơ sở dữ liệu
//                                     và tài khoản riêng); mở tab mới, #/<route> tự chuyển tiếp
// ============================================================================

export const MODULES = [
  {
    id: 'bieuquyet', route: 'bieuquyet', group: 'main',
    title: 'Biểu quyết Online',
    short: 'Biểu quyết',
    desc: 'Biểu quyết trực tuyến tại kỳ họp HĐND tỉnh: chọn kỳ họp, đại biểu bấm Đồng ý · Không đồng ý · Có ý kiến khác cho từng nghị quyết hoặc một lần cho tất cả nghị quyết của kỳ họp; hệ thống kiểm phiếu ngay trên tổng số 82 đại biểu, hiện bảng điện tử và đối chiếu điều kiện thông qua.',
    tags: ['Theo kỳ họp', '82 đại biểu', 'Biên bản Word'],
    icon: 'Vote', tone: 'red', badge: 'Trung tâm',
    target: { kind: 'bieuquyet' },
  },
  {
    id: 'okr', route: 'okr', group: 'main',
    title: 'Đánh giá OKR / KPI cán bộ, công chức',
    short: 'OKR / KPI',
    desc: 'Đánh giá, xếp loại cán bộ, công chức, người lao động hằng tháng theo OKR/KPI: Nhóm I tiêu chí chung (30đ) và Nhóm II kết quả nhiệm vụ (70đ) chấm theo Số lượng - Chất lượng - Tiến độ.',
    tags: ['Nghị định 335/2025/NĐ-CP', 'Hằng tháng', 'Danh mục sản phẩm công việc'],
    icon: 'Target', tone: 'emerald',
    target: { kind: 'app', version: 'sonha', tab: 'dash' },
  },
  {
    id: 'kiemdiem', route: 'kiemdiem', group: 'main',
    title: 'Kiểm điểm, đánh giá, xếp loại đảng viên',
    short: 'Kiểm điểm đảng viên',
    desc: 'Kiểm điểm, đánh giá, xếp loại chất lượng hằng quý đối với cán bộ diện Ban Thường vụ Tỉnh ủy quản lý: Nhóm A tiêu chí chung (30đ) và Nhóm B kết quả 6 trục công tác (70đ).',
    tags: ['HD 03-HD/TU', 'Hằng quý', 'Phụ lục 3A · 4'],
    icon: 'ShieldCheck', tone: 'rose',
    target: { kind: 'app', version: 'kiemdiem', tab: 'dash' },
  },
  {
    id: 'tieuchi', route: 'tieuchi', group: 'main',
    title: 'Đánh giá tiêu chí HĐND tỉnh, xã, phường',
    short: 'Tiêu chí HĐND',
    desc: 'HĐND cấp tỉnh và HĐND các xã, phường đăng nhập để tự đánh giá, tự chấm điểm theo Khung tiêu chí nhiệm kỳ 2026 - 2031; Thường trực HĐND tỉnh thẩm định, bình xét và xếp loại.',
    tags: ['Khung tiêu chí 2026-2031', 'Phụ lục I · II', 'Đơn vị tự đăng nhập'],
    icon: 'Landmark', tone: 'indigo', badge: 'Mới',
    target: { kind: 'tieuchi' },
  },
  {
    id: 'kh1933', route: 'kh1933', group: 'main',
    title: 'Triển khai Đề án HĐND — Kế hoạch 1933',
    short: 'Kế hoạch 1933',
    desc: 'Theo dõi 50 nhiệm vụ, 09 nhóm của Kế hoạch số 1933/KH-TT của Thường trực HĐND tỉnh triển khai Nghị quyết số 98/NQ-HĐND (Đề án nâng cao hiệu quả hoạt động của HĐND các cấp, nhiệm kỳ 2026 - 2031): tiến độ chung, việc sắp đến hạn, nhiệm vụ chậm; phần việc của từng lãnh đạo Văn phòng; báo cáo tuần phục vụ giao ban, xuất Word.',
    tags: ['NQ 98/NQ-HĐND', '50 nhiệm vụ · 09 nhóm', 'Báo cáo tuần'],
    icon: 'ListChecks', tone: 'red', badge: 'Mới',
    target: { kind: 'kh1933' },
  },
  {
    id: 'kiemtra', route: 'kiemtra', group: 'main',
    title: 'Kiểm tra trình độ tin học, chuyển đổi số, AI',
    short: 'Kiểm tra kỹ năng số',
    desc: 'Bài trắc nghiệm có tính giờ cho cán bộ, công chức, người lao động: nhập họ tên, số điện thoại, chức vụ rồi làm đề rút gọn 24 câu (25 phút) hoặc đề chuẩn 48 câu (50 phút) rút ngẫu nhiên từ ngân hàng khoảng 1.000 câu thuộc 12 chủ đề tin học văn phòng, chuyển đổi số, AI. Kết quả xếp Mức 1 - 4, chỉ ra chủ đề mạnh, yếu và định hướng bồi dưỡng; Quản trị xem tổng hợp của cơ quan, xuất Excel.',
    tags: ['12 chủ đề · 4 mức', 'Có tính giờ', 'Gợi ý bồi dưỡng'],
    icon: 'ClipboardCheck', tone: 'indigo', badge: 'Mới',
    target: { kind: 'kiemtra' },
  },
  {
    id: 'nghitruongso', route: 'nghitruongso', group: 'main',
    title: 'Nghị trường số – Hành trình công chức số',
    short: 'Game công chức số',
    desc: 'Bản game của phân hệ Kiểm tra trình độ, tách theo đúng lối chơi của game "Nghị trường số": sa bàn 3D xứ Thanh, 10 chặng dọc sông Mã mang 12 chủ đề tin học, chuyển đổi số, AI (ba cấp Dễ, Vừa, Khó), Đấu trường 60 giây, Ôn câu sai, phòng Kiểm tra trình độ 48 câu xếp Mức 1 - 4 và phiếu kết quả. Tự học, tự đánh giá; tiến trình lưu trên máy, không gửi họ tên hay số điện thoại lên máy chủ.',
    tags: ['1.008 câu hỏi', 'Sa bàn 3D', 'Chơi cả khi mất mạng'],
    icon: 'Gamepad2', tone: 'rose', badge: 'Mới',
    // Trang tĩnh trong public/ (cùng tên miền), mở ở tab mới như các phân hệ địa chỉ riêng.
    target: { kind: 'external', url: '/nghi-truong-so-cds/' },
  },
  {
    id: 'troly', route: 'troly', group: 'main',
    title: 'Trợ lý AI nghiệp vụ dân cử',
    short: 'Trợ lý AI',
    desc: 'Trợ lý kỳ họp (phân tích tài liệu, gợi ý chất vấn), soạn thảo văn bản chuẩn Nghị định 30, soạn bài phát biểu, soát xét văn bản, thẩm tra dự thảo nghị quyết, theo dõi kiến nghị cử tri và hỏi đáp.',
    tags: ['Chuẩn NĐ 30/2020', 'Xuất Word', 'Khách thử 1 lượt/ngày'],
    icon: 'Sparkles', tone: 'cyan', badge: 'Mới',
    target: { kind: 'troly' },
  },
  {
    id: 'sotay', route: 'sotay', group: 'main',
    title: 'Sổ tay AI — hỏi đáp, tra cứu có trích dẫn nguồn',
    short: 'Sổ tay AI',
    desc: 'Sáu sổ tay AI theo lĩnh vực của cơ quan dân cử (tổ chức và hoạt động HĐND; kỳ họp, thẩm tra; giám sát; dân nguyện, khiếu nại tố cáo; nghị quyết HĐND tỉnh; đánh giá cán bộ). Mỗi sổ tay là một notebook trên NotebookLM do Văn phòng lập và chia sẻ; cán bộ tự đăng nhập tài khoản Google của mình để hỏi đáp và xem trích dẫn tới từng điều, khoản. Phân hệ này là cổng vào, quản lý danh mục nguồn đã kiểm tra, câu hỏi mẫu, Quy tắc sử dụng AI và tiến độ thí điểm.',
    tags: ['Nhiệm vụ đột phá', 'Dùng NotebookLM · tài khoản riêng', 'Chỉ văn bản công khai'],
    icon: 'BookMarked', tone: 'violet', badge: 'Mới',
    target: { kind: 'sotay' },
  },
  {
    id: 'tusach', route: 'tusach', group: 'main',
    title: 'Tủ sách — sách của cán bộ cơ quan',
    short: 'Tủ sách',
    desc: 'Giới thiệu các công trình do cán bộ, công chức của cơ quan biên soạn: bìa sách, tóm tắt nội dung, điểm nổi bật, đối tượng bạn đọc, mục lục đầy đủ và tiểu sử tác giả; cuốn nào được tác giả cho phép thì đọc hoặc tải bản toàn văn ngay trên trang.',
    tags: ['Sách chuyên môn', 'Cẩm nang nghiệp vụ', 'Đọc toàn văn'],
    icon: 'Library', tone: 'amber', badge: 'Mới',
    target: { kind: 'tusach' },
  },
  {
    id: 'vtvl', route: 'vtvl', group: 'main',
    title: 'Bộ biểu Vị trí việc làm',
    short: 'Vị trí việc làm',
    desc: 'Nhập tệp bộ biểu .xlsx của đơn vị, sửa các con số theo từng bước (sản lượng, tác động, nhu cầu nhân lực, dự báo, phương án) với kết quả tự tính ngay theo đúng công thức của bộ biểu, rồi xuất lại thành tệp mới. Dữ liệu chỉ nằm trong bộ nhớ trình duyệt, không lưu lên hệ thống.',
    tags: ['Nhập tệp → sửa số → xuất tệp', 'Tự tính giờ, người quy đổi PP2', 'Không lưu trên hệ thống'],
    icon: 'FileSpreadsheet', tone: 'sky', badge: 'Mới',
    target: { kind: 'vtvl' },
  },
  {
    id: 'giamsat', route: 'giamsat', group: 'main',
    title: 'Giám sát số Thanh Hóa',
    short: 'Giám sát số',
    desc: 'Quản lý hoạt động giám sát của cơ quan dân cử theo 12 nhóm nghiệp vụ GS-01 đến GS-12: kho nghị quyết cấp xã, danh mục rà soát hằng tháng, thẩm định, giải trình và theo dõi thực hiện kết luận, kiến nghị sau giám sát.',
    tags: ['Luật 121/2025/QH15', '12 nhóm nghiệp vụ', 'Hệ thống riêng'],
    icon: 'ScanSearch', tone: 'slate', badge: 'Mới',
    target: { kind: 'external', url: 'https://sonthkh-alt.github.io/giamsat/' },
  },
  {
    id: 'onedata', route: 'onedata', group: 'main',
    title: 'Một dữ liệu – Không báo cáo lại',
    short: 'Một dữ liệu',
    desc: 'Kho dữ liệu dùng chung hai lớp (kho văn bản, tri thức số + chỉ tiêu có cấu trúc): máy trích xuất số liệu ngay từ văn bản vừa phát hành, công chức chỉ xác nhận; máy soạn báo cáo chuẩn NĐ 30; hỏi - đáp dữ liệu có dẫn nguồn; trang công khai dữ liệu mở. Lần mở đầu có thể chậm 30 - 60 giây do máy chủ miễn phí "ngủ".',
    tags: ['QĐ 2053 · 2176/QĐ-UBND', 'Dữ liệu mở', 'Hệ thống riêng'],
    icon: 'Database', tone: 'orange', badge: 'Mới',
    target: { kind: 'external', url: 'https://onedata-thanhhoa.onrender.com' },
  },
  {
    id: 'lichcongtac', route: 'lichcongtac', group: 'main',
    title: 'Quản lý lịch công tác tuần',
    short: 'Lịch công tác',
    desc: 'Lịch công tác tuần của Thường trực HĐND tỉnh và lãnh đạo các Ban: Văn phòng nhập lịch tuần sau, lãnh đạo duyệt hoặc điều chỉnh, Văn phòng điều xe và in lịch tuần.',
    tags: ['Hằng tuần', 'Duyệt lịch · điều xe', 'Hệ thống riêng'],
    icon: 'CalendarDays', tone: 'teal', badge: 'Mới',
    target: { kind: 'external', url: 'https://calendar-beta-lac.vercel.app' },
  },
  {
    id: 'hr', route: 'canbo', group: 'tool',
    title: 'Quản lý cán bộ (hồ sơ 2C)',
    short: 'Quản lý cán bộ',
    desc: 'Hồ sơ cán bộ theo Mẫu 2C/TCTW-98, nhắc việc nhân sự (nâng lương, nghỉ hưu, hợp đồng, sinh nhật) và theo dõi biên chế.',
    tags: ['Chỉ Quản trị'], icon: 'Users', tone: 'amber',
    target: { kind: 'app', version: 'sonha', tab: 'hr' },
  },
  {
    // adminOnly: Trang chủ và trang Hướng dẫn CHỈ hiện thẻ khi phiên là Quản trị. Ẩn thẻ không phải
    // cơ chế bảo mật — dữ liệu nằm ở dòng hr_data mà RLS (BƯỚC 4) chỉ cho email Quản trị đọc.
    id: 'hoso', route: 'hoso', group: 'tool', adminOnly: true,
    title: 'Hồ sơ cán bộ (dữ liệu QLCCVC tỉnh)',
    short: 'Hồ sơ cán bộ',
    desc: 'Hồ sơ đầy đủ của cán bộ, công chức, người lao động Văn phòng lấy từ Hệ thống quản lý CBCCVC tỉnh (qlccvc.thanhhoa.gov.vn): 13 nhóm thông tin, 30 bảng quá trình, nhắc việc nhân sự, thống kê, xuất Sơ yếu lý lịch 2C và Excel.',
    tags: ['Chỉ Quản trị', 'Dữ liệu QLCCVC', 'Mẫu 2C'], icon: 'FolderLock', tone: 'red', badge: 'Mới',
    target: { kind: 'hoso' },
  },
  {
    id: 'guide', route: 'hotro', group: 'tool',
    title: 'Hướng dẫn & hỗ trợ sử dụng',
    short: 'Hướng dẫn',
    desc: 'Hướng dẫn toàn hệ thống: các phân hệ, tài khoản và phân quyền, cách tính điểm - xếp loại, quy trình và mốc thời gian, cơ sở pháp lý, câu hỏi thường gặp và kênh hỗ trợ.',
    tags: ['Bắt đầu nhanh', 'Cơ sở pháp lý', 'Hỏi đáp'], icon: 'BookOpen', tone: 'sky',
    target: { kind: 'huongdan' },
  },
  {
    id: 'lab', route: 'thunghiem', group: 'tool',
    title: 'Phòng thử nghiệm bộ tiêu chí',
    short: 'Thử nghiệm',
    desc: 'Các phiên bản bộ tiêu chí đang nghiên cứu, thử nghiệm (Cổ điển theo QĐ 1053, Cải tiến, mô hình khu vực công Singapore).',
    tags: ['Nghiên cứu', 'So sánh mô hình'], icon: 'FlaskConical', tone: 'violet',
    target: { kind: 'app', version: 'sg', tab: 'dash' },
    labVersions: ['classic', 'improved', 'sg'],
  },
];

export const moduleByRoute = (r) => MODULES.find((m) => m.route === r) || null;
export const isExternal = (m) => m?.target?.kind === 'external';
export const moduleByVersion = (v) => MODULES.find((m) => m.target.kind === 'app' && m.target.version === v) || null;

// Cơ sở pháp lý hiển thị ở trang chủ.
export const LEGAL_BASIS = [
  { code: 'Nghị định 335/2025/NĐ-CP', desc: 'Đánh giá, xếp loại chất lượng cán bộ, công chức (hiệu lực 01/01/2026).' },
  { code: 'QĐ 1053-QĐ/TU (05/6/2026)', desc: 'Bộ tiêu chí đánh giá, xếp loại cán bộ, công chức tỉnh Thanh Hóa.' },
  { code: 'HD 03-HD/TU (02/7/2026)', desc: 'Kiểm điểm, đánh giá, xếp loại chất lượng hằng quý cán bộ diện BTV Tỉnh ủy quản lý.' },
  { code: 'Khung tiêu chí HĐND 2026 - 2031', desc: 'Đánh giá, xếp loại HĐND cấp tỉnh, cấp xã tỉnh Thanh Hóa (dự thảo).' },
  { code: 'Luật Tổ chức chính quyền địa phương 72/2025/QH15', desc: 'Tổ chức và hoạt động của HĐND các cấp.' },
  { code: 'Nghị quyết 57-NQ/TW', desc: 'Đột phá phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số quốc gia.' },
];
