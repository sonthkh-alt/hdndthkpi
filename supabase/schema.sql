-- =====================================================================
--  HỆ THỐNG ĐÁNH GIÁ KPI — LƯỢC ĐỒ CƠ SỞ DỮ LIỆU (Supabase / PostgreSQL)
--  Chạy trong: Supabase Dashboard -> SQL Editor -> New query -> Run
-- =====================================================================
--  PHÂN QUYỀN giờ quản lý NGAY TRONG TRANG WEB (không cần bảng riêng):
--    - Mặc định mọi người đăng nhập là "Cán bộ".
--    - Quản trị gốc: email trong BOOTSTRAP_ADMIN_EMAILS (src/App.jsx),
--      hiện là sonthkh@gmail.com.
--    - Quản trị vào tab "Đánh giá", đặt Email + Phòng + Vai trò cho từng cán bộ.
--  Vì vậy file này chỉ còn 2 phần: bảng dữ liệu, và (tùy chọn) siết bảo mật.
-- ---------------------------------------------------------------------
--  ĐĂNG NHẬP BẰNG MẬT KHẨU: không cần bảng riêng. Mật khẩu do Supabase Auth
--  quản lý trong auth.users; cờ "đã tạo mật khẩu" lưu ở user_metadata.pw_set.
--    - Lần đầu: người dùng nhận liên kết qua email (magic link) -> đăng nhập
--      -> ứng dụng bắt tạo mật khẩu (updateUser{ password, data:{ pw_set:true } }).
--    - Các lần sau: đăng nhập bằng email + mật khẩu (signInWithPassword).
--    - Provider Email/Password của Supabase bật sẵn theo mặc định (không cần SQL).
-- ---------------------------------------------------------------------

-- BƯỚC 1. Bảng lưu trạng thái theo kỳ (an toàn chạy lại nhiều lần)
create table if not exists app_state (
  id text primary key,           -- 'state_2026_6' (mỗi kỳ một dòng), hoặc 'main' (bản cũ)
  data jsonb,
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------
-- BƯỚC 2 (TÙY CHỌN, LÀM CUỐI CÙNG). Siết bảo mật: chỉ người ĐÃ ĐĂNG NHẬP
-- mới đọc/ghi dữ liệu. ⚠️ Chỉ chạy SAU KHI đã bật đăng nhập Email và đăng
-- nhập vào app thành công, nếu không app sẽ không đọc được dữ liệu.
-- ---------------------------------------------------------------------
alter table app_state enable row level security;

drop policy if exists "demo_all" on app_state;            -- gỡ chính sách công khai cũ
drop policy if exists "app_state_auth_all" on app_state;
create policy "app_state_auth_all" on app_state
  for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Cho phép MỌI NGƯỜI (kể cả KHÁCH chưa đăng nhập) ĐỌC riêng dòng cấu hình hiển thị
-- phiên bản (id = 'version_cfg') — để khách cũng nhận thiết lập ẨN/HIỆN & ĐỔI TÊN
-- phiên bản do Quản trị đặt. Ghi (insert/update) vẫn yêu cầu đăng nhập như trên.
drop policy if exists "version_cfg_public_read" on app_state;
create policy "version_cfg_public_read" on app_state
  for select using (id = 'version_cfg');

-- Khôi phục tạm (mở lại công khai) nếu cần xử lý sự cố:
--   drop policy if exists "app_state_auth_all" on app_state;
--   create policy "demo_all" on app_state for all using (true) with check (true);

-- ---------------------------------------------------------------------
-- BƯỚC 3. BỘ ĐẾM LƯỢT TRUY CẬP TRANG WEB (id = 'visit_counter')
--  ⚠️ CẦN CHẠY đoạn này trong Supabase Dashboard -> SQL Editor để footer
--  hiển thị "Lượt truy cập". Hàm security definer chạy với quyền chủ bảng
--  (bỏ qua RLS) nên KHÁCH chưa đăng nhập cũng cộng đếm được, nhưng chỉ
--  cộng +1 vào đúng dòng 'visit_counter' — không mở quyền ghi gì khác.
-- ---------------------------------------------------------------------
create or replace function visit_hit()
returns bigint
language sql
security definer
set search_path = public
as $$
  insert into app_state (id, data, updated_at)
  values ('visit_counter', jsonb_build_object('count', 1), now())
  on conflict (id) do update
    set data = jsonb_build_object('count', coalesce((app_state.data->>'count')::bigint, 0) + 1),
        updated_at = now()
  returning (data->>'count')::bigint;
$$;

grant execute on function visit_hit() to anon, authenticated;

-- Cho phép mọi người ĐỌC số lượt truy cập (không cần đăng nhập).
drop policy if exists "visit_counter_public_read" on app_state;
create policy "visit_counter_public_read" on app_state
  for select using (id = 'visit_counter');

-- ---------------------------------------------------------------------
-- BƯỚC 4. HỒ SƠ CÁN BỘ (module Quản lý cán bộ, id = 'hr_data')
--  ⚠️ NÊN CHẠY: hồ sơ cán bộ chứa dữ liệu cá nhân nhạy cảm (ngày sinh, số
--  CCCD, số sổ BHXH, quan hệ gia đình). Chính sách "app_state_auth_all" ở
--  BƯỚC 2 cho MỌI tài khoản đã đăng nhập đọc/ghi MỌI dòng — nghĩa là cán bộ
--  thường vẫn có thể đọc 'hr_data' nếu gọi thẳng API (giao diện chỉ ẩn tab,
--  không phải cơ chế bảo mật). Đoạn dưới siết lại: chỉ email Quản trị mới
--  đọc/ghi được dòng 'hr_data'.
--  👉 Sửa danh sách email trong hai chỗ dưới cho khớp thực tế.
--  ⛔ (16/11/2026) KHÔNG tạo tài khoản admin@thanhhoa.gov.vn với mật khẩu "Admin123" trên
--     máy chủ: mật khẩu đó nằm công khai trong mã nguồn (src/lib/auth.js), ai đọc mã cũng
--     đăng nhập được. Đăng nhập "admin" vẫn dùng được ở chế độ "quản trị cục bộ" (dữ liệu
--     chỉ trên trình duyệt). Đã lỡ tạo thì XÓA hoặc ĐỔI MẬT KHẨU trong Authentication → Users.
--     Dữ liệu nhân sự (hr_data) nay khóa theo MÃ TÀI KHOẢN ở BƯỚC 12 — chạy BƯỚC 12 thay đoạn dưới.
-- ---------------------------------------------------------------------
-- Loại 'hr_data' ra khỏi chính sách chung (RLS cộng dồn kiểu OR nên phải sửa
-- chính sách cũ, thêm chính sách mới là không đủ để siết).
drop policy if exists "app_state_auth_all" on app_state;
create policy "app_state_auth_all" on app_state
  for all
  using (auth.role() = 'authenticated' and id <> 'hr_data')
  with check (auth.role() = 'authenticated' and id <> 'hr_data');

drop policy if exists "hr_data_admin_only" on app_state;
create policy "hr_data_admin_only" on app_state
  for all
  using (id = 'hr_data' and lower(coalesce(auth.jwt() ->> 'email', '')) in ('sonthkh@gmail.com', 'admin@thanhhoa.gov.vn'))
  with check (id = 'hr_data' and lower(coalesce(auth.jwt() ->> 'email', '')) in ('sonthkh@gmail.com', 'admin@thanhhoa.gov.vn'));

-- 📌 Từ 16/11/2026 dòng 'hr_data' còn chứa khóa "hoSo" = HỒ SƠ ĐẦY ĐỦ lấy từ Hệ thống quản lý
--    CBCCVC tỉnh (phân hệ #/hoso: số định danh, gia đình, tài sản, lương, sức khỏe…). Đây là lý do
--    BƯỚC 4 là BẮT BUỘC trước khi nhập dữ liệu đó: chưa chạy thì MỌI tài khoản đăng nhập đều
--    đọc được toàn bộ hồ sơ qua API. Phân hệ cố ý không tạo dòng riêng vì dòng mới sẽ rơi vào
--    chính sách chung "app_state_auth_all" ở trên.
-- Nếu chưa chạy BƯỚC 4: module Quản lý cán bộ vẫn hoạt động (theo chính sách
-- BƯỚC 2), nhưng hồ sơ KHÔNG được bảo vệ trước tài khoản đăng nhập khác.

-- ---------------------------------------------------------------------
-- BƯỚC 5. MODULE "ĐÁNH GIÁ TIÊU CHÍ HĐND TỈNH, XÃ, PHƯỜNG" (id = 'tc_data')
--  ⚠️ CẦN CHẠY để HĐND các xã, phường (KHÔNG có tài khoản Supabase) đăng nhập
--  bằng MÃ ĐƠN VỊ + MÃ TRUY CẬP và lưu được phiếu tự đánh giá lên máy chủ.
--  Chưa chạy: module vẫn dùng được nhưng phiếu chỉ lưu trên trình duyệt của đơn vị.
--
--  Cách bảo vệ: mã truy cập KHÔNG lưu bản rõ — chỉ lưu chuỗi băm SHA-256 của
--  "mã đơn vị::mã truy cập" trong units[].hash. Vì vậy dòng 'tc_data' có thể cho
--  đọc công khai (đơn vị cần đọc để đăng nhập và xem phiếu của mình) mà không lộ
--  mã truy cập. Việc GHI đi qua hàm tc_unit_save: hàm tự kiểm tra chuỗi băm và
--  CHỈ ghi đè đúng phiếu của đơn vị đó, không cho ghi bất cứ dữ liệu nào khác.
-- ---------------------------------------------------------------------
drop policy if exists "tc_data_public_read" on app_state;
create policy "tc_data_public_read" on app_state
  for select using (id = 'tc_data');

create or replace function tc_unit_save(p_code text, p_hash text, p_year text, p_record jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  d jsonb;
  u jsonb;
  k text;
begin
  select data into d from app_state where id = 'tc_data';
  if d is null then return false; end if;

  -- Tìm đơn vị theo mã + đối chiếu chuỗi băm mã truy cập
  select elem into u
  from jsonb_array_elements(coalesce(d->'units', '[]'::jsonb)) elem
  where lower(elem->>'code') = lower(p_code)
    and elem->>'hash' = p_hash
    and coalesce((elem->>'active')::boolean, true)
  limit 1;
  if u is null then return false; end if;

  k := (u->>'id') || '::' || p_year;
  d := jsonb_set(d, array['evals', k], p_record, true);
  update app_state set data = d, updated_at = now() where id = 'tc_data';
  return true;
end;
$$;

grant execute on function tc_unit_save(text, text, text, jsonb) to anon, authenticated;

-- Ghi chú: dòng 'tc_data' được TẠO khi Quản trị (Thường trực HĐND tỉnh) đăng nhập
-- vào module và thêm đơn vị đầu tiên (ghi qua chính sách app_state_auth_all).

-- ---------------------------------------------------------------------
-- BƯỚC 6. KHÁCH ĐỌC ĐƯỢC BẢNG ĐIỂM CÁC KỲ (id bắt đầu bằng 'state_')
--  ⚠️ CẦN CHẠY. Đây là BẢN DEMO: dữ liệu trong máy chủ được coi như dữ liệu
--  chính thống, ai vào xem cũng phải thấy GIỐNG NHAU. Trước đây khách (chưa
--  đăng nhập) không đọc được 'state_…' nên giao diện phải dựng danh sách mẫu
--  tại chỗ -> khách và quản trị nhìn thấy hai danh sách khác nhau.
--
--  Mở quyền ĐỌC (select), KHÔNG mở quyền ghi: khách vẫn không sửa được gì,
--  mọi thao tác ghi vẫn phải đăng nhập (chính sách app_state_auth_all).
--
--  ⚠️ KHI CHUYỂN SANG DÙNG THẬT: xóa chính sách này (bảng điểm sẽ chỉ dành cho
--     người đã đăng nhập):  drop policy "state_public_read" on app_state;
--  Hồ sơ cán bộ 'hr_data' KHÔNG nằm trong diện này (vẫn khóa theo BƯỚC 4).
-- ---------------------------------------------------------------------
drop policy if exists "state_public_read" on app_state;
create policy "state_public_read" on app_state
  for select using (starts_with(id, 'state_'));

-- ---------------------------------------------------------------------
-- GHI CHÚ 7. PHÂN HỆ "TRỢ LÝ AI NGHIỆP VỤ DÂN CỬ" (id = 'vb_data')
--  KHÔNG cần chạy thêm SQL. Dòng 'vb_data' (kiến nghị cử tri + thư viện tài
--  liệu) dùng đúng chính sách app_state_auth_all ở BƯỚC 2: chỉ tài khoản ĐÃ
--  ĐĂNG NHẬP mới đọc/ghi được.
--
--  ⚠️ CỐ Ý KHÔNG mở đọc công khai như 'state_…' và 'tc_data', vì kiến nghị cử
--     tri có TÊN NGƯỜI DÂN và địa bàn. Khách vào phân hệ sẽ thấy danh sách
--     trống — đúng như thiết kế, đừng "sửa" bằng cách thêm policy public read.
--
--  Chức năng gọi AI (/api/troly) có HẠN MỨC theo ngày đếm ở PHÍA MÁY CHỦ
--  (api/_lib/hanMuc.js, dòng app_state id='troly_quota'): khách 1 lượt/ngày,
--  người đăng nhập 5 lượt/ngày — vì mỗi lượt gọi đều tốn tiền khóa API.
--  Máy chủ cần: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (bộ đếm ghi bỏ qua
--  RLS) và một khóa AI. /api/doctext (trích chữ từ tệp) chạy tại chỗ, không
--  tốn tiền AI nên mở cho cả khách và không tính vào hạn mức.
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- BƯỚC 8. PHÂN HỆ "BIỂU QUYẾT ONLINE" (id = 'bq_data')
--  ⚠️ NÊN CHẠY nếu muốn nhiều máy cùng bỏ phiếu và thấy CHUNG một kết quả.
--  Chưa chạy thì phân hệ vẫn dùng được nhưng lá phiếu chỉ nằm trên máy đang
--  bấm (giao diện có báo rõ điều này).
--
--  • Cho ĐỌC công khai: đại biểu và người dự họp xem kết quả không cần đăng nhập.
--  • GHI: chỉ qua hàm bq_vote() dưới đây — hàm chỉ sửa ĐÚNG một lá phiếu của
--    một đại biểu trong một phiên, không cho ghi đè cả dòng dữ liệu.
--  • Quản lý phiên (trình nội dung mới, khóa/mở, xóa) vẫn cần đăng nhập
--    (chính sách app_state_auth_all ở BƯỚC 2).
-- ---------------------------------------------------------------------
drop policy if exists "bq_data_public_read" on app_state;
create policy "bq_data_public_read" on app_state
  for select using (id = 'bq_data');

create or replace function bq_vote(p_phien text, p_ma text, p_chon text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_data jsonb;
  v_idx int;
begin
  -- Chỉ nhận ba lựa chọn hợp lệ và mã đại biểu đúng dạng DB01..DB99.
  if p_chon not in ('dongY', 'khongDongY', 'yKienKhac') then
    raise exception 'Lua chon khong hop le';
  end if;
  if p_ma !~ '^DB[0-9]{2}$' then
    raise exception 'Ma dai bieu khong hop le';
  end if;

  select data into v_data from app_state where id = 'bq_data' for update;
  if v_data is null then
    raise exception 'Chua co phien bieu quyet nao';
  end if;

  -- Tìm vị trí phiên trong mảng data->'phien'
  select i - 1 into v_idx
  from jsonb_array_elements(v_data->'phien') with ordinality as t(p, i)
  where p->>'id' = p_phien
  limit 1;

  if v_idx is null then
    raise exception 'Khong tim thay phien bieu quyet';
  end if;
  -- Phiên đã khóa thì không nhận thêm phiếu.
  if (v_data->'phien'->v_idx->>'trangThai') = 'dong' then
    raise exception 'Phien bieu quyet da khoa';
  end if;

  v_data := jsonb_set(
    v_data,
    array['phien', v_idx::text, 'phieu', p_ma],
    jsonb_build_object('chon', p_chon, 'moPhong', false, 'luc', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')),
    true
  );

  update app_state
     set data = jsonb_set(v_data, '{updatedAt}', to_jsonb(to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))),
         updated_at = now()
   where id = 'bq_data';
end;
$$;

grant execute on function bq_vote(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- BƯỚC 9. PHÂN HỆ "SỔ TAY AI" (id = 'st_data')
--  ⚠️ NÊN CHẠY nếu muốn cán bộ, công chức và đại biểu TRA CỨU ĐƯỢC mà không
--  phải đăng nhập. Chưa chạy thì phân hệ vẫn mở được nhưng khách chỉ thấy bản
--  trên máy mình, không thấy kho sổ tay dùng chung.
--
--  • Cho ĐỌC công khai: theo ghi chú của nhiệm vụ đăng ký, sổ tay "chỉ nạp văn
--    bản CÔNG KHAI, không mật" nên nội dung ở đây không có gì phải che.
--  • GHI vẫn phải đăng nhập (chính sách app_state_auth_all ở BƯỚC 2): chỉ cán
--    bộ có tài khoản mới thêm/sửa nguồn, đánh dấu đã kiểm tra, ban hành Quy tắc.
--  • Nếu sau này cơ quan muốn đóng lại thì chỉ cần DROP policy này; giao diện
--    tự lùi về chế độ "khách chỉ xem bản trên máy".
--
--  ⚠️ TUYỆT ĐỐI KHÔNG nạp tài liệu có độ mật, dự thảo chưa công bố hay thông
--     tin cá nhân vào dòng này — nó đọc được công khai.
-- ---------------------------------------------------------------------
drop policy if exists "st_data_public_read" on app_state;
create policy "st_data_public_read" on app_state
  for select using (id = 'st_data');

-- ---------------------------------------------------------------------
-- BƯỚC 10. PHÂN HỆ "TỦ SÁCH" (id = 'sach_data')
--  ⚠️ NÊN CHẠY: tủ sách là nơi GIỚI THIỆU sách nên khách vào xem được là đúng
--  mục đích. Chưa chạy thì phân hệ vẫn mở được nhưng khách chỉ thấy bộ khởi
--  tạo nằm trên máy mình, không thấy các đầu sách Văn phòng đã thêm.
--
--  • Cho ĐỌC công khai: dòng này chỉ chứa phần giới thiệu (tên sách, tóm tắt,
--    mục lục, đường dẫn tệp) — không có dữ liệu cá nhân.
--  • GHI vẫn phải đăng nhập (chính sách app_state_auth_all ở BƯỚC 2).
--
--  ⚠️ Bản toàn văn KHÔNG nằm ở đây mà là tệp tĩnh trong public/sach/ — tệp đặt
--     ở đó là CÔNG KHAI với mọi người, bất kể cờ "Cho phép đọc, tải toàn văn"
--     trong phân hệ. Cờ đó chỉ quyết định giao diện có hiện nút Đọc/Tải hay
--     không. Sách chưa muốn phát hành thì ĐỪNG đặt tệp vào public/sach/.
-- ---------------------------------------------------------------------
drop policy if exists "sach_data_public_read" on app_state;
create policy "sach_data_public_read" on app_state
  for select using (id = 'sach_data');

-- ---------------------------------------------------------------------
-- BƯỚC 11. PHÂN HỆ "BỘ BIỂU VỊ TRÍ VIỆC LÀM" — KHÔNG CÒN CẦN CHẠY
--  ⚠️ Phân hệ này đã được dựng lại (04/11/2026) theo hướng KHÔNG lưu dữ liệu
--  trên máy chủ: người dùng nhập tệp bộ biểu .xlsx, sửa các con số ngay trong
--  trình duyệt rồi xuất lại thành tệp mới. Dữ liệu CHỈ nằm trong bộ nhớ của
--  trình duyệt, tắt thẻ là mất — không có dòng app_state nào cho phân hệ này.
--
--  Vì vậy các dòng/chính sách cũ (vtvl_data, vtvl_dv_%, vtvl_ma, vtvl_quota)
--  KHÔNG còn được dùng. Nếu trước đây đã chạy bước này thì gỡ như sau
--  (không bắt buộc; để lại cũng không ảnh hưởng gì):
--
--    drop policy if exists "vtvl_data_public_read" on app_state;
--    delete from app_state where id = 'vtvl_data' or id like 'vtvl_dv_%'
--       or id in ('vtvl_ma', 'vtvl_quota');
--
--  ⚠️ Lệnh delete ở trên XÓA VĨNH VIỄN bộ biểu các đơn vị đã nhập trước đây.
--  Chỉ chạy khi đã chắc chắn không cần nữa.

-- ---------------------------------------------------------------------
drop policy if exists "vtvl_data_public_read" on app_state;
create policy "vtvl_data_public_read" on app_state
  for select using (id = 'vtvl_data' or id like 'vtvl\_dv\_%');

-- =====================================================================
-- BƯỚC 12 (16/11/2026). SIẾT DỮ LIỆU NHÂN SỰ — ⚠️ BẮT BUỘC CHẠY
-- ---------------------------------------------------------------------
--  Dòng 'hr_data' chứa hồ sơ đầy đủ lấy từ Hệ thống quản lý CBCCVC tỉnh (số
--  định danh, gia đình, tài sản, lương, sức khỏe của 45 người). Rà soát bảo mật
--  phát hiện:
--   (1) BƯỚC 4 cho cả email admin@thanhhoa.gov.vn đọc dòng này — mà mật khẩu
--       "Admin123" của tài khoản đó nằm CÔNG KHAI trong mã nguồn (src/lib/auth.js)
--       và trong chính ghi chú BƯỚC 4. Ai đọc mã cũng đăng nhập được.
--   (2) Khóa theo EMAIL yếu hơn khóa theo MÃ TÀI KHOẢN: đăng ký tài khoản đang mở,
--       email chưa có ai dùng (như admin@…) có thể bị người khác chiếm.
--  Đoạn dưới thay BƯỚC 4: chỉ ĐÚNG MỘT tài khoản (sonthkh@gmail.com, mã tài khoản
--  bên dưới) đọc/ghi được 'hr_data'. Mã tài khoản (uuid) không phải bí mật — biết
--  mã cũng không đăng nhập được. Muốn thêm người: Authentication → Users → sao chép
--  User UID → thêm vào danh sách `in (...)` ở cả hai dòng.
-- ---------------------------------------------------------------------
drop policy if exists "app_state_auth_all" on app_state;
create policy "app_state_auth_all" on app_state
  for all
  using (auth.role() = 'authenticated' and id <> 'hr_data')
  with check (auth.role() = 'authenticated' and id <> 'hr_data');

drop policy if exists "hr_data_admin_only" on app_state;
create policy "hr_data_admin_only" on app_state
  for all
  using (id = 'hr_data' and auth.uid() in ('719526a4-1ce7-4aa4-bfa3-7afa07e31e87'::uuid))
  with check (id = 'hr_data' and auth.uid() in ('719526a4-1ce7-4aa4-bfa3-7afa07e31e87'::uuid));

-- TỰ KIỂM sau khi chạy: chỉ được thấy ĐÚNG HAI chính sách nhắc tới hr_data như trên,
-- và KHÔNG chính sách nào khác (kể cả *_public_read) cho đọc hr_data.
--   select policyname, cmd, qual from pg_policies where tablename = 'app_state' order by 1;
-- Việc NÊN làm thêm trong Supabase Dashboard (không làm được bằng SQL ở đây):
--   • Authentication → Users: XÓA hoặc ĐỔI MẬT KHẨU tài khoản admin@thanhhoa.gov.vn (nếu đã tạo).
--   • Authentication → Sign In / Providers: TẮT "Allow new users to sign up" — đang MỞ, ai cũng
--     tự tạo được tài khoản và GHI được mọi dòng khác của app_state (chính sách chung ở trên).
--     Cán bộ mới thì Quản trị mời qua "Invite user".

-- ---------------------------------------------------------------------
-- BƯỚC 13 (23/11/2026). KHO RIÊNG TƯ CỦA TỦ SÁCH — bản thảo chỉ Quản trị đọc
-- ---------------------------------------------------------------------
--  Sách chưa phát hành (vd Tập 3, bản thảo lấy ý kiến góp ý) KHÔNG được đặt vào
--  public/sach/ (công khai với mọi người) và KHÔNG vào kho mã (kho mã công khai).
--  Tệp PDF nằm trong Supabase Storage, bucket 'sach-rieng' KHÔNG công khai; chỉ
--  ĐÚNG mã tài khoản dưới đây (cùng tài khoản với BƯỚC 12) đọc/ghi được. Khách
--  và mọi tài khoản đăng nhập khác bị Storage từ chối, kể cả khi gọi thẳng API.
--  Chưa chạy bước này: nút "Tải tệp PDF lên" ở #/tusach báo "chưa có kho riêng tư".
--  Muốn thêm người đọc: thêm User UID vào `in (...)` ở cả hai dòng VÀ thêm email
--  vào NHAN_SU_EMAILS trong src/lib/auth.js (để giao diện hiện nút).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sach-rieng', 'sach-rieng', false, 52428800, array['application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/pdf'];

drop policy if exists "sach_rieng_admin_only" on storage.objects;
create policy "sach_rieng_admin_only" on storage.objects
  for all
  using (bucket_id = 'sach-rieng' and auth.uid() in ('719526a4-1ce7-4aa4-bfa3-7afa07e31e87'::uuid))
  with check (bucket_id = 'sach-rieng' and auth.uid() in ('719526a4-1ce7-4aa4-bfa3-7afa07e31e87'::uuid));

-- TỰ KIỂM: bucket phải có public = false, và chỉ MỘT chính sách nhắc tới 'sach-rieng'.
--   select id, public from storage.buckets where id = 'sach-rieng';
--   select policyname, cmd, qual from pg_policies where schemaname = 'storage' and tablename = 'objects';

-- ---------------------------------------------------------------------
-- BƯỚC 14 (15/12/2026). PHÂN HỆ "TRIỂN KHAI ĐỀ ÁN HĐND — KẾ HOẠCH 1933" (#/kh1933)
-- ---------------------------------------------------------------------
--  Dòng app_state id = 'kh1933_data' giữ TRẠNG THÁI THỰC HIỆN 50 nhiệm vụ của Kế hoạch
--  số 1933/KH-TT (trạng thái, ghi chú, nhật ký cập nhật, ô "đề nghị cho ý kiến" của báo cáo
--  tuần). Danh mục nhiệm vụ nằm cố định trong mã (src/lib/keHoach1933.js), không ở đây.
--  Chính sách dưới đây cho KHÁCH (chưa đăng nhập) ĐỌC dòng này để xem tiến độ; GHI vẫn phải
--  đăng nhập (chính sách chung app_state_auth_all ở BƯỚC 2).
--  Chưa chạy bước này: người đăng nhập vẫn cập nhật và xem được; khách thấy mọi nhiệm vụ ở
--  trạng thái "Chưa triển khai".
--  ⚠️ Vì khách đọc được: ô ghi chú là nội dung CÔNG KHAI — không ghi nội dung mật, dự thảo
--     chưa công bố, thông tin cá nhân. Muốn đóng lại: drop policy "kh1933_data_public_read".
-- ---------------------------------------------------------------------
drop policy if exists "kh1933_data_public_read" on app_state;
create policy "kh1933_data_public_read" on app_state
  for select using (id = 'kh1933_data');

-- ---------------------------------------------------------------------
-- BƯỚC 15 (18/12/2026). PHÂN HỆ "KIỂM TRA TRÌNH ĐỘ TIN HỌC, CHUYỂN ĐỔI SỐ, AI" (#/kiemtra)
-- ---------------------------------------------------------------------
--  Các dòng của phân hệ (từ 22/12/2026 có TÀI KHOẢN NGƯỜI HỌC):
--    kt_tk_<tên đăng nhập>             tài khoản: họ tên, đơn vị, chức vụ, MẬT KHẨU ĐÃ BĂM
--    kt_kq_<tên đăng nhập>_<ngày>_<mã> bài đã nộp (dòng cũ kt_kq_<ngày>_<mã> còn SỐ ĐIỆN THOẠI)
--    kt_hs_<tên đăng nhập>             tiến trình game của từng người
--    kt_quota, kt_dn_sai               đếm bài nộp trong ngày, đếm lần nhập sai mật khẩu
--  Tất cả CHỈ do hàm máy chủ api/kiemtra.js, api/taikhoan.js đọc/ghi bằng khóa bí mật (bỏ qua RLS); Quản trị xem
--  danh sách qua chính hàm đó (phiên Supabase có email trong KIEMTRA_ADMIN_EMAILS, hoặc tài khoản người học trong KT_TK_QUAN_TRI đã đổi mật khẩu).
--  Đoạn dưới loại mọi dòng 'kt_…' khỏi chính sách chung để KHÔNG tài khoản đăng nhập nào
--  đọc thẳng (hoặc SỬA) được kết quả, tài khoản, mật khẩu băm của người khác qua API Supabase. Giữ nguyên phần loại trừ
--  'hr_data' của BƯỚC 12 (chạy bước này SAU BƯỚC 12).
--  Chưa chạy bước này: phân hệ vẫn chạy đủ, nhưng mọi tài khoản đã đăng nhập đều đọc được
--  và sửa được các dòng trên — CẦN CHẠY trước khi cho cả cơ quan dùng tài khoản.
--  ⚠️ '\_' trong LIKE = dấu gạch dưới THẬT (không có '\' thì '_' khớp ký tự bất kỳ).
-- ---------------------------------------------------------------------
drop policy if exists "app_state_auth_all" on app_state;
create policy "app_state_auth_all" on app_state
  for all
  using (auth.role() = 'authenticated' and id <> 'hr_data' and id not like 'kt\_%')
  with check (auth.role() = 'authenticated' and id <> 'hr_data' and id not like 'kt\_%');
-- TỰ KIỂM: không chính sách nào (kể cả *_public_read) cho đọc các dòng 'kt_%'.
--   select policyname, cmd, qual from pg_policies where tablename = 'app_state' order by 1;
