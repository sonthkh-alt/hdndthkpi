// ============================================================================
//  BỘ TRẢ LỜI CỦA "NGƯỜI HƯỚNG DẪN" — chạy HOÀN TOÀN trong trình duyệt.
//
//  Nguyên tắc: đối chiếu TỪ KHÓA (đã bỏ dấu) của câu hỏi với kho câu trả lời
//  soạn sẵn — KHÔNG gọi AI, KHÔNG gọi máy chủ, vì vậy trả lời tức thì và
//  không tốn một token nào. Câu ngoài kịch bản thì mời sang trợ lý AI
//  (Zalo/Telegram) hoặc trang Hướng dẫn.
//
//  File này THUẦN LOGIC (không React) để kiểm thử được bằng Node.
// ============================================================================

export const CHAT_TELEGRAM = 'https://t.me/hdnd_thanhhoa_bot';
export const CHAT_ZALO = 'https://zalo.me/142053241153738721'; // OA "VP Đoàn ĐBQH và HĐND tỉnh Thanh Hóa"

const DAU = new RegExp('[\\u0300-\\u036f]', 'g');

/** Bỏ dấu tiếng Việt + về chữ thường, để so khớp "biểu quyết" ~ "bieu quyet". */
export const boDau = (s) => String(s || '').toLowerCase().normalize('NFD').replace(DAU, '').replace(/đ/g, 'd');

/** Lời chào mở đầu của người hướng dẫn. */
export const CHAO = {
  id: 'chao',
  // Lời chào để NGẮN. Cơ chế hết lượt tự chuyển sang chat miễn phí vẫn chạy y nguyên,
  // chỉ là không giải thích trước nữa — khi nào chuyển thật thì mới báo (xem NguoiHuongDan.jsx).
  text: 'Xin chào! Tôi là người hướng dẫn của hệ thống.\n'
    + 'Mặc định tôi trả lời bằng AI — miễn phí 3 lượt mỗi ngày.',
  lienKet: [],
};

/** Hết lượt AI miễn phí trong ngày → hướng dẫn đăng ký bot Zalo/Telegram từng bước. */
export const HET_LUOT_AI = {
  id: 'hetLuotAI',
  text: 'Quý vị đã dùng hết số lượt hỏi AI miễn phí trong ngày tại khung chat này. Các câu hỏi về hướng dẫn sử dụng tôi vẫn trả lời miễn phí, không giới hạn.\n'
    + 'Muốn hỏi AI tiếp — không giới hạn chủ đề và đọc được SỐ LIỆU THẬT của hệ thống — mời chuyển sang Zalo hoặc Telegram, đăng ký MỘT lần là dùng được:\n'
    + '1. Bấm nút Zalo hoặc Telegram bên dưới để mở trợ lý.\n'
    + '2. Nhắn: /dangky Họ và tên - Đơn vị công tác\n'
    + '   (ví dụ: /dangky Nguyễn Văn A - Ban Pháp chế)\n'
    + '3. Chờ Quản trị duyệt — trợ lý sẽ nhắn lại ngay khi được duyệt; sau đó quý vị hỏi được tối đa 30 câu mỗi ngày.',
  lienKet: [{ nhan: 'Mở Zalo OA', url: CHAT_ZALO }, { nhan: 'Mở Telegram', url: CHAT_TELEGRAM }],
};

// ---------------------------------------------------------------------------
//  KHO KỊCH BẢN: mỗi mục = bộ từ khóa (đã bỏ dấu) + câu trả lời + liên kết.
//  Điểm so khớp = tổng độ dài các từ khóa tìm thấy (cụm càng dài càng "đắt"),
//  nên "biểu quyết một lần" thắng "một" của mục khác.
// ---------------------------------------------------------------------------
export const KICH_BAN = [
  {
    id: 'phanhe',
    tu: ['phan he', 'chuc nang', 'he thong gom', 'module', 'lam duoc gi', 'co nhung gi', 'gioi thieu he thong'],
    mau: 'Hệ thống gồm những phân hệ nào?',
    text: 'Hệ thống có 10 phân hệ, mở từ Trang chủ:\n'
      + '• Biểu quyết Online (trung tâm) · Đánh giá OKR/KPI · Kiểm điểm đảng viên · Tiêu chí HĐND tỉnh, xã, phường\n'
      + '• Trợ lý AI nghiệp vụ dân cử · Lịch công tác tuần · Giám sát số · Kho dữ liệu dùng chung (onedata)\n'
      + '• Quản lý cán bộ (chỉ Quản trị) · Hướng dẫn & hỗ trợ.\n'
      + 'Bấm thẻ tương ứng trên Trang chủ để vào.',
    lienKet: [{ nhan: 'Xem chi tiết từng phân hệ', url: '#/hotro' }],
  },
  {
    id: 'bieuquyet',
    tu: ['bieu quyet', 'nghi quyet', 'bo phieu', 'la phieu', 'ky hop', 'tan thanh', '82 dai bieu', 'thong qua'],
    mau: 'Biểu quyết online dùng thế nào?',
    text: 'Vào phân hệ Biểu quyết Online, chọn Kỳ họp rồi chọn nội dung, bấm một trong ba nút: Đồng ý · Không đồng ý · Có ý kiến khác. Không cần tài khoản.\n'
      + '• Mỗi đại biểu một lá phiếu, còn mở biểu quyết thì bấm lại để đổi được.\n'
      + '• Kỳ họp có nhiều nghị quyết đang mở thì dùng 3 nút tròn lớn để biểu quyết MỘT LẦN cho tất cả.\n'
      + '• Kết quả tính trên tổng số 82 đại biểu: quá nửa cần 42/82, hai phần ba cần 55/82 phiếu tán thành. Xuất được biên bản Word.\n'
      + 'Muốn biết kết quả kiểm phiếu hiện tại: bật nút [AI] cạnh ô nhập rồi hỏi, ví dụ "Kết quả biểu quyết kỳ họp thứ 5?".',
    lienKet: [{ nhan: 'Mở Biểu quyết Online', url: '#/bieuquyet' }],
  },
  {
    id: 'okr',
    tu: ['okr', 'kpi', 'danh gia can bo', 'cham diem', 'xep loai cong chuc', 'nhom i', 'nhom ii', 'diem thang', 'hang thang'],
    mau: 'Cách tính điểm OKR/KPI?',
    text: 'Phân hệ OKR/KPI chấm hằng THÁNG, thang 100 điểm = Nhóm I tiêu chí chung (tối đa 30đ) + Nhóm II kết quả nhiệm vụ (tối đa 70đ) − điểm trừ.\n'
      + '• Mỗi nhiệm vụ chấm 3 tiêu chí: Số lượng, Chất lượng, Tiến độ → kết quả = trung bình cộng, suy ra mức độ hoàn thành.\n'
      + '• Bốn mức xếp loại: Xuất sắc ≥90 · Tốt ≥70 · Hoàn thành ≥50 · Không hoàn thành <50, kèm điều kiện Điều 8.\n'
      + 'Cán bộ nhập cột Tự đánh giá, cấp trên chấm cột Cấp duyệt (cột dùng để xếp loại).',
    lienKet: [{ nhan: 'Mở Đánh giá OKR/KPI', url: '#/okr' }, { nhan: 'Xem cách tính chi tiết', url: '#/hotro' }],
  },
  {
    id: 'kiemdiem',
    tu: ['kiem diem', 'dang vien', 'theo quy', 'hang quy', 'thuong vu', 'btv', 'tinh uy', '6 truc'],
    mau: 'Kiểm điểm đảng viên chấm thế nào?',
    text: 'Phân hệ Kiểm điểm chấm hằng QUÝ cho 15 đồng chí diện Ban Thường vụ Tỉnh ủy quản lý.\n'
      + '• Thang 100 = Nhóm A tiêu chí chung 30đ (đảm bảo/không đảm bảo) + Nhóm B 70đ theo 6 trục kết quả trọng tâm.\n'
      + '• Mỗi nhiệm vụ chọn Mức độ hoàn thành và Tầm quan trọng; xuất Word đúng Phụ lục 3A và Phụ lục 4.',
    lienKet: [{ nhan: 'Mở Kiểm điểm đảng viên', url: '#/kiemdiem' }],
  },
  {
    id: 'tieuchi',
    tu: ['tieu chi hdnd', 'xa phuong', 'don vi cham', 'tham dinh', 'phu luc i', 'phu luc ii', 'phe duyet ket qua', 'xep loai hdnd'],
    mau: 'Đánh giá tiêu chí HĐND làm ở đâu?',
    text: 'Phân hệ Tiêu chí HĐND đánh giá theo NĂM, theo Khung tiêu chí nhiệm kỳ 2026-2031 (Phụ lục I cấp tỉnh, Phụ lục II cấp xã, phường).\n'
      + '• Đơn vị đăng nhập bằng mã đơn vị + mã truy cập để tự chấm; Thường trực HĐND tỉnh thẩm định, phê duyệt.\n'
      + '• Khách xem được bảng kết quả; trần Xuất sắc 25% số đơn vị. Xuất phiếu Word và bảng tổng hợp Excel.',
    lienKet: [{ nhan: 'Mở Tiêu chí HĐND', url: '#/tieuchi' }],
  },
  {
    id: 'kh1933',
    tu: ['ke hoach 1933', '1933', 'de an hdnd', 'nghi quyet 98', 'nq 98', 'trien khai de an', 'bao cao tuan', 'giao ban', 'tien do nhiem vu', '50 nhiem vu'],
    mau: 'Theo dõi Kế hoạch 1933 (triển khai Đề án HĐND) ở đâu?',
    text: 'Phân hệ "Triển khai Đề án HĐND — Kế hoạch 1933" theo dõi 50 nhiệm vụ, 09 nhóm của Kế hoạch số 1933/KH-TT triển khai Nghị quyết 98/NQ-HĐND.\n'
      + '• Tổng quan: tiến độ chung, việc sắp đến hạn, nhiệm vụ chậm, lộ trình, chỉ tiêu. Danh mục: lọc, tìm, xuất Excel.\n'
      + '• Phân công Văn phòng: phần việc của từng lãnh đạo Văn phòng. Báo cáo tuần: in hoặc xuất Word phục vụ giao ban.\n'
      + '• Khách xem được; người đăng nhập cập nhật trạng thái từng nhiệm vụ.',
    lienKet: [{ nhan: 'Mở Kế hoạch 1933', url: '#/kh1933' }],
  },
  {
    id: 'kiemtra',
    tu: ['kiem tra trinh do', 'trac nghiem', 'kiem tra tin hoc', 'ky nang so', 'nang luc so', 'kiem tra ai', 'sat hach', 'bai kiem tra', 'muc trinh do', 'lam bai thi', 'nghi truong so', 'game', 'tro choi', 'cong chuc so', 'thi thu', 'quan ly van ban va ho so cong viec', 'qlvb'],
    mau: 'Làm bài kiểm tra trình độ tin học, chuyển đổi số, AI ở đâu?',
    text: 'Phân hệ "Kiểm tra trình độ tin học, chuyển đổi số, AI" là bài trắc nghiệm có tính giờ.\n'
      + '• Đăng nhập bằng tài khoản cá nhân Văn phòng cấp (tên + chữ cái đầu của họ, đệm; ví dụ Nguyễn Văn An là annv). Quên mật khẩu thì liên hệ Quản trị.\n'
      + '• Phần chính: THI THỬ ĐỀ CHUẨN 48 CÂU trong 50 phút, ưu tiên câu hỏi gắn với chức danh của bạn.\n'
      + '• 16 chủ đề thuộc 4 lĩnh vực: hệ thống quản lý văn bản và hồ sơ công việc của tỉnh, tin học văn phòng, chuyển đổi số, AI.\n'
      + '• Kết quả xếp Mức 1 - 4, có đáp án và giải thích, lưu trên máy chủ theo tài khoản; xem lại ở tab "Kết quả của tôi" (kết quả của cơ quan chỉ tài khoản quản trị xem được).\n'
      + '• Tải Bộ câu hỏi ôn tập (Word, đáp án ở cuối tệp) bằng nút trên trang chính sau khi đăng nhập.\n'
      + '• Muốn vừa học vừa chơi: game "Nghị trường số – Hành trình công chức số" dùng chung tài khoản, ngân hàng câu hỏi và phần thi thử.',
    lienKet: [{ nhan: 'Vào thi thử 48 câu', url: '#/kiemtra' }, { nhan: 'Học qua game', url: '/nghi-truong-so-cds/' }],
  },
  {
    id: 'troly',
    tu: ['tro ly ai', 'soan thao', 'tham tra du thao', 'bai phat bieu', 'kien nghi cu tri', 'luot goi', 'goi ai', 'soat xet'],
    mau: 'Trợ lý AI soạn thảo văn bản thế nào?',
    text: 'Phân hệ Trợ lý AI nghiệp vụ dân cử có 8 tab: Trợ lý kỳ họp · Soạn thảo văn bản (chuẩn NĐ 30) · Bài phát biểu · Soát xét · Thẩm tra dự thảo · Kiến nghị cử tri · Thư viện tài liệu · Hỏi đáp; kết quả xuất được ra Word.\n'
      + '• Hạn mức gọi AI mỗi ngày: khách 1 lượt, người đã đăng nhập 5 lượt (đặt lại lúc 0 giờ).\n'
      + 'Lưu ý: các chức năng đó gọi AI thật; còn tôi (người hướng dẫn) trả lời miễn phí, không tính vào hạn mức nào.',
    lienKet: [{ nhan: 'Mở Trợ lý AI', url: '#/troly' }],
  },
  {
    id: 'dangnhap',
    tu: ['dang nhap', 'tai khoan', 'mat khau', 'phan quyen', 'quyen gi', 'dung thu', 'khach'],
    mau: 'Đăng nhập bằng tài khoản nào?',
    text: 'Khách không cần đăng nhập vẫn xem được mọi nội dung và thử chấm điểm (không lưu). Tài khoản dùng thử: user@thanhhoa.gov.vn / password.\n'
      + '• Cán bộ đăng nhập bằng email cơ quan để tự đánh giá; Trưởng phòng chấm cột Cấp duyệt; Quản trị toàn quyền.\n'
      + '• Mật khẩu quản trị không được cung cấp qua kênh chat — cần thì liên hệ Văn phòng.',
    lienKet: [{ nhan: 'Đăng nhập', url: '#/okr?login=1' }],
  },
  {
    id: 'lich',
    tu: ['lich cong tac', 'lich tuan', 'xem lich', 'mo lich', 'in lich'],
    mau: 'Xem lịch công tác tuần ở đâu?',
    text: 'Lịch công tác tuần chạy trên hệ thống riêng (tài khoản đăng nhập riêng) — bấm thẻ "Quản lý lịch công tác tuần" trên Trang chủ, hoặc mở thẳng liên kết bên dưới.\n'
      + '• Đối tượng có lịch: 2 Phó Chủ tịch HĐND tỉnh, lãnh đạo Đoàn ĐBQH tỉnh, 4 Ban (Kinh tế - Ngân sách · Pháp chế · Văn hóa - Xã hội · Dân tộc) và lãnh đạo Văn phòng (trực cuối tuần).\n'
      + '• Mỗi mục lịch ghi theo buổi: Sáng · Chiều · Cả ngày · Theo giờ, kèm địa điểm, thành phần; in được lịch tuần.\n'
      + 'Mẹo: cần tra nhanh thì hỏi trợ lý AI trên Zalo/Telegram — bên đó đọc được lịch tuần này và tuần sau.',
    lienKet: [{ nhan: 'Mở Lịch công tác tuần', url: 'https://calendar-beta-lac.vercel.app' }],
  },
  {
    id: 'lichhoi',
    tu: ['lich hom nay', 'lich ngay mai', 'hoi lich', 'lich cua', 'hom nay co lich', 'lich tuan nay', 'lich tuan sau', 'lich lanh dao'],
    mau: 'Hỏi lịch hôm nay của lãnh đạo thế nào?',
    text: 'Muốn tra lịch nhanh, bật nút [AI] cạnh ô nhập rồi hỏi NGAY TẠI ĐÂY (tôi đọc được lịch công tác của TUẦN NÀY và TUẦN SAU, tốn 1 trong 3 lượt AI/ngày), ví dụ:\n'
      + '• "Lịch hôm nay của Phó Chủ tịch Thường trực?"\n'
      + '• "Tuần sau Ban Pháp chế có lịch gì?"\n'
      + '• "Ngày mai có mục lịch nào chờ duyệt không?"\n'
      + 'Hỏi nhiều hơn thì nhắn trợ lý AI trên Zalo/Telegram (30 câu/ngày); lịch xa hơn hai tuần thì mở hệ thống lịch để xem.',
    lienKet: [{ nhan: 'Chat Zalo', url: CHAT_ZALO }, { nhan: 'Chat Telegram', url: CHAT_TELEGRAM }, { nhan: 'Mở hệ thống lịch', url: 'https://calendar-beta-lac.vercel.app' }],
  },
  {
    id: 'lichnhap',
    tu: ['nhap lich', 'dang ky lich', 'them lich', 'duyet lich', 'duyet lich tuan', 'cho duyet', 'tu choi lich', 'dieu chinh lich', 'sua lich'],
    mau: 'Đăng ký lịch mới và duyệt lịch thế nào?',
    text: 'Cán bộ Văn phòng nhập lịch của tuần sau trên hệ thống lịch (thường chốt vào thứ Sáu), dùng tài khoản riêng của hệ thống đó.\n'
      + '• Vòng duyệt: Chờ duyệt → lãnh đạo bấm Đã duyệt, hoặc Đã điều chỉnh (kèm ghi chú), hoặc Từ chối (kèm lý do).\n'
      + '• Mục bị từ chối mà sửa lại thì tự quay về trạng thái Chờ duyệt.\n'
      + 'Việc nhập và duyệt chỉ làm được trong hệ thống lịch; trợ lý AI chỉ ĐỌC lịch, không nhập hay duyệt thay.',
    lienKet: [{ nhan: 'Mở hệ thống lịch', url: 'https://calendar-beta-lac.vercel.app' }],
  },
  {
    id: 'lichxe',
    tu: ['dieu xe', 'xe cong', 'xe rieng', 'xe dung chung', 'trung xe', 'bo tri xe', 'xep xe'],
    mau: 'Xe công được bố trí thế nào?',
    text: 'Việc điều xe làm ngay trong hệ thống lịch: mỗi mục lịch được Văn phòng gắn xe đưa đón.\n'
      + '• Xe riêng gắn cố định với từng Phó Chủ tịch; các xe còn lại dùng chung.\n'
      + '• Một xe bị xếp trùng giờ sẽ được hệ thống cảnh báo ngay khi điều.\n'
      + 'Muốn biết tuần này xe nào đi đâu, hỏi trợ lý AI trên Zalo/Telegram (đọc được 2 tuần lịch kèm xe được điều).',
    lienKet: [{ nhan: 'Mở hệ thống lịch', url: 'https://calendar-beta-lac.vercel.app' }, { nhan: 'Chat Zalo', url: CHAT_ZALO }],
  },
  {
    id: 'giamsat',
    tu: ['giam sat'],
    mau: 'Giám sát số Thanh Hóa là gì?',
    text: 'Giám sát số Thanh Hóa là hệ thống riêng (12 nhóm nghiệp vụ giám sát theo Luật 121/2025/QH15), mở từ thẻ trên Trang chủ.\n'
      + 'Bản demo đang bật chế độ trình diễn — vào là thấy đủ chức năng, không phải đăng nhập.',
    lienKet: [{ nhan: 'Mở Giám sát số', url: 'https://sonthkh-alt.github.io/giamsat/' }],
  },
  {
    id: 'onedata',
    tu: ['onedata', 'mot du lieu', 'khong bao cao lai', 'kho du lieu'],
    mau: 'Kho dữ liệu dùng chung là gì?',
    text: 'Phân hệ "Một dữ liệu – Không báo cáo lại" là kho dữ liệu dùng chung chạy trên hệ thống riêng: trích số liệu từ văn bản, soạn 15 mẫu báo cáo NĐ 30, hỏi đáp có dẫn nguồn.\n'
      + 'Lưu ý: máy chủ gói miễn phí "ngủ" khi vắng người — lần mở đầu có thể chờ 30-60 giây.',
    lienKet: [{ nhan: 'Mở Kho dữ liệu dùng chung', url: 'https://onedata-thanhhoa.onrender.com' }],
  },
  {
    id: 'canbo',
    tu: ['ho so can bo', '2c', 'nhan su', 'bien che', 'nang luong', 'nghi huu', 'them can bo', 'sua ten', 'danh sach can bo'],
    mau: 'Thêm hoặc sửa hồ sơ cán bộ ở đâu?',
    text: 'Toàn bộ danh sách cán bộ quản lý MỘT MỐI ở phân hệ Quản lý cán bộ (hồ sơ 2C) — chỉ Quản trị mở được.\n'
      + '• Muốn thêm người, sửa họ tên/chức vụ/đơn vị thì làm ở đó; hai phân hệ chấm điểm chỉ chấm, không tự sửa danh sách.\n'
      + '• Kèm nhắc việc nhân sự: nâng bậc lương, nghỉ hưu, hết hạn hợp đồng, biên chế.',
    lienKet: [{ nhan: 'Mở Quản lý cán bộ', url: '#/canbo' }],
  },
  {
    id: 'chatbot',
    tu: ['zalo', 'telegram', 'dangky', 'dang ky bot', 'nhan tin', 'tro ly chat', 'hoi qua chat', 'so lieu that'],
    mau: 'Chat với trợ lý AI qua Zalo/Telegram thế nào?',
    text: 'Trợ lý AI trên Zalo/Telegram đọc được SỐ LIỆU THẬT của hệ thống (kỳ đánh giá, tiêu chí HĐND, lịch công tác 2 tuần).\n'
      + '• Lần đầu nhắn tin: gửi "/dangky Họ và tên - Đơn vị" rồi chờ Quản trị duyệt (một lần duy nhất).\n'
      + '• Hạn mức 30 câu hỏi/người/ngày; lệnh bắt đầu bằng "/" không tính.',
    lienKet: [{ nhan: 'Zalo OA của Văn phòng', url: CHAT_ZALO }, { nhan: 'Telegram @hdnd_thanhhoa_bot', url: CHAT_TELEGRAM }],
  },
  {
    id: 'danhba',
    tu: ['so dien thoai', 'dien thoai cua', 'danh ba', 'sdt', 'so may', 'so cua dong chi', 'goi cho dong chi'],
    mau: 'Tra số điện thoại của đại biểu thế nào?',
    text: 'Danh bạ điện thoại (đại biểu HĐND tỉnh + các Ban và Văn phòng) tra qua trợ lý AI trên Zalo hoặc Telegram — đăng ký một lần bằng "/dangky Họ và tên - Đơn vị", được duyệt là hỏi được, ví dụ: "số điện thoại của đồng chí Lê Tiến Lam?".\n'
      + 'Quản trị xem và nhập toàn bộ danh bạ trong phân hệ Quản lý cán bộ → khu vực "Danh bạ điện thoại".',
    lienKet: [{ nhan: 'Chat Zalo', url: CHAT_ZALO }, { nhan: 'Chat Telegram', url: CHAT_TELEGRAM }, { nhan: 'Mở Quản lý cán bộ', url: '#/canbo' }],
  },
  {
    id: 'lienhe',
    tu: ['lien he', 'ho tro', 'dien thoai', 'so may', 'email', 'ai phu trach', 'gap ai', 'hotline'],
    mau: 'Liên hệ ai khi cần hỗ trợ?',
    text: 'Đầu mối hỗ trợ: đồng chí Hà Ngọc Sơn, Phó Chánh Văn phòng — điện thoại 0904 818 886, thư điện tử sonthkh@gmail.com.\n'
      + 'Trang Hướng dẫn & hỗ trợ có đủ: bắt đầu nhanh theo vai trò, cách tính điểm, hỏi đáp thường gặp.',
    lienKet: [{ nhan: 'Gọi 0904 818 886', url: 'tel:0904818886' }, { nhan: 'Trang Hướng dẫn & hỗ trợ', url: '#/hotro' }],
  },
  {
    id: 'xuat',
    tu: ['xuat word', 'xuat excel', 'bien ban', 'tai ve', 'in phieu', 'docx', 'bao cao'],
    mau: 'Xuất phiếu, biên bản ra Word thế nào?',
    text: 'Mỗi phân hệ có nút xuất riêng, tệp tải thẳng về máy:\n'
      + '• Biểu quyết: nút "Xuất biên bản (Word)" ở khối kết quả.\n'
      + '• OKR/KPI và Kiểm điểm: phiếu đánh giá Word + bảng tổng hợp trong tab Đánh giá/Tổng quan.\n'
      + '• Tiêu chí HĐND: phiếu Word từng đơn vị + bảng tổng hợp Excel. Trợ lý AI xuất văn bản chuẩn NĐ 30.',
    lienKet: [],
  },
  {
    id: 'mienphi',
    tu: ['token', 'chi phi', 'mien phi', 'ton tien', 'tra phi', 'mat tien', 'ton phi', 'ton kem'],
    mau: 'Chat ở đây có tốn phí không?',
    text: 'Không. Người hướng dẫn trả lời từ kịch bản soạn sẵn ngay trong trình duyệt — không gọi AI, không tốn token hay lượt nào.\n'
      + 'Chỉ khi dùng Trợ lý AI (web) hoặc hỏi bot Zalo/Telegram thì mới tính vào hạn mức lượt gọi AI trong ngày.',
    lienKet: [],
  },
  {
    id: 'demo',
    tu: ['demo', 'du lieu that khong', 'mo phong', 'that hay gia', 'chinh thuc'],
    mau: 'Số liệu trên hệ thống là thật hay mô phỏng?',
    text: 'Đây là BẢN DEMO thử nghiệm nội bộ: danh sách, điểm số và phần lớn lá phiếu là dữ liệu mô phỏng để minh họa, không phải kết quả chính thức.\n'
      + 'Nếu dùng kết quả vào việc chính thức, cần đối chiếu lại với hồ sơ gốc của cơ quan.',
    lienKet: [],
  },
];

/** Câu trả lời khi không khớp kịch bản nào. */
export const NGOAI_KICH_BAN = {
  id: 'ngoai',
  text: 'Câu này nằm ngoài kịch bản soạn sẵn của tôi. Quý vị có thể:\n'
    + '• Hỏi trợ lý AI qua Zalo hoặc Telegram — bên đó trả lời được câu hỏi mở và đọc được số liệu thật;\n'
    + '• Hoặc xem trang Hướng dẫn & hỗ trợ.\n'
    + 'Quý vị cũng có thể bấm thử các gợi ý bên dưới.',
  lienKet: [
    { nhan: 'Chat Zalo', url: CHAT_ZALO },
    { nhan: 'Chat Telegram', url: CHAT_TELEGRAM },
    { nhan: 'Trang Hướng dẫn', url: '#/hotro' },
  ],
};

/**
 * Tìm câu trả lời cho một câu hỏi. Trả về {id, text, lienKet}.
 * Cách chấm: cộng ĐỘ DÀI các từ khóa xuất hiện trong câu (cụm dài, cụ thể
 * thắng cụm ngắn); không khớp từ nào thì trả lời "ngoài kịch bản".
 */
export function traLoi(cauHoi) {
  const q = ` ${boDau(cauHoi)} `;
  if (!q.trim()) return NGOAI_KICH_BAN;
  let tot = null; let diemTot = 0;
  for (const kb of KICH_BAN) {
    let diem = 0;
    for (const tu of kb.tu) if (q.includes(tu)) diem += tu.length;
    if (diem > diemTot) { diemTot = diem; tot = kb; }
  }
  if (!tot) return NGOAI_KICH_BAN;
  return { id: tot.id, text: tot.text, lienKet: tot.lienKet || [] };
}
