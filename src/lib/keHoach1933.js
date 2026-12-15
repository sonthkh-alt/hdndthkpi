// ============================================================================
//  KẾ HOẠCH SỐ 1933/KH-TT CỦA THƯỜNG TRỰC HĐND TỈNH — TRIỂN KHAI NGHỊ QUYẾT SỐ
//  98/NQ-HĐND NGÀY 26/11/2026 (Đề án "Nâng cao hiệu quả hoạt động của HĐND các cấp
//  tỉnh Thanh Hóa, nhiệm kỳ 2026 - 2031").
//
//  LOGIC THUẦN (Node chạy được, không React, không gọi mạng):
//   • Danh mục 50 nhiệm vụ, 09 nhóm — chép NGUYÊN VĂN cột Nhiệm vụ, Sản phẩm, Thời hạn,
//     Lãnh đạo chỉ đạo, Chủ trì, Phối hợp, Cấp ban hành của Phụ lục Kế hoạch.
//   • Phần cộng thêm của phần mềm (KHÔNG có trong Kế hoạch, ghi rõ để khỏi nhầm):
//       - `ky`   : nhóm thời hạn chính để vẽ biểu đồ (T12 · Q1…Q4 năm 2027 · 2028 · 2029+ · TX).
//       - `moc`  : các mốc có ngày cụ thể suy từ cột Thời hạn, để nhắc việc sắp đến hạn.
//                  "Tháng 12/2026" → 31/12/2026; "quý I/2027" → 31/3/2027; "Năm 2027" → 31/12/2027.
//       - `ldvp` + `vt`: lãnh đạo Văn phòng chỉ đạo và vai trò của Văn phòng — lấy theo DỰ THẢO
//                  Kế hoạch của Văn phòng (bản 60 nhiệm vụ, đối chiếu sang số thứ tự Kế hoạch 1933).
//   • Trạng thái thực hiện do người đăng nhập cập nhật (keHoach1933Store.js); hàm ở đây chỉ
//     TÍNH: quá hạn, sắp đến hạn, thống kê, số liệu báo cáo tuần.
// ============================================================================

export const KE_HOACH = {
  so: '1933/KH-TT',
  ngay: '10/12/2026',
  ten: 'Kế hoạch triển khai thực hiện Nghị quyết số 98/NQ-HĐND ngày 26/11/2026 của HĐND tỉnh thông qua Đề án “Nâng cao hiệu quả hoạt động của Hội đồng nhân dân các cấp tỉnh Thanh Hóa, nhiệm kỳ 2026 - 2031”',
  canCu: 'Nghị quyết số 09-NQ/TU ngày 22/10/2026 của Ban Thường vụ Tỉnh ủy · Kế hoạch hành động số 104-KH/ĐU ngày 04/11/2026 của Ban Chấp hành Đảng bộ HĐND tỉnh · Nghị quyết số 98/NQ-HĐND ngày 26/11/2026 của HĐND tỉnh',
  kyTen: 'KT. Chủ tịch · Phó Chủ tịch Thường trực HĐND tỉnh Lê Tiến Lam',
};

export const NHOM = [
  { ma: 'I', ten: 'Triển khai, phổ biến Đề án' },
  { ma: 'II', ten: 'Xây dựng đội ngũ đại biểu, cán bộ HĐND và cơ quan tham mưu' },
  { ma: 'III', ten: 'Đổi mới tổ chức kỳ họp, nâng cao chất lượng hoạt động quyết định' },
  { ma: 'IV', ten: 'Giám sát, chất vấn, giải trình; theo dõi “đến cùng” việc thực hiện kết luận giám sát' },
  { ma: 'V', ten: 'Dân nguyện, tiếp xúc cử tri, tiếp công dân' },
  { ma: 'VI', ten: 'Chuyển đổi số, xây dựng “HĐND số Thanh Hóa”' },
  { ma: 'VII', ten: 'Tự đánh giá chất lượng hoạt động; khuyến khích đổi mới' },
  { ma: 'VIII', ten: 'Phối hợp trong hệ thống HĐND hai cấp; bảo đảm điều kiện hoạt động' },
  { ma: 'IX', ten: 'Thông tin, tuyên truyền; theo dõi, sơ kết, tổng kết' },
];

// Nhóm thời hạn chính (vẽ biểu đồ, lọc danh mục).
export const KY = [
  { k: 'T12', ten: 'Tháng 12/2026' },
  { k: 'Q1', ten: 'Quý I/2027' },
  { k: 'Q2', ten: 'Quý II/2027' },
  { k: 'Q3', ten: 'Quý III/2027' },
  { k: 'Q4', ten: 'Hết năm 2027' },
  { k: '2028', ten: 'Năm 2028' },
  { k: '2029+', ten: '2029 - 2031' },
  { k: 'TX', ten: 'Thường xuyên, hằng năm' },
];

// Lãnh đạo Văn phòng chỉ đạo phần việc của Văn phòng (theo dự thảo Kế hoạch của Văn phòng).
export const LANH_DAO_VP = [
  { k: 'long', ten: 'Trần Mạnh Long', chucVu: 'Chánh Văn phòng', mang: 'Triển khai, phổ biến Đề án; tổ chức, cán bộ, vị trí việc làm; bồi dưỡng; Quy chế làm việc; danh mục nghị quyết; “Phòng họp thông minh”; Cổng thông tin điện tử' },
  { k: 'son', ten: 'Hà Ngọc Sơn', chucVu: 'Phó Chánh Văn phòng', mang: 'Đầu mối thường trực điều phối Kế hoạch; kỳ họp, hoạt động quyết định; giám sát, theo dõi kết luận; chuyển đổi số; tự đánh giá; phối hợp với HĐND xã, phường; dự toán; tổng hợp, báo cáo' },
  { k: 'manh', ten: 'Lê Văn Mạnh', chucVu: 'Phó Chánh Văn phòng', mang: 'Dân nguyện, tiếp xúc cử tri, tiếp công dân, đơn thư; phần mềm dân nguyện, bản đồ số kiến nghị; thông tin, tuyên truyền' },
];

// Vai trò của Văn phòng ở từng nhiệm vụ.
export const VAI_TRO = {
  ct: { ten: 'Văn phòng chủ trì', ngan: 'Chủ trì' },
  th: { ten: 'Văn phòng tổng hợp trên cơ sở báo cáo của các Ban', ngan: 'Tổng hợp từ các Ban' },
  ph: { ten: 'Phối hợp, phục vụ Ban chủ trì', ngan: 'Phục vụ Ban chủ trì' },
};

// [tt, nhóm, nhiệm vụ, sản phẩm, thời hạn, lãnh đạo chỉ đạo, chủ trì, phối hợp, cấp ban hành, ky, mốc, ldvp, vt]
const D = [
  [1, 'I', 'Phân công Phó Chủ tịch HĐND tỉnh trực tiếp phụ trách thực hiện Đề án', 'Văn bản phân công', 'Tháng 12/2026', 'Chủ tịch HĐND tỉnh', 'Văn phòng', 'Các Ban', 'TT HĐND tỉnh', 'T12', [['2026-12-31', 'Văn bản phân công']], 'long', 'ct'],
  [2, 'I', 'Các Ban, Văn phòng phân công nội bộ thực hiện Kế hoạch', 'Văn bản phân công lãnh đạo Ban phụ trách từng nhiệm vụ; Kế hoạch của Văn phòng', 'Trong 10 ngày kể từ ngày ban hành Kế hoạch', 'PCT Thường trực HĐND tỉnh', 'Các Ban; Văn phòng', 'Các Ban; Văn phòng', 'Trưởng ban; Chánh Văn phòng', 'T12', [['2026-12-20', 'Phân công nội bộ; Kế hoạch của Văn phòng']], 'long', 'ct'],
  [3, 'I', 'Phổ biến, hướng dẫn triển khai Nghị quyết số 98/NQ-HĐND và Đề án đến đại biểu HĐND tỉnh, Thường trực HĐND các xã, phường', 'Hội nghị phổ biến, hướng dẫn triển khai (trực tiếp kết hợp trực tuyến); tài liệu hội nghị', 'Tháng 12/2026', 'Chủ tịch, PCT HĐND tỉnh', 'Văn phòng', 'Các Ban; TT HĐND xã, phường', 'TT HĐND tỉnh (chủ trì hội nghị)', 'T12', [['2026-12-31', 'Hội nghị phổ biến, hướng dẫn triển khai']], 'long', 'ct'],

  [4, 'II', 'Đề xuất cấp có thẩm quyền về quy hoạch, đào tạo, luân chuyển, bố trí cán bộ làm công tác dân cử; kiện toàn chức danh khi có biến động; ưu tiên cán bộ có chuyên môn sâu về đầu tư, tài chính - ngân sách, quy hoạch, đất đai, nội vụ', 'Văn bản đề xuất hằng năm; hồ sơ kiện toàn theo từng trường hợp', 'Hằng năm; khi có biến động', 'Chủ tịch HĐND tỉnh', 'Văn phòng', 'Sở Nội vụ; cơ quan có thẩm quyền quản lý cán bộ', 'Cấp có thẩm quyền theo phân cấp quản lý cán bộ', 'TX', [], 'long', 'ct'],
  [5, 'II', 'Bồi dưỡng chuyên sâu Thường trực HĐND, Trưởng ban, Phó Trưởng ban của HĐND cấp xã', 'Tập huấn đại biểu HĐND cấp xã; bồi dưỡng chuyên sâu Thường trực HĐND, Trưởng ban, Phó Trưởng ban; hồ sơ lớp', 'Bồi dưỡng chuyên sâu (giai đoạn 2027 – 2028)', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Ủy ban Công tác đại biểu của Quốc hội; Trường Chính trị tỉnh; Sở Nội vụ; các Ban; HĐND, UBND xã, phường', 'TT HĐND tỉnh', '2028', [['2028-12-31', 'Hoàn thành bồi dưỡng chuyên sâu giai đoạn 2027 - 2028']], 'long', 'ct'],
  [6, 'II', 'Cập nhật kiến thức hằng năm cho đại biểu HĐND tỉnh và đại biểu HĐND cấp xã', 'Kế hoạch bồi dưỡng hằng năm (có chuyên đề tiếp xúc cử tri, tiếp công dân, xử lý đơn thư); hồ sơ lớp bồi dưỡng', 'Kế hoạch: quý I hằng năm', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Các Ban; Trường Chính trị tỉnh', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Kế hoạch bồi dưỡng năm 2027']], 'long', 'ct'],
  [7, 'II', 'Biên soạn Bộ Sổ tay nghiệp vụ và Ngân hàng tình huống giám sát dành cho HĐND cấp xã; thư viện điện tử kỹ năng đại biểu', 'Bộ Sổ tay; Ngân hàng tình huống; thư viện điện tử trên Hệ thống “HĐND số Thanh Hóa”', 'Quý II/2027; cập nhật thường xuyên', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban (biên soạn nội dung theo lĩnh vực)', 'TT HĐND tỉnh phê duyệt', 'Q2', [['2027-06-30', 'Bộ Sổ tay, Ngân hàng tình huống']], 'son', 'ct'],
  [8, 'II', 'Xây dựng cơ sở dữ liệu đội ngũ Thường trực HĐND, Trưởng ban, Phó Trưởng ban của HĐND cấp xã', 'Cơ sở dữ liệu đội ngũ, cập nhật khi có biến động', 'Năm 2027', 'PCT HĐND tỉnh', 'Văn phòng', 'Sở Nội vụ; TT HĐND xã, phường', 'Văn phòng (báo cáo TT HĐND tỉnh)', 'Q4', [['2027-12-31', 'Cơ sở dữ liệu đội ngũ']], 'son', 'ct'],
  [9, 'II', 'Rà soát, cập nhật vị trí việc làm; cơ sở dữ liệu vị trí việc làm và phương án giao biên chế của Văn phòng giai đoạn 2027 - 2031 theo Kết luận số 107-KL/TW', 'Đề án vị trí việc làm, hồ sơ trình phê duyệt; phương án biên chế', 'Hồ sơ trình: quý I/2027; phương án biên chế: theo tiến độ của Trung ương, của tỉnh', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Sở Nội vụ', 'Cấp có thẩm quyền theo phân cấp quản lý', 'Q1', [['2027-03-31', 'Hồ sơ vị trí việc làm trình phê duyệt']], 'long', 'ct'],
  [10, 'II', 'Đề nghị bố trí công chức chuyên trách hoặc chủ yếu tham mưu, phục vụ HĐND cấp xã trong biên chế được giao', 'Văn bản đề nghị UBND tỉnh; bảng theo dõi xã, phường đã bố trí (100% từ năm 2027)', 'Đề nghị: tháng 01/2027; hoàn thành phân công: quý II/2027', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'UBND tỉnh; Sở Nội vụ; UBND xã, phường', 'UBND tỉnh (chỉ đạo); UBND xã, phường (quyết định phân công)', 'Q1', [['2027-01-31', 'Văn bản đề nghị UBND tỉnh'], ['2027-06-30', '100% xã, phường hoàn thành phân công']], 'son', 'ct'],

  [11, 'III', 'Rà soát, hoàn thiện Quy chế làm việc của HĐND tỉnh và quy trình nội bộ theo nguyên tắc “6 rõ”', 'Báo cáo rà soát Quy chế làm việc (Nghị quyết số 01A/2026/NQ-HĐND) và các quy chế, quy trình liên quan; dự thảo sửa đổi, bổ sung (nếu có)', 'Quý III/2027', 'PCT Thường trực HĐND tỉnh', 'Ban Pháp chế (đầu mối); các Ban', 'Văn phòng', 'HĐND tỉnh (Quy chế làm việc); TT HĐND tỉnh (quy trình nội bộ)', 'Q3', [['2027-09-30', 'Báo cáo rà soát Quy chế làm việc']], 'long', 'ph'],
  [12, 'III', 'Thống nhất danh mục nghị quyết trình HĐND tỉnh hằng năm; rà soát hằng tháng', 'Danh mục nghị quyết (báo cáo Đảng ủy HĐND tỉnh cho ý kiến trước khi thống nhất); kết quả rà soát hằng tháng', 'Dự kiến: quý IV năm trước; thống nhất: trước 31/01 hằng năm; rà soát: hằng tháng', 'PCT Thường trực HĐND tỉnh', 'Các Ban đề xuất, rà soát theo lĩnh vực; Văn phòng tổng hợp trên cơ sở đề nghị của các Ban', 'UBND tỉnh; các sở, ban, ngành; Ủy ban MTTQ Việt Nam tỉnh', 'TT HĐND tỉnh', 'Q1', [['2027-01-31', 'Thống nhất danh mục nghị quyết năm 2027']], 'long', 'th'],
  [13, 'III', 'Ban hành hướng dẫn quy trình thẩm tra, chuyển trọng tâm sang đánh giá tính hợp pháp, sự cần thiết, tính khả thi, tác động chính sách và nguồn lực bảo đảm', 'Văn bản hướng dẫn quy trình thẩm tra, áp dụng từ kỳ họp thường lệ giữa năm 2027', 'Trước 30/4/2027', 'PCT Thường trực HĐND tỉnh', 'Ban Pháp chế (đầu mối); các Ban', 'Văn phòng, Sở Tư pháp', 'TT HĐND tỉnh', 'Q2', [['2027-04-30', 'Hướng dẫn quy trình thẩm tra']], 'son', 'ph'],
  [14, 'III', 'Xây dựng cơ chế rút ngắn quy trình xem xét, quyết định nội dung cấp bách (“làn xanh”), bảo đảm đúng thẩm quyền, trình tự theo quy định của pháp luật', 'Văn bản quy định cơ chế', 'Quý III/2027', 'Chủ tịch HĐND tỉnh', 'Ban Pháp chế', 'Các Ban, Văn phòng; UBND tỉnh', 'TT HĐND tỉnh; HĐND tỉnh (nếu phải sửa Quy chế làm việc)', 'Q3', [['2027-09-30', 'Văn bản quy định cơ chế “làn xanh”']], 'son', 'ph'],
  [15, 'III', 'Kiểm soát 100% hồ sơ trình kỳ họp về thời hạn, chất lượng; không đưa vào chương trình kỳ họp nội dung gửi thẩm tra chậm', 'Bảng theo dõi hồ sơ từng kỳ họp; văn bản thông báo nội dung không đưa vào chương trình; văn bản đề nghị UBND tỉnh đưa tỷ lệ hồ sơ đúng hạn vào đánh giá người đứng đầu cơ quan trình', 'Từng kỳ họp', 'PCT Thường trực HĐND tỉnh', 'Các Ban đề xuất theo lĩnh vực thẩm tra; Văn phòng tổng hợp', 'UBND tỉnh; cơ quan trình', 'TT HĐND tỉnh', 'TX', [], 'son', 'th'],
  [16, 'III', 'Khảo sát thực tiễn, tham vấn chuyên gia, lấy ý kiến đối tượng chịu tác động đối với dự thảo nghị quyết về cơ chế, chính sách trước khi thẩm tra; công khai dự thảo, phản biện xã hội theo quy định', 'Hồ sơ khảo sát, tham vấn kèm báo cáo thẩm tra; thống kê tỷ lệ dự thảo được khảo sát, tham vấn (từ 80% trở lên vào năm 2031)', 'Từng kỳ họp; thống kê hằng năm', 'PCT HĐND tỉnh theo lĩnh vực', 'Các Ban (theo lĩnh vực)', 'UBND tỉnh, cơ quan soạn thảo; Ủy ban MTTQ Việt Nam tỉnh; chuyên gia; Văn phòng', 'Các Ban', 'TX', [], 'son', 'ph'],
  [17, 'III', 'Tổ chức kỳ họp HĐND tỉnh không giấy; đổi mới điều hành theo hướng giảm trình bày, tăng thảo luận, tranh luận, chất vấn; tổ chức kỳ họp chuyên đề khi cần thiết', '100% tài liệu kỳ họp cung cấp điện tử; thống kê thời lượng thảo luận, chất vấn từng kỳ họp, so sánh với kỳ họp tương ứng trước đó', 'Từng kỳ họp, từ năm 2027', 'Chủ tịch HĐND tỉnh', 'Các Ban đề xuất theo lĩnh vực; Văn phòng tổng hợp', 'Các Ban; UBND tỉnh', 'HĐND tỉnh (chương trình kỳ họp)', 'TX', [], 'son', 'th'],
  [18, 'III', 'Hoàn thành “Phòng họp thông minh” của HĐND tỉnh', 'Phòng họp đưa vào sử dụng (hội nghị trực tuyến, biểu quyết có xác thực, điều hành kỳ họp không giấy); biên bản nghiệm thu', 'Năm 2027', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban, Sở KH&CN; Sở Tài chính', 'Cấp có thẩm quyền phê duyệt dự toán', 'Q4', [['2027-12-31', 'Phòng họp thông minh đưa vào sử dụng']], 'long', 'ct'],
  [19, 'III', 'Theo dõi, đánh giá hiệu quả nghị quyết về cơ chế, chính sách sau ban hành; đề xuất điều chỉnh, xử lý nghị quyết chậm triển khai, khó thực hiện, hiệu quả thấp', 'Danh mục nghị quyết đánh giá hằng năm; báo cáo đánh giá chính sách', 'Danh mục: quý I hằng năm; báo cáo: trước kỳ họp thường lệ cuối năm', 'PCT HĐND tỉnh theo lĩnh vực', 'Các Ban (theo lĩnh vực)', 'UBND tỉnh; các sở, ban, ngành; Văn phòng', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Danh mục nghị quyết đánh giá năm 2027'], ['2027-11-30', 'Báo cáo đánh giá chính sách (trước kỳ họp cuối năm)']], 'son', 'ph'],
  [20, 'III', 'Rà soát toàn diện nhiệm vụ, quyền hạn của HĐND tỉnh và HĐND các xã, phường; kiến nghị sửa đổi, bổ sung; trình HĐND tỉnh phân cấp cho HĐND cấp xã những nội dung phù hợp', 'Báo cáo rà soát; văn bản kiến nghị sửa đổi, bổ sung; hồ sơ dự thảo nghị quyết phân cấp (văn bản quy phạm pháp luật, nếu có)', 'Báo cáo rà soát: quý III/2027; trình HĐND tỉnh: kỳ họp thường lệ cuối năm 2027', 'Chủ tịch HĐND tỉnh', 'Ban Pháp chế (đầu mối tổng hợp); các Ban rà soát theo lĩnh vực', 'UBND tỉnh; Sở Tư pháp; Sở Nội vụ; các sở, ngành; TT HĐND xã, phường; Văn phòng', 'HĐND tỉnh', 'Q3', [['2027-09-30', 'Báo cáo rà soát nhiệm vụ, quyền hạn'], ['2027-12-31', 'Trình HĐND tỉnh tại kỳ họp thường lệ cuối năm']], 'son', 'ph'],
  [21, 'III', 'Rà soát “điểm nghẽn” về cơ chế, chính sách để đề xuất nghị quyết chuyên đề; ban hành bộ mẫu hồ sơ, quy trình cho HĐND cấp xã đối với lĩnh vực được phân cấp mạnh', 'Báo cáo rà soát, đề xuất hằng năm; bộ mẫu hồ sơ, quy trình', 'Rà soát: hằng năm; bộ mẫu hồ sơ: năm 2027', 'PCT HĐND tỉnh theo lĩnh vực', 'Các Ban theo lĩnh vực', 'UBND tỉnh; các sở, ngành; Văn phòng', 'TT HĐND tỉnh', 'Q4', [['2027-12-31', 'Bộ mẫu hồ sơ, quy trình cho HĐND cấp xã']], 'son', 'ph'],

  [22, 'IV', 'Ban hành quy trình theo dõi việc thực hiện kết luận, kiến nghị giám sát (phân biệt “đã trả lời”, “đã triển khai”, “đã giải quyết”)', 'Quy trình theo dõi, đôn đốc, tái giám sát', 'Quý II/2027', 'PCT HĐND tỉnh', 'Ban Pháp chế (đầu mối); các Ban', 'Văn phòng (số hóa quy trình trên Hệ thống “HĐND số Thanh Hóa”)', 'TT HĐND tỉnh', 'Q2', [['2027-06-30', 'Quy trình theo dõi, đôn đốc, tái giám sát']], 'son', 'ph'],
  [23, 'IV', 'Rà soát tiến độ thực hiện kết luận, kiến nghị sau giám sát, chất vấn, giải trình; yêu cầu giải trình nội dung quá 06 tháng chưa thực hiện; tái chất vấn, tái giám sát nội dung tiếp tục chậm', 'Báo cáo rà soát; danh mục nội dung yêu cầu giải trình tại phiên họp Thường trực; danh sách nội dung chậm thực hiện công khai hằng năm, gửi cơ quan có thẩm quyền làm căn cứ đánh giá người đứng đầu', '06 tháng/lần (tháng 6 và tháng 12)', 'PCT HĐND tỉnh theo lĩnh vực', 'Các Ban theo lĩnh vực; Văn phòng tổng hợp trên cơ sở báo cáo của các Ban', 'UBND tỉnh; cơ quan chịu sự giám sát', 'TT HĐND tỉnh', 'Q2', [['2027-06-30', 'Rà soát 6 tháng đầu năm'], ['2027-12-31', 'Rà soát 6 tháng cuối năm']], 'son', 'th'],
  [24, 'IV', 'Chất vấn tại kỳ họp; chất vấn, giải trình tại phiên họp Thường trực HĐND tỉnh giữa hai kỳ họp; theo dõi việc thực hiện cam kết sau chất vấn', 'Nghị quyết về chất vấn; kết luận phiên giải trình; báo cáo việc thực hiện cam kết tại kỳ họp tiếp theo', 'Từng kỳ họp, phiên họp', 'Chủ tịch HĐND tỉnh', 'Các Ban theo lĩnh vực; Văn phòng tổng hợp trên cơ sở đề xuất, báo cáo của các Ban', 'UBND tỉnh; cơ quan, người bị chất vấn', 'HĐND tỉnh; TT HĐND tỉnh', 'TX', [], 'son', 'th'],
  [25, 'IV', 'Rà soát nghị quyết của HĐND cấp xã theo danh mục do Thường trực HĐND tỉnh quyết định; giám sát văn bản quy phạm pháp luật của UBND tỉnh', 'Quyết định danh mục rà soát (theo chuyên đề, dấu hiệu, phản ánh, địa bàn, chọn ngẫu nhiên); kết quả rà soát; kiến nghị xử lý văn bản có dấu hiệu trái pháp luật', 'Danh mục: quý I hằng năm, từ năm 2027; giám sát văn bản: thường xuyên', 'PCT Thường trực HĐND tỉnh', 'Ban Pháp chế (đầu mối); các Ban theo lĩnh vực', 'Văn phòng; Sở Tư pháp; TT HĐND xã, phường', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Danh mục rà soát nghị quyết cấp xã năm 2027']], 'son', 'ph'],
  [26, 'IV', 'Tổng hợp kết quả giám sát của HĐND các xã, phường theo nhóm vấn đề', 'Báo cáo tổng hợp (trình bày tại hội nghị giao ban thường niên)', 'Hằng năm', 'PCT HĐND tỉnh theo lĩnh vực', 'Văn phòng', 'Các Ban; TT HĐND xã, phường', 'TT HĐND tỉnh', 'TX', [], 'son', 'ct'],

  [27, 'V', 'Chuẩn hóa quy trình xử lý kiến nghị của cử tri, đơn thư của công dân: thực hiện các quy trình tại Quyết định số 1720/QĐ-TTHĐND ngày 12/11/2026; rà soát, bổ sung theo yêu cầu của Đề án (mã hồ sơ, trạng thái xử lý, công khai, thống kê tỷ lệ)', 'Quy trình xử lý kiến nghị, đơn thư được rà soát, bổ sung (văn bản sửa đổi, bổ sung Quyết định số 1720/QĐ-TTHĐND, nếu cần)', 'Quý II/2027', 'PCT HĐND tỉnh', 'Ban Pháp chế', 'Văn phòng (tiếp nhận, số hóa trên phần mềm); các Ban; Đoàn ĐBQH tỉnh; Ủy ban MTTQ Việt Nam tỉnh', 'TT HĐND tỉnh', 'Q2', [['2027-06-30', 'Quy trình kiến nghị, đơn thư được rà soát, bổ sung']], 'manh', 'ph'],
  [28, 'V', 'Lập danh mục, định danh kiến nghị của cử tri, đơn thư bằng mã số; công khai danh sách, trạng thái xử lý; thống kê riêng tỷ lệ được giải quyết và tỷ lệ được trả lời', 'Danh mục kiến nghị, đơn thư đã gán mã; bộ mã hồ sơ, tiêu chí phân loại kết quả, quy định cập nhật dữ liệu; kiến nghị có mã số, tra cứu bằng mã số hoặc số điện thoại; danh sách công khai trên Cổng thông tin điện tử; báo cáo thống kê từng kỳ họp', 'Danh mục, gán mã; bộ mã, tiêu chí phân loại: quý I/2027; công khai, tra cứu: từ đợt tiếp xúc cử tri trước kỳ họp thường lệ giữa năm 2027', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban, Tổ đại biểu; UBND tỉnh; Ủy ban MTTQ Việt Nam tỉnh', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Danh mục, gán mã; bộ mã, tiêu chí phân loại'], ['2027-06-30', 'Công khai, tra cứu từ đợt tiếp xúc cử tri giữa năm']], 'manh', 'ct'],
  [29, 'V', 'Nâng cấp phần mềm tiếp nhận, xử lý đơn thư và kiến nghị của cử tri', 'Yêu cầu nghiệp vụ; phần mềm được nâng cấp, nhập dữ liệu, vận hành', 'Yêu cầu nghiệp vụ: quý I/2027; nâng cấp, vận hành: quý II/2027', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban, Sở KH&CN', 'Cấp có thẩm quyền phê duyệt dự toán', 'Q1', [['2027-03-31', 'Yêu cầu nghiệp vụ'], ['2027-06-30', 'Phần mềm nâng cấp, vận hành']], 'manh', 'ct'],
  [30, 'V', 'Hình thành bản đồ số phản ánh, kiến nghị của cử tri; mô hình “Cử tri số Thanh Hóa”; đo lường mức độ hài lòng của cử tri', 'Bản đồ số; công cụ khảo sát mức độ hài lòng', 'Năm 2028', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban, Sở KH&CN; các Ban', 'TT HĐND tỉnh', '2028', [['2028-12-31', 'Bản đồ số; công cụ khảo sát mức độ hài lòng']], 'manh', 'ct'],
  [31, 'V', 'Ban hành kế hoạch tiếp xúc cử tri, lịch tiếp công dân hằng năm; phân công Tổ đại biểu theo dõi, giám sát việc giải quyết đơn thư, kiến nghị theo địa bàn; tiếp xúc cử tri chuyên đề, phối hợp giữa đại biểu Quốc hội, đại biểu HĐND tỉnh và đại biểu HĐND cấp xã', 'Kế hoạch tiếp xúc cử tri, lịch tiếp công dân năm 2027; văn bản phân công; kế hoạch tiếp xúc cử tri từng đợt có nội dung chuyên đề', 'Kế hoạch, lịch năm 2027: tháng 12/2026; phân công: quý I/2027; tiếp xúc cử tri: từng đợt', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Tổ đại biểu; Đoàn ĐBQH tỉnh; Ủy ban MTTQ Việt Nam tỉnh; TT HĐND xã, phường', 'TT HĐND tỉnh', 'T12', [['2026-12-31', 'Kế hoạch tiếp xúc cử tri, lịch tiếp công dân năm 2027'], ['2027-03-31', 'Phân công Tổ đại biểu theo địa bàn']], 'manh', 'ct'],
  [32, 'V', 'Lập danh mục, gán mã, theo dõi, đôn đốc đến kết quả cuối cùng đơn thư do Thường trực HĐND tỉnh chuyển', 'Danh mục đơn thư đã gán mã; sổ theo dõi trên phần mềm; văn bản đôn đốc; thống kê tỷ lệ đơn đến hạn được giải quyết dứt điểm (trên 90% vào năm 2031)', 'Danh mục: quý I/2027; theo dõi: thường xuyên; rà soát 06 tháng/lần', 'PCT HĐND tỉnh', 'Văn phòng; Ban Pháp chế', 'UBND tỉnh; Thanh tra tỉnh; cơ quan được chuyển đơn', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Danh mục đơn thư đã gán mã']], 'manh', 'ct'],
  [33, 'V', 'Giám sát việc giải quyết khiếu nại, tố cáo, nhất là vụ việc phức tạp, tồn đọng, kéo dài; đối thoại với công dân khi cần thiết; rà soát vấn đề nổi cộm để kiến nghị hoàn thiện chính sách, pháp luật', 'Danh mục vụ việc theo dõi; kết quả giám sát; kiến nghị xem xét trách nhiệm (nếu có); báo cáo rà soát vấn đề nổi cộm hằng năm', 'Thường xuyên; rà soát 06 tháng/lần', 'PCT HĐND tỉnh', 'Ban Pháp chế; các Ban theo lĩnh vực', 'Văn phòng; UBND tỉnh; Thanh tra tỉnh', 'TT HĐND tỉnh', 'TX', [], 'manh', 'ph'],

  [34, 'VI', 'Phê duyệt Đề án chuyển đổi số của HĐND', 'Đề án (nội dung kỹ thuật, lộ trình, danh mục nền tảng, thiết bị tối thiểu của HĐND cấp xã, trách nhiệm từng cấp, khái toán kinh phí)', 'Quý I/2027', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Các Ban, Sở KH&CN; Sở Tài chính; các Ban', 'TT HĐND tỉnh phê duyệt', 'Q1', [['2027-03-31', 'Đề án chuyển đổi số được phê duyệt']], 'son', 'ct'],
  [35, 'VI', 'Vận hành chính thức Hệ thống “HĐND số Thanh Hóa” tại HĐND tỉnh; triển khai ứng dụng “Đại biểu số Thanh Hóa”', 'Hệ thống, ứng dụng vận hành chính thức; hồ sơ đề xuất cấp độ an toàn hệ thống thông tin; biên bản nghiệm thu', 'Kế hoạch thuê dịch vụ: tháng 4/2027; lựa chọn nhà cung cấp: trước 31/7/2027; vận hành thử: quý IV/2027; vận hành chính thức: trước 31/12/2027', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Các Ban, Sở KH&CN; các Ban', 'Theo quy định về thuê dịch vụ công nghệ số (Nghị định số 224/2026/NĐ-CP)', 'Q4', [['2027-04-30', 'Kế hoạch thuê dịch vụ'], ['2027-07-31', 'Lựa chọn nhà cung cấp'], ['2027-12-31', 'Vận hành thử, vận hành chính thức']], 'son', 'ct'],
  [36, 'VI', 'Chuẩn hóa các nhóm dữ liệu cốt lõi của hoạt động HĐND', 'Danh mục dữ liệu cốt lõi; dữ liệu được chuẩn hóa', 'Hết năm 2027', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban (xác nhận dữ liệu theo lĩnh vực); cơ quan chủ trì cơ sở dữ liệu dùng chung', 'TT HĐND tỉnh (danh mục dữ liệu)', 'Q4', [['2027-12-31', 'Dữ liệu cốt lõi được chuẩn hóa']], 'son', 'ct'],
  [37, 'VI', 'Triển khai sản phẩm dùng chung đến 100% HĐND xã, phường; kỳ họp không giấy tại 100% HĐND phường; bảng điều khiển (Dashboard)', 'Sản phẩm vận hành tại xã, phường; tập huấn, hỗ trợ vận hành, cập nhật dữ liệu; kết quả tổ chức kỳ họp không giấy; Dashboard', 'Năm 2028', 'PCT HĐND tỉnh', 'Văn phòng', 'HĐND, UBND xã, phường; Sở KH&CN', 'TT HĐND tỉnh', '2028', [['2028-12-31', 'Sản phẩm dùng chung đến 100% xã, phường']], 'son', 'ct'],
  [38, 'VI', 'Thí điểm “Trợ lý AI dân cử” tại một số Ban và xã, phường', 'Quy định sử dụng trí tuệ nhân tạo; kết quả thí điểm; đề xuất nhân rộng', 'Quy định: năm 2027; thí điểm: năm 2028; nhân rộng sau sơ kết', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban; một số xã, phường', 'TT HĐND tỉnh (quy định; phạm vi thí điểm)', 'Q4', [['2027-12-31', 'Quy định sử dụng trí tuệ nhân tạo'], ['2028-12-31', 'Kết quả thí điểm']], 'son', 'ct'],
  [39, 'VI', 'Nâng cấp Cổng thông tin điện tử của Đoàn ĐBQH và HĐND tỉnh, liên kết với trang thông tin điện tử các xã, phường', 'Cổng thông tin điện tử được nâng cấp', 'Năm 2028', 'PCT HĐND tỉnh', 'Văn phòng', 'UBND xã, phường; Sở KH&CN', 'Cấp có thẩm quyền phê duyệt dự toán', '2028', [['2028-12-31', 'Cổng thông tin điện tử được nâng cấp']], 'long', 'ct'],
  [40, 'VI', 'Kết nối, khai thác dữ liệu dùng chung của tỉnh theo phân quyền; xử lý văn bản điện tử', '100% HĐND xã, phường kết nối, khai thác dữ liệu dùng chung; văn bản được xử lý điện tử', 'Kết nối dữ liệu: hết năm 2029; xử lý văn bản điện tử: năm 2031', 'PCT HĐND tỉnh', 'Văn phòng', 'Cơ quan chủ trì cơ sở dữ liệu dùng chung; HĐND xã, phường', 'TT HĐND tỉnh', '2029+', [['2029-12-31', '100% xã, phường kết nối dữ liệu dùng chung'], ['2031-12-31', 'Văn bản được xử lý điện tử']], 'son', 'ct'],

  [41, 'VII', 'Ban hành hướng dẫn tự đánh giá theo Bộ chỉ số (chỉ số thành phần mỗi cấp, nguồn dữ liệu, minh chứng, quy đổi đối với xã miền núi, biên giới, biểu mẫu, thời gian)', 'Văn bản hướng dẫn tự đánh giá, áp dụng từ năm công tác 2027', 'Quý I/2027 (trước 31/3/2027); cập nhật: chậm nhất 15/11 hằng năm', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Các Ban; TT HĐND xã, phường', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Hướng dẫn tự đánh giá'], ['2027-11-15', 'Cập nhật hướng dẫn cho năm công tác']], 'son', 'ct'],
  [42, 'VII', 'Tự đánh giá chất lượng hoạt động của HĐND tỉnh hằng năm', 'Báo cáo tự đánh giá (các Ban chấm điểm phần việc được phân công; Thường trực họp thống nhất điểm, mức kết quả)', 'Kỳ họp thường lệ cuối năm, từ năm công tác 2027', 'Chủ tịch HĐND tỉnh', 'Các Ban chấm điểm phần việc phụ trách; Văn phòng tổng hợp chung', 'Các Ban; Văn phòng', 'TT HĐND tỉnh (báo cáo HĐND tỉnh, Ban Thường vụ Tỉnh ủy)', 'Q4', [['2027-12-31', 'Báo cáo tự đánh giá năm 2027']], 'son', 'th'],
  [43, 'VII', 'Tổng hợp, phân tích kết quả tự đánh giá của HĐND các xã, phường; công khai kết quả tổng hợp tại hội nghị giao ban thường niên', 'Báo cáo tổng hợp, phân tích (không đánh giá, xếp loại HĐND cấp xã)', 'Hằng năm, từ năm công tác 2027 (Phiếu tự đánh giá cấp xã gửi trước 15/12)', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban; TT HĐND xã, phường', 'TT HĐND tỉnh', 'TX', [['2027-12-15', 'Nhận Phiếu tự đánh giá của HĐND xã, phường']], 'son', 'ct'],

  [44, 'VIII', 'Phân công thành viên Thường trực, Trưởng ban, Phó Trưởng ban các Ban và lãnh đạo Văn phòng theo dõi, hỗ trợ HĐND từng cụm xã, phường', 'Văn bản phân công', 'Quý I/2027', 'Chủ tịch HĐND tỉnh', 'Văn phòng', 'Các Ban', 'TT HĐND tỉnh', 'Q1', [['2027-03-31', 'Văn bản phân công theo dõi cụm xã, phường']], 'son', 'ct'],
  [45, 'VIII', 'Giao ban định kỳ với Thường trực HĐND các xã, phường (toàn tỉnh, khu vực, chuyên đề); hỗ trợ nghiệp vụ theo cụm; trao đổi kinh nghiệm với Thường trực HĐND các tỉnh, thành phố', 'Hội nghị giao ban thường niên; hội nghị chuyên đề; đoàn học tập kinh nghiệm', 'Hằng năm; tập trung năm 2028 (sơ kết) và năm 2031 (tổng kết)', 'Chủ tịch HĐND tỉnh', 'Các Ban đề xuất nội dung theo lĩnh vực; Văn phòng tổng hợp trên cơ sở đề xuất của các Ban', 'Các Ban; TT HĐND xã, phường', 'TT HĐND tỉnh', 'TX', [], 'son', 'th'],
  [46, 'VIII', 'Lập dự toán kinh phí thực hiện Đề án hằng năm; đề nghị bố trí theo phân kỳ tại Phụ lục IV Đề án', 'Dự toán hằng năm', 'Theo thời gian xây dựng dự toán ngân sách hằng năm', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Sở Tài chính; Sở KH&CN', 'HĐND tỉnh quyết định dự toán', 'TX', [], 'son', 'ct'],

  [47, 'IX', 'Truyền hình trực tiếp hoặc trực tuyến các phiên khai mạc, bế mạc, thảo luận kinh tế - xã hội và chất vấn tại kỳ họp thường lệ; nâng cao chất lượng chuyên trang, chuyên mục về hoạt động dân cử', 'Các phiên được truyền hình; chuyên trang, chuyên mục', 'Mỗi kỳ họp thường lệ; thường xuyên', 'PCT HĐND tỉnh', 'Văn phòng', 'Cơ quan báo chí của tỉnh; HĐND xã, phường', 'TT HĐND tỉnh', 'TX', [], 'manh', 'ct'],
  [48, 'IX', 'Cung cấp thông tin định kỳ về kết quả hoạt động của HĐND, kết quả giải quyết kiến nghị của cử tri, kết luận giám sát phục vụ công tác thông tin, tuyên truyền', 'Tài liệu thông tin', '06 tháng/lần', 'PCT HĐND tỉnh', 'Văn phòng', 'Các Ban, cơ quan báo chí của tỉnh; các cơ quan có liên quan', 'Văn phòng (báo cáo TT HĐND tỉnh)', 'TX', [], 'manh', 'ct'],
  [49, 'IX', 'Theo dõi, đôn đốc, tổng hợp kết quả thực hiện Kế hoạch; báo cáo lồng ghép trong báo cáo công tác của Thường trực HĐND tỉnh', 'Bảng theo dõi tiến độ 51 nhiệm vụ (cập nhật hằng quý); nội dung trong báo cáo công tác 06 tháng, năm; báo cáo của Tổ đại biểu (trước 20/12 hằng năm)', 'Tháng 6 và tháng 12 hằng năm', 'PCT Thường trực HĐND tỉnh', 'Văn phòng', 'Các Ban; Tổ đại biểu', 'TT HĐND tỉnh', 'TX', [['2027-06-30', 'Báo cáo kết quả 6 tháng đầu năm'], ['2027-12-31', 'Báo cáo kết quả năm 2027']], 'son', 'ct'],
  [50, 'IX', 'Sơ kết, tổng kết thực hiện Đề án', 'Báo cáo của Thường trực HĐND tỉnh kèm theo phụ lục kết quả thực hiện Đề án', 'Sơ kết: năm 2028; tổng kết: năm 2031', 'Chủ tịch HĐND tỉnh', 'Văn phòng', 'Các Ban; UBND tỉnh; các cơ quan liên quan; TT HĐND xã, phường', 'TT HĐND tỉnh (báo cáo HĐND tỉnh)', '2028', [['2028-12-31', 'Sơ kết Đề án'], ['2031-12-31', 'Tổng kết Đề án']], 'son', 'ct'],
];

// Lưu ý chỉ ra chỗ văn bản đã ban hành tự lệch (giữ NGUYÊN VĂN, chỉ ghi chú — không tự sửa văn bản).
export const LUU_Y = {
  49: 'Cột Sản phẩm của Kế hoạch ghi "51 nhiệm vụ" trong khi danh mục có 50 nhiệm vụ.',
};

const chuTriNhom = (s) => (s.startsWith('Văn phòng') ? 'vp' : s.startsWith('Ban Pháp chế') ? 'bpc' : 'ban');

export const NHIEM_VU = D.map(([tt, nhom, ten, sanPham, thoiHan, chiDao, chuTri, phoiHop, capBanHanh, ky, moc, ldvp, vt]) => ({
  tt, nhom, ten, sanPham, thoiHan, chiDao, chuTri, phoiHop, capBanHanh, ky,
  moc: moc.map(([han, viec]) => ({ han, viec })),
  ldvp, vt, ct: chuTriNhom(chuTri),
}));

export const CHU_TRI = [
  { k: 'vp', ten: 'Văn phòng chủ trì' },
  { k: 'ban', ten: 'Các Ban chủ trì' },
  { k: 'bpc', ten: 'Ban Pháp chế đầu mối' },
];

// Các mốc, sản phẩm trọng tâm (mục II.2 của Kế hoạch) — để vẽ lộ trình.
export const LO_TRINH = [
  { ky: 'Tháng 12/2026', mau: 'cam', viec: ['Phân công PCT HĐND tỉnh phụ trách Đề án', 'Các Ban, Văn phòng phân công nội bộ', 'Hội nghị phổ biến; hướng dẫn HĐND xã, phường xây dựng kế hoạch', 'Kế hoạch tiếp xúc cử tri, lịch tiếp công dân năm 2027'] },
  { ky: 'Quý I/2027', mau: 'do', viec: ['Danh mục nghị quyết năm 2027 (trước 31/01)', 'Phê duyệt Đề án chuyển đổi số', 'Hướng dẫn tự đánh giá (trước 31/3)', 'Bộ mã, tiêu chí phân loại kiến nghị, đơn thư', 'Phân công theo dõi, hỗ trợ cụm xã, phường', '100% xã, phường có kế hoạch thực hiện Đề án'] },
  { ky: 'Quý II/2027', mau: 'do', viec: ['Hướng dẫn quy trình thẩm tra (trước 30/4)', 'Quy trình theo dõi kết luận, kiến nghị giám sát', 'Rà soát quy trình kiến nghị, đơn thư', 'Bộ Sổ tay nghiệp vụ, Ngân hàng tình huống giám sát', 'Nâng cấp phần mềm kiến nghị cử tri', '100% xã, phường có công chức tham mưu HĐND'] },
  { ky: 'Quý III - IV/2027', mau: 'xanh', viec: ['Báo cáo rà soát nhiệm vụ, quyền hạn HĐND hai cấp', 'Cơ chế “làn xanh”; rà soát Quy chế làm việc', '“Phòng họp thông minh” hoàn thành', '“HĐND số” vận hành chính thức (trước 31/12)', 'Trình HĐND tỉnh phân cấp cho HĐND cấp xã', 'Tự đánh giá năm công tác 2027'] },
  { ky: 'Năm 2028', mau: 'xanh', viec: ['Sản phẩm dùng chung, kỳ họp không giấy đến xã, phường', 'Bản đồ số kiến nghị của cử tri', 'Thí điểm “Trợ lý AI dân cử”', 'Nâng cấp Cổng thông tin điện tử', 'Sơ kết Đề án'] },
  { ky: '2029 - 2031', mau: 'xam', viec: ['Hết 2029: 100% xã, phường kết nối dữ liệu dùng chung', '2031: xử lý văn bản điện tử', '2031: tổng kết Đề án'] },
];

export const CHI_TIEU = [
  { so: '100%', viec: 'tài liệu kỳ họp HĐND tỉnh cung cấp điện tử (từ 2027)', nv: 17 },
  { so: '100%', viec: 'xã, phường có công chức tham mưu, phục vụ HĐND (2027)', nv: 10 },
  { so: '100%', viec: 'xã, phường dùng sản phẩm số dùng chung (2028)', nv: 37 },
  { so: '100%', viec: 'xã, phường kết nối dữ liệu dùng chung (hết 2029)', nv: 40 },
  { so: '≥ 80%', viec: 'dự thảo nghị quyết cơ chế, chính sách được khảo sát, tham vấn (2031)', nv: 16 },
  { so: '> 90%', viec: 'đơn đến hạn do Thường trực chuyển được giải quyết dứt điểm (2031)', nv: 32 },
];

export const CO_CHE = [
  { moc: '10 ngày', viec: 'Trưởng các Ban, Chánh Văn phòng phân công lãnh đạo, phòng phụ trách từng nhiệm vụ' },
  { moc: 'Hằng quý', viec: 'Văn phòng cập nhật bảng theo dõi tiến độ các nhiệm vụ' },
  { moc: '06 tháng', viec: 'Thường trực nghe báo cáo tại phiên họp; lồng ghép báo cáo công tác 6 tháng, năm' },
  { moc: 'Trước 20/12', viec: 'Tổ đại biểu báo cáo kết quả với Thường trực HĐND tỉnh hằng năm' },
  { moc: '2028 · 2031', viec: 'Sơ kết, tổng kết; báo cáo HĐND tỉnh' },
];

// ---------------------------------------------------------------------------
// TRẠNG THÁI THỰC HIỆN (người đăng nhập cập nhật)
// ---------------------------------------------------------------------------
export const TRANG_THAI = [
  { k: 'chua', ten: 'Chưa triển khai', ngan: 'Chưa triển khai' },
  { k: 'dang', ten: 'Đang thực hiện', ngan: 'Đang thực hiện' },
  { k: 'xong', ten: 'Hoàn thành', ngan: 'Hoàn thành' },
  { k: 'cham', ten: 'Chậm, vướng mắc', ngan: 'Chậm, vướng mắc' },
];
const TT_HOP_LE = new Set(TRANG_THAI.map((x) => x.k));
export const trangThaiTen = (k) => (TRANG_THAI.find((x) => x.k === k) || TRANG_THAI[0]).ten;

export const MAX_GHI_CHU = 600;
export const MAX_NHAT_KY = 400;
export const EMPTY_KH = { tt: {}, nhatKy: [], deNghi: {}, capNhat: '' };

const chuoi = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const laNgayISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s);

/**
 * Chuẩn hóa dữ liệu trạng thái theo DANH SÁCH TRẮNG — thêm trường mới thì PHẢI khai ở đây,
 * nếu không trường đó bị gọt mất ngay lúc lưu và lúc nạp (bài học "danh bạ lưu xong thì biến mất").
 */
export function chuanHoaKH(d) {
  const tt = {};
  const goc = d && typeof d.tt === 'object' && d.tt ? d.tt : {};
  for (const nv of NHIEM_VU) {
    const x = goc[nv.tt] || goc[String(nv.tt)];
    if (!x || typeof x !== 'object') continue;
    if (!TT_HOP_LE.has(x.t)) continue;
    tt[nv.tt] = {
      t: x.t,
      g: chuoi(x.g, MAX_GHI_CHU),
      ngay: laNgayISO(x.ngay) ? x.ngay : '',
      nguoi: chuoi(x.nguoi, 80),
    };
  }
  const nhatKy = (Array.isArray(d?.nhatKy) ? d.nhatKy : [])
    .filter((e) => e && Number.isInteger(e.nv) && e.nv >= 1 && e.nv <= NHIEM_VU.length && TT_HOP_LE.has(e.t) && laNgayISO(e.ngay))
    .map((e) => ({ nv: e.nv, t: e.t, g: chuoi(e.g, MAX_GHI_CHU), ngay: e.ngay, nguoi: chuoi(e.nguoi, 80) }))
    .slice(-MAX_NHAT_KY);
  const deNghi = {};
  if (d && typeof d.deNghi === 'object' && d.deNghi) {
    for (const [k, v] of Object.entries(d.deNghi)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'string') deNghi[k] = v.slice(0, 2000);
  }
  return { tt, nhatKy, deNghi, capNhat: laNgayISO(d?.capNhat) ? d.capNhat : '' };
}

/** Ghi một lần cập nhật trạng thái (THUẦN — trả bản mới, không sửa bản cũ). */
export function apCapNhat(doc, nv, { t, g = '' }, nguoi = '', luc = new Date().toISOString()) {
  const d = chuanHoaKH(doc);
  if (!TT_HOP_LE.has(t) || !NHIEM_VU.some((x) => x.tt === nv)) return d;
  const ghi = chuoi(g, MAX_GHI_CHU);
  d.tt[nv] = { t, g: ghi, ngay: luc, nguoi: chuoi(nguoi, 80) };
  d.nhatKy = [...d.nhatKy, { nv, t, g: ghi, ngay: luc, nguoi: chuoi(nguoi, 80) }].slice(-MAX_NHAT_KY);
  d.capNhat = luc;
  return d;
}

// ---------------------------------------------------------------------------
// NGÀY THÁNG (tính theo ngày lịch, chuỗi YYYY-MM-DD giờ Việt Nam)
// ---------------------------------------------------------------------------
export function homNayVN(now = new Date()) {
  return new Date(now.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}
const toUTC = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const tuUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
export const congNgay = (s, n) => tuUTC(toUTC(s) + n * 86400000);
export const soNgay = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);
export const cuoiThang = (s) => { const [y, m] = s.split('-').map(Number); return tuUTC(Date.UTC(y, m, 0)); };
export const ngayVN = (s) => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
/** Thứ Hai của tuần chứa ngày s. */
export function dauTuan(s) {
  const dow = new Date(toUTC(s)).getUTCDay(); // 0 = Chủ nhật
  return congNgay(s, dow === 0 ? -6 : 1 - dow);
}

// ---------------------------------------------------------------------------
// TÍNH TOÁN TRẠNG THÁI, THỐNG KÊ
// ---------------------------------------------------------------------------
export const hanCuoi = (nv) => (nv.moc.length ? nv.moc[nv.moc.length - 1].han : null);

/** Trạng thái hiển thị: trạng thái đã cập nhật + cờ QUÁ HẠN (mốc cuối đã qua mà chưa hoàn thành). */
export function trangThaiCua(nv, doc, homNay) {
  const x = doc?.tt?.[nv.tt];
  const t = x?.t || 'chua';
  const han = hanCuoi(nv);
  const quaHan = t !== 'xong' && !!han && han < homNay;
  const mocToi = nv.moc.find((m) => m.han >= homNay) || null;
  return { t, quaHan, mocToi, g: x?.g || '', ngay: x?.ngay || '', nguoi: x?.nguoi || '', daCapNhat: !!x };
}

/** Bốn nhóm cho thanh tiến độ: xong · dang · cham (gồm cả quá hạn) · chua. */
export function nhomHienThi(st) {
  if (st.t === 'xong') return 'xong';
  if (st.t === 'cham' || st.quaHan) return 'cham';
  if (st.t === 'dang') return 'dang';
  return 'chua';
}

export function thongKe(doc, homNay, ds = NHIEM_VU) {
  const r = { tong: ds.length, xong: 0, dang: 0, cham: 0, chua: 0, quaHan: 0, daCapNhat: 0 };
  for (const nv of ds) {
    const st = trangThaiCua(nv, doc, homNay);
    r[nhomHienThi(st)] += 1;
    if (st.quaHan) r.quaHan += 1;
    if (st.daCapNhat) r.daCapNhat += 1;
  }
  r.phanTram = r.tong ? Math.round((r.xong / r.tong) * 100) : 0;
  return r;
}

export const demTheo = (ds, khoa) => ds.reduce((acc, nv) => { acc[nv[khoa]] = (acc[nv[khoa]] || 0) + 1; return acc; }, {});

/** Mốc có ngày nằm trong [tu, den], của nhiệm vụ chưa hoàn thành — sắp xếp theo ngày. */
export function mocTrongKhoang(doc, tu, den, homNay = tu, ds = NHIEM_VU) {
  const out = [];
  for (const nv of ds) {
    const st = trangThaiCua(nv, doc, homNay);
    if (st.t === 'xong') continue;
    for (const m of nv.moc) if (m.han >= tu && m.han <= den) out.push({ nv, moc: m, st });
  }
  return out.sort((a, b) => (a.moc.han < b.moc.han ? -1 : a.moc.han > b.moc.han ? 1 : a.nv.tt - b.nv.tt));
}

/** Cửa sổ "việc sắp đến hạn": tới hết 14 ngày tới, nhưng không ngắn hơn hết tháng hiện tại
 *  (thời hạn "Tháng 12/2026" được tính là 31/12 nên phải hiện ngay từ đầu tháng). */
export const denHanToi = (homNay, ngay = 14) => {
  const a = congNgay(homNay, ngay);
  const b = cuoiThang(homNay);
  return a > b ? a : b;
};

// ---------------------------------------------------------------------------
// LỌC, TÌM KIẾM
// ---------------------------------------------------------------------------
export const boDau = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function locNhiemVu(doc, homNay, { tim = '', nhom = '', ky = '', ct = '', ldvp = '', trangThai = '' } = {}) {
  const q = boDau(tim).trim();
  return NHIEM_VU.filter((nv) => {
    if (nhom && nv.nhom !== nhom) return false;
    if (ky && nv.ky !== ky) return false;
    if (ct && nv.ct !== ct) return false;
    if (ldvp && nv.ldvp !== ldvp) return false;
    if (trangThai && nhomHienThi(trangThaiCua(nv, doc, homNay)) !== trangThai) return false;
    if (q) {
      const chu = boDau(`${nv.tt} ${nv.ten} ${nv.sanPham} ${nv.chuTri} ${nv.phoiHop} ${nv.thoiHan}`);
      if (!q.split(/\s+/).every((w) => chu.includes(w))) return false;
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// PHẦN VIỆC CỦA TỪNG LÃNH ĐẠO VĂN PHÒNG
// ---------------------------------------------------------------------------
export function phanViec(k) {
  const ds = NHIEM_VU.filter((nv) => nv.ldvp === k);
  return { ds, vaiTro: demTheo(ds, 'vt'), ky: demTheo(ds, 'ky'), nhom: demTheo(ds, 'nhom') };
}

/** Các mốc trong một năm của danh sách nhiệm vụ (để vẽ dải "mốc phải bảo đảm"). */
export function mocTrongNam(ds, nam) {
  const out = [];
  for (const nv of ds) for (const m of nv.moc) if (m.han.startsWith(String(nam))) out.push({ nv: nv.tt, han: m.han, viec: m.viec });
  return out.sort((a, b) => (a.han < b.han ? -1 : a.han > b.han ? 1 : a.nv - b.nv));
}

// ---------------------------------------------------------------------------
// BÁO CÁO TUẦN (giao ban hằng tuần)
// ---------------------------------------------------------------------------
export function baoCaoTuan(doc, homNay) {
  const d = chuanHoaKH(doc);
  const tu = dauTuan(homNay);
  const den = congNgay(tu, 6);
  const tk = thongKe(d, homNay);

  // Kết quả trong tuần: lần cập nhật CUỐI của từng nhiệm vụ trong tuần.
  const cuoi = new Map();
  for (const e of d.nhatKy) {
    const ngay = homNayVN(new Date(e.ngay));
    if (ngay >= tu && ngay <= den) cuoi.set(e.nv, e);
  }
  const ketQua = [...cuoi.values()].sort((a, b) => a.nv - b.nv)
    .map((e) => ({ nv: NHIEM_VU[e.nv - 1], t: e.t, g: e.g, ngay: e.ngay, nguoi: e.nguoi }));

  const cham = NHIEM_VU.map((nv) => ({ nv, st: trangThaiCua(nv, d, homNay) }))
    .filter(({ st }) => st.t === 'cham' || st.quaHan);

  const toi = mocTrongKhoang(d, homNay, denHanToi(homNay), homNay);

  return { tu, den, homNay, tk, ketQua, cham, toi, deNghi: d.deNghi[tu] || '' };
}
