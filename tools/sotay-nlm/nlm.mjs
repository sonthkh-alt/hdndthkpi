// ============================================================================
//  KHÁCH GỌI MÁY CHỦ MCP CỦA GEMINI NOTEBOOK (https://notebook.googleapis.com/mcp)
//
//  Giao thức đã dò trên máy chủ thật ngày 05/12/2026:
//   · POST JSON-RPC 2.0, không cần bước `initialize` (phiên bản 2026-07-28, không trạng thái);
//   · tiêu đề: Authorization: Bearer <mã truy cập OAuth> · x-goog-user-project ·
//     MCP-Protocol-Version · Mcp-Method · Mcp-Name;
//   · `tools/list` trả lời được cả khi CHƯA đăng nhập; `tools/call` thiếu mã thì HTTP 401
//     kèm `result.isError = true`;
//   · kết quả công cụ nằm ở `result.structuredContent` (hoặc JSON trong `content[0].text`).
//
//  ⚠️ Mã truy cập CHỈ được gửi tới địa chỉ khai ở đây (máy chủ của Google). Không ghi mã
//     ra màn hình, ra tệp hay vào thông báo lỗi.
// ============================================================================
import { NLM_MCP_URL, NLM_REST_URL, NLM_MCP_VERSION, MAX_TEP_MCP, MAX_TEP_REST } from '../../src/lib/soTayNLM.js';

export class LoiNLM extends Error {
  constructor(ma, thongDiep, { http = 0, goc = '' } = {}) {
    super(thongDiep); this.name = 'LoiNLM'; this.ma = ma; this.http = http; this.goc = goc;
  }
}

const nguMacDinh = (ms) => new Promise((r) => setTimeout(r, ms));

/** Đổi lỗi của Google thành câu tiếng Việt có việc cần làm. Trả [mã, câu]. */
export function dichLoi(http, text) {
  const t = String(text || '');
  if (/WORKSPACE_ACCOUNT_NOT_SUPPORTED/i.test(t)) return ['workspace', 'Tài khoản Google Workspace (do cơ quan, trường học cấp) chưa dùng được API này — đăng nhập bằng tài khoản Google cá nhân (…@gmail.com).'];
  if (/Account not found for user/i.test(t)) return ['chua-mo-notebook', 'Tài khoản này chưa từng mở Gemini Notebook — vào https://notebook.google.com đăng nhập một lần rồi chạy lại.'];
  if (/SERVICE_DISABLED|has not been used in project|is disabled/i.test(t)) return ['chua-bat-api', 'Dự án Google Cloud chưa bật Gemini Notebook API — chạy: gcloud services enable notebook.googleapis.com'];
  if (/ACCESS_TOKEN_SCOPE_INSUFFICIENT|insufficient authentication scopes/i.test(t)) return ['thieu-pham-vi', 'Mã truy cập thiếu phạm vi "notebook" — đăng nhập lại bằng lệnh ở README (có --scopes=…/auth/notebook).'];
  if (http === 401 || /UNAUTHENTICATED|missing required authentication|invalid authentication/i.test(t)) return ['chua-dang-nhap', 'Chưa đăng nhập hoặc mã truy cập đã hết hạn (mã chỉ dùng được 1 giờ) — lấy mã mới rồi chạy lại.'];
  if (http === 429 || /RESOURCE_EXHAUSTED/i.test(t)) return ['qua-nhip', 'Vượt hạn mức gọi của Google — chờ vài phút rồi chạy lại (công cụ chạy lại không tạo trùng).'];
  if (http === 403 || /PERMISSION_DENIED/i.test(t)) return ['bi-tu-choi', `Google từ chối (403): ${t.slice(0, 200)}`];
  if (http === 404 || /NOT_FOUND/i.test(t)) return ['khong-thay', `Không tìm thấy (404): ${t.slice(0, 200)}`];
  return ['loi', t.slice(0, 300) || `Máy chủ trả lỗi ${http}.`];
}

/** Đọc thân trả lời: JSON thường hoặc dòng sự kiện (text/event-stream) — lấy thông điệp JSON-RPC cuối. */
export function docThan(kieu, than) {
  const s = String(than || '');
  if (/text\/event-stream/i.test(kieu || '')) {
    const ds = s.split(/\r?\n/).filter((d) => d.startsWith('data:')).map((d) => d.slice(5).trim()).filter(Boolean);
    for (let i = ds.length - 1; i >= 0; i--) {
      try { const o = JSON.parse(ds[i]); if (o && (o.result || o.error)) return o; } catch { /* dòng không phải JSON */ }
    }
    return null;
  }
  try { return JSON.parse(s); } catch { return null; }
}

/**
 * Tạo khách. `layToken()` trả mã truy cập (gọi lại mỗi lượt để mã mới được dùng ngay).
 * `nhipTao` = khoảng cách tối thiểu giữa hai lượt TẠO nguồn (Google cho 20 lượt/phút/người).
 */
export function taoKhach({
  layToken, project = '', mcpUrl = NLM_MCP_URL, restUrl = NLM_REST_URL,
  fetchImpl = fetch, ngu = nguMacDinh, nhipTao = 3200, soLanThu = 5, choLui = 2000,
} = {}) {
  let id = 0;
  let lanTaoCuoi = 0;

  const tieuDe = async (them = {}) => {
    const token = layToken ? await layToken() : '';
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(project ? { 'x-goog-user-project': project } : {}),
      ...them,
    };
  };

  // Gửi có thử lại khi Google báo quá nhịp (429) hoặc lỗi máy chủ tạm thời (5xx).
  async function gui(url, khoiTao) {
    let cho = choLui;
    for (let lan = 1; ; lan++) {
      let r;
      try { r = await fetchImpl(url, await khoiTao()); } catch (e) {
        if (lan >= soLanThu) throw new LoiNLM('mang', `Không gọi được máy chủ Google: ${e.message}`);
        await ngu(cho); cho *= 2; continue;
      }
      if ((r.status === 429 || r.status >= 500) && lan < soLanThu) { await ngu(cho); cho *= 2; continue; }
      return r;
    }
  }

  async function rpc(method, params = {}, ten = '') {
    const body = JSON.stringify({
      jsonrpc: '2.0', id: ++id, method,
      params: { ...params, _meta: { 'io.modelcontextprotocol/protocolVersion': NLM_MCP_VERSION } },
    });
    const r = await gui(mcpUrl, async () => ({
      method: 'POST',
      headers: await tieuDe({
        'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': NLM_MCP_VERSION, 'Mcp-Method': method, ...(ten ? { 'Mcp-Name': ten } : {}),
      }),
      body,
    }));
    const than = await r.text();
    const o = docThan(r.headers.get('content-type'), than);
    if (o?.error) {
      const [ma, cau] = dichLoi(r.status, `${o.error.message || ''} ${JSON.stringify(o.error.data || '')}`);
      throw new LoiNLM(ma, cau, { http: r.status, goc: String(o.error.message || '') });
    }
    if (!o?.result) {
      const [ma, cau] = dichLoi(r.status, than);
      throw new LoiNLM(ma, cau, { http: r.status, goc: than.slice(0, 300) });
    }
    return { http: r.status, result: o.result };
  }

  /** Gọi một công cụ; trả đối tượng kết quả. Công cụ báo lỗi thì ném LoiNLM. */
  async function congCu(ten, args = {}) {
    const { http, result } = await rpc('tools/call', { name: ten, arguments: args }, ten);
    const chu = (Array.isArray(result.content) ? result.content : []).map((c) => c?.text || '').join('\n');
    if (result.isError) {
      const [ma, cau] = dichLoi(http, chu);
      throw new LoiNLM(ma, cau, { http, goc: chu.slice(0, 300) });
    }
    if (result.structuredContent && typeof result.structuredContent === 'object') return result.structuredContent;
    try { return JSON.parse(chu); } catch { return {}; }
  }

  async function lietKe(ten, args, khoa) {
    const ra = []; let pageToken = '';
    for (let trang = 0; trang < 20; trang++) {
      const o = await congCu(ten, { ...args, pageSize: 100, ...(pageToken ? { pageToken } : {}) });
      ra.push(...(Array.isArray(o[khoa]) ? o[khoa] : []));
      pageToken = o.nextPageToken || '';
      if (!pageToken) break;
    }
    return ra;
  }

  // Giãn nhịp các lượt tạo nguồn để không chạm trần 20 lượt/phút.
  async function choNhipTao() {
    const con = lanTaoCuoi + nhipTao - Date.now();
    if (con > 0) await ngu(con);
    lanTaoCuoi = Date.now();
  }

  return {
    danhSachCongCu: async () => ((await rpc('tools/list')).result.tools || []).map((t) => t.name),
    lietKeNotebook: ({ chiCuaToi = true } = {}) => lietKe('list_notebooks', chiCuaToi ? { filter: 'notebook.is_owner = true' } : {}, 'notebooks'),
    xemNotebook: (name) => congCu('get_notebook', { name }),
    taoNotebook: (displayName) => congCu('create_notebook', { notebook: { displayName } }),
    lietKeNguon: (parent) => lietKe('list_sources', { parent }, 'sources'),
    xemNguon: (name) => congCu('get_source', { name }),

    async taoNguonWeb(parent, displayName, url) {
      await choNhipTao();
      return congCu('create_source', { parent, source: { displayName, webContent: { url } } });
    },

    /** Tải một tệp lên: ≤ 4 MiB đi qua công cụ MCP `upload_source`, lớn hơn đi qua REST (tối đa 200 MiB). */
    async taiTepLen(parent, displayName, mime, bytes) {
      if (bytes.length > MAX_TEP_REST) throw new LoiNLM('qua-lon', `Tệp ${Math.round(bytes.length / 1048576)} MB vượt trần 200 MB của Gemini Notebook.`);
      await choNhipTao();
      if (bytes.length <= MAX_TEP_MCP) {
        const o = await congCu('upload_source', { parent, displayName, mimeType: mime, content: Buffer.from(bytes).toString('base64') });
        return o.source || o;
      }
      const url = `${restUrl}/upload/v1/${parent}/sources:upload?uploadType=media&source.displayName=${encodeURIComponent(displayName)}`;
      const r = await gui(url, async () => ({ method: 'POST', headers: await tieuDe({ 'Content-Type': mime }), body: bytes }));
      const than = await r.text();
      let o = null; try { o = JSON.parse(than); } catch { /* không phải JSON */ }
      if (!r.ok || !o) {
        const [ma, cau] = dichLoi(r.status, o?.error ? `${o.error.status || ''} ${o.error.message || ''}` : than);
        throw new LoiNLM(ma, cau, { http: r.status });
      }
      return o.source || o;
    },
  };
}
