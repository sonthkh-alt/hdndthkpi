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
4. Bật API và đăng nhập (trình duyệt sẽ mở để bạn đồng ý cấp quyền):

   ```bash
   gcloud config set project <MÃ_DỰ_ÁN>
   gcloud services enable notebook.googleapis.com
   gcloud auth application-default login --scopes="https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/notebook"
   ```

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
