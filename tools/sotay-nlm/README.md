# Sổ tay AI → Gemini Notebook (NotebookLM)

Công cụ tạo **06 notebook** (mỗi sổ tay một notebook) và **nạp các văn bản nguồn** qua
**máy chủ MCP chính thức của Google** — `https://notebook.googleapis.com/mcp`
(Gemini Notebook API, bản xem trước). NotebookLM nay được Google gọi là *Gemini Notebook*;
địa chỉ dùng vẫn là `notebook.google.com`.

Chạy trên **máy của người lập sổ tay**. Trang web và máy chủ Vercel không chạy được việc này:
Google chỉ nhận mã truy cập OAuth của chính người chủ notebook, không có khóa API.

## Công cụ làm gì — và không làm gì

| Làm | Không làm (API chưa có) |
|---|---|
| Tạo notebook đặt tên theo mã + tên sổ tay, ví dụ `ST-03 Hoạt động giám sát` | **Chia sẻ** notebook — vẫn phải mở từng notebook, chia sẻ theo quyền *chỉ xem* |
| Nạp trang web có toàn văn (`create_source`) | Xóa notebook, xóa nguồn |
| Tải tệp `.pdf` / `.docx` từ đường dẫn công khai rồi tải lên (`upload_source`, tệp trên 4 MB đi qua REST) | Hỏi đáp thay người dùng |
| Chờ Google xử lý, ghi tệp `ket-qua-nlm.json` | Tự đánh dấu hiệu lực, "đã kiểm tra" |

Chỉ **đường dẫn công khai** trong danh mục nguồn được gửi lên Google. Nguyên văn dán trong phân hệ
không rời máy. Văn bản **chưa có hiệu lực**, đã loại, đã ghi hết hiệu lực hoặc đã nạp thì bỏ qua.
Tệp `.doc` và trang chỉ có thông tin văn bản được liệt kê riêng để tải tay.

## Chuẩn bị (một lần)

1. Dùng **tài khoản Google cá nhân** (`…@gmail.com`). Tài khoản Workspace do cơ quan cấp chưa dùng được.
   Mở <https://notebook.google.com> và đăng nhập một lần bằng tài khoản đó.
2. Có một dự án Google Cloud (tạo miễn phí tại <https://console.cloud.google.com>).
3. Cài Google Cloud SDK: `winget install -e --id Google.CloudSDK`, mở lại cửa sổ dòng lệnh.
4. Tạo **client OAuth của riêng mình** trong dự án đó (Google Cloud Console → *Google Auth Platform*):
   bật API `notebook.googleapis.com`; lập màn hình xin quyền loại **External**, thêm chính tài khoản
   Gmail của mình vào **Test users**; vào **Clients → Create client → Desktop app** rồi tải tệp JSON về.
   Tệp này KHÔNG đặt trong kho mã (kho mã công khai).
5. Đăng nhập bằng client đó (trình duyệt sẽ mở để bạn đồng ý cấp quyền):

   ```bash
   gcloud auth application-default login --client-id-file="<đường dẫn tệp client_secret….json>" --scopes="https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/notebook"
   ```

   ⚠️ Tài liệu của Google ghi lệnh trên KHÔNG cần `--client-id-file`, nhưng thử thật ngày 05/12/2026
   thì Google chặn: *"This app is blocked — This app tried to access sensitive info in your Google
   Account"*. Client mặc định của gcloud không được phép xin quyền `notebook`, nên phải dùng client riêng.
   Màn hình xin quyền sẽ cảnh báo "Google chưa xác minh ứng dụng này" — đó là ứng dụng của chính bạn,
   bấm *Tiếp tục*.

   Mã truy cập chỉ dùng được 1 giờ; công cụ tự xin mã mới từ gcloud mỗi lần chạy.
   Không muốn dùng gcloud thì đặt biến `NLM_TOKEN` (mã truy cập có phạm vi `notebook`) và `NLM_PROJECT`.

## Chạy

```bash
node tools/sotay-nlm/chay.mjs --thu     # xem kế hoạch, KHÔNG gọi Google
node tools/sotay-nlm/chay.mjs --kiem    # kiểm tra kết nối, chưa tạo gì
node tools/sotay-nlm/chay.mjs           # chạy thật
```

| Tùy chọn | Ý nghĩa |
|---|---|
| `--so-tay ST-01,ST-03` | chỉ làm các sổ tay nêu tên |
| `--chi-da-kiem-tra` | chỉ nạp văn bản cán bộ đã chuyển "Đã kiểm tra" |
| `--tep <st_data.json>` | lấy dữ liệu sổ tay từ tệp thay vì từ máy chủ |
| `--ra <tệp>` | nơi ghi tệp kết quả (mặc định `tools/sotay-nlm/ket-qua-nlm.json`) |
| `--cho <giây>` | chờ Google xử lý nguồn, mặc định 180 |

Dữ liệu sổ tay lấy theo thứ tự: tệp `--tep` → dòng `st_data` trên máy chủ (đọc bằng khóa công khai
trong `.env`) → danh mục trong mã nguồn. Dòng đầu công cụ in ra cho biết đang dùng nguồn nào.

**Chạy lại an toàn:** notebook trùng tên của chính mình được dùng lại, nguồn đã có (cùng đường dẫn
hoặc cùng tên) không tạo lần hai. Nguồn còn "đang xử lý" thì vài phút sau chạy lại để cập nhật.

**Notebook đã lập tay từ trước** (đặt đúng tên `ST-01 …`) cũng được dùng lại. Văn bản bạn đã **tự tải tay**
được nhận ra qua *số hiệu nằm trong tên nguồn* (ví dụ tệp `Huong dan 43-HD-BTCTW ….docx` khớp `43-HD/BTCTW`)
nên không bị tải lên lần hai và được ghi "đã có" trong tệp kết quả. Tệp tải tay mà tên không chứa số hiệu
thì công cụ không nhận ra — vào tab *Nguồn của sổ tay* tích "Đã nạp lên NotebookLM" bằng tay.

## Sau khi chạy

1. Mở từng notebook → **Chia sẻ** → thêm cán bộ theo quyền **chỉ xem**.
2. Tải tay các văn bản công cụ ghi `! tay`.
3. Vào phân hệ Sổ tay AI (đã đăng nhập) → tab **Sổ tay trên NotebookLM** → **Nhập kết quả kết nối**
   → chọn `ket-qua-nlm.json`. Phần mềm gắn địa chỉ notebook và đánh dấu "đã nạp" cho những nguồn
   Google báo đã xử lý xong.
4. Hỏi thử vài câu hỏi mẫu. PDF ảnh quét phải kiểm tra Google có đọc được chữ không.

## Giới hạn của Google (bản xem trước)

- Gói miễn phí: 100 notebook, **50 nguồn mỗi notebook**; tệp tối đa 200 MB, 500.000 từ mỗi nguồn.
- Nhịp gọi: tạo nguồn 20 lượt/phút mỗi người — công cụ tự giãn 3,2 giây và tự thử lại khi bị 429.
- Lỗi thường gặp và cách xử lý được in bằng tiếng Việt (chưa đăng nhập, mã hết hạn, chưa bật API,
  tài khoản Workspace, tài khoản chưa từng mở Gemini Notebook).

Tệp `ket-qua-nlm.json` chứa mã notebook của tài khoản cá nhân nên đã được `.gitignore`.

## Kho nguyên văn cho "hỏi là có trả lời" (phân hệ tự trả lời)

Màn hỏi đáp ở `#/sotay` trả lời ngay trên trang từ nguyên văn văn bản trong `public/sotay/vb/`.
Mỗi khi danh mục nguồn đổi (thêm văn bản, văn bản mới có hiệu lực…), chạy lại rồi commit:

```
node tools/sotay-nlm/van-ban.mjs --thu   # xem trước, không ghi
node tools/sotay-nlm/van-ban.mjs         # ghi public/sotay/vb/*.json
```

Chỉ văn bản CÔNG KHAI có tệp .pdf/.docx tải thẳng được và có lớp chữ mới vào kho;
ảnh quét, trang web, văn bản chưa có hiệu lực được bỏ qua (in ra lý do).
