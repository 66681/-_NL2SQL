/**
 * API 请求封装层 — 统一管理所有后端接口调用
 *
 * 后端响应格式：{ code: 0|string, message: string, data: any }
 * - code === 0 表示成功
 * - code 为字符串表示业务错误
 *
 * 认证方式：通过 X-User-Id header 传递当前用户 ID
 */

/** 后端 API 基地址 — 自动适配内外网访问 */
const API_HOST = (() => {
  const hn = window.location.hostname;
  return (hn === '127.0.0.1' || hn === 'localhost')
    ? 'http://127.0.0.1:8000'
    : `http://${hn}:8000`;
})();
const API_BASE = `${API_HOST}/api/v1`;

/** Agent SSE 查询端点 */
const AGENT_ENDPOINT = `${API_HOST}/api/query`;

// ============================================================
// 全局状态
// ============================================================
let __currentUserId = null;

/** 获取/设置当前用户 ID */
function getUserId() {
  return __currentUserId;
}
function setUserId(id) {
  __currentUserId = id || null;
  // 通知所有页面用户变更
  if (window.__onUserChanged) window.__onUserChanged(__currentUserId);
}

// ============================================================
// 基础请求
// ============================================================

/**
 * 发送 API 请求
 * @param {string} method - HTTP 方法
 * @param {string} path - API 路径（不含 /api/v1 前缀会自动添加）
 * @param {object} [options] - 请求选项
 * @param {object} [options.params] - URL 查询参数
 * @param {object} [options.body] - 请求体（自动 JSON 序列化）
 * @param {boolean} [options.requireAuth=true] - 是否需要认证
 * @param {AbortSignal} [options.signal] - 取消信号
 * @returns {Promise<{code: any, message: string, data: any}>}
 */
async function request(method, path, options = {}) {
  const { params, body, requireAuth = false, signal } = options;

  // 构建 URL（已使用绝对路径则直接使用）
  let url = path.startsWith('http') ? path : `${API_BASE}${path}`;

  // 添加查询参数
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined && value !== '') {
        searchParams.append(key, value);
      }
    }
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  // 构建请求头
  const headers = { 'Content-Type': 'application/json' };
  if (requireAuth && __currentUserId) {
    headers['X-User-Id'] = String(__currentUserId);
  } else if (__currentUserId) {
    // 可选认证：如果已设置用户 ID 则自动带上
    headers['X-User-Id'] = String(__currentUserId);
  }

  // 发起请求
  const fetchOptions = { method, headers, signal };
  if (body && method !== 'GET') {
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(url, fetchOptions);

  // 解析响应
  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError('PARSE_ERROR', '响应解析失败', response.status);
  }

  // 检查业务错误
  if (data.code !== 0 && data.code !== undefined) {
    // code 非 0 且非 undefined → 业务错误（code 为字符串）或 HTTP 错误
  }

  if (!response.ok || (data.code !== 0 && typeof data.code === 'string')) {
    throw new ApiError(
      data.code || `HTTP_${response.status}`,
      data.message || `请求失败 (${response.status})`,
      response.status,
      data.data
    );
  }

  return data;
}

/** API 错误类 */
class ApiError extends Error {
  constructor(code, message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

// ============================================================
// 健康检查
// ============================================================

function healthCheck() {
  return request('GET', 'http://127.0.0.1:8000/health', { requireAuth: false });
}

// ============================================================
// Content — 公共内容浏览
// ============================================================

/** 查询音频分类树 */
function listCategories(params) {
  return request('GET', '/categories', { params, requireAuth: false });
}

/** 查询内容标签树 */
function listTags(params) {
  return request('GET', '/tags', { params, requireAuth: false });
}

/** 分页查询专辑 */
function listAlbums(params) {
  return request('GET', '/albums', { params, requireAuth: false });
}

/** 查询专辑详情 */
function getAlbumDetail(albumId) {
  return request('GET', `/albums/${albumId}`, { requireAuth: false });
}

/** 分页查询专辑章节 */
function listAlbumTracks(albumId, params) {
  return request('GET', `/albums/${albumId}/tracks`, { params, requireAuth: false });
}

/** 查询章节详情 */
function getTrackDetail(trackId) {
  return request('GET', `/tracks/${trackId}`, { requireAuth: false });
}

/** 查询主播主页 */
function getNarratorDetail(narratorId) {
  return request('GET', `/narrators/${narratorId}`, { requireAuth: false });
}

/** 查询榜单 */
function listRankings(params) {
  return request('GET', '/rankings', { params, requireAuth: false });
}

/** 分页查询专题 */
function listTopics(params) {
  return request('GET', '/topics', { params, requireAuth: false });
}

/** 查询专题详情 */
function getTopicDetail(topicId) {
  return request('GET', `/topics/${topicId}`, { requireAuth: false });
}

/** 查询推荐位明细 */
function listRecommendItems(slotCode) {
  return request('GET', `/recommend-slots/${slotCode}/items`, { requireAuth: false });
}

// ============================================================
// Search — 搜索
// ============================================================

/** 综合搜索 */
function search(params) {
  return request('GET', '/search', { params, requireAuth: false });
}

/** 记录搜索点击 */
function recordSearchClick(body) {
  return request('POST', '/search/clicks', { body, requireAuth: false });
}

/** 查询热门搜索词 */
function listHotKeywords(params) {
  return request('GET', '/search/hot-keywords', { params, requireAuth: false });
}

/** 查询搜索联想词 */
function listSearchSuggestions(params) {
  return request('GET', '/search/suggestions', { params, requireAuth: false });
}

// ============================================================
// Playback — 播放
// ============================================================

/** 获取播放地址 */
function createPlayUrl(trackId, body) {
  return request('POST', `/tracks/${trackId}/play-url`, { body, requireAuth: false });
}

/** 创建播放会话 */
function createPlaySession(body) {
  return request('POST', '/play-sessions', { body, requireAuth: true });
}

/** 更新播放会话 */
function finishPlaySession(sessionId, body) {
  return request('PATCH', `/play-sessions/${sessionId}`, { body, requireAuth: true });
}

/** 写入收听进度 */
function upsertListeningProgress(body) {
  return request('PUT', '/listening-progress', { body, requireAuth: true });
}

/** 查询收听进度 */
function listListeningProgress(params) {
  return request('GET', '/listening-progress', { params, requireAuth: true });
}

// ============================================================
// Library — 书架与关注
// ============================================================

/** 查询书架 */
function listBookshelf(params) {
  return request('GET', '/bookshelf', { params, requireAuth: true });
}

/** 加入书架 */
function addBookshelf(body) {
  return request('POST', '/bookshelf', { body, requireAuth: true });
}

/** 移除书架 */
function removeBookshelf(albumId) {
  return request('DELETE', `/bookshelf/${albumId}`, { requireAuth: true });
}

/** 查询关注列表 */
function listFollows(params) {
  return request('GET', '/follows', { params, requireAuth: true });
}

/** 关注对象 */
function followTarget(body) {
  return request('POST', '/follows', { body, requireAuth: true });
}

/** 取消关注 */
function unfollowTarget(body) {
  return request('DELETE', '/follows', { body, requireAuth: true });
}

// ============================================================
// Interactions — 互动
// ============================================================

/** 分页查询评论 */
function listComments(params) {
  return request('GET', '/comments', { params, requireAuth: false });
}

/** 提交评论 */
function createComment(body) {
  return request('POST', '/comments', { body, requireAuth: true });
}

/** 提交评分 */
function createRating(body) {
  return request('POST', '/ratings', { body, requireAuth: true });
}

/** 提交互动 */
function createReaction(body) {
  return request('POST', '/reactions', { body, requireAuth: true });
}

/** 提交举报 */
function createReport(body) {
  return request('POST', '/reports', { body, requireAuth: true });
}

// ============================================================
// Trade — 交易
// ============================================================

/** 查询会员套餐 */
function listVipPlans() {
  return request('GET', '/vip-plans', { requireAuth: false });
}

/** 查询用户权益 */
function listEntitlements(params) {
  return request('GET', '/entitlements', { params, requireAuth: true });
}

/** 预览订单金额 */
function previewOrder(body) {
  return request('POST', '/orders/preview', { body, requireAuth: true });
}

/** 创建订单 */
function createOrder(body) {
  return request('POST', '/orders', { body, requireAuth: true });
}

/** 分页查询订单 */
function listOrders(params) {
  return request('GET', '/orders', { params, requireAuth: true });
}

/** 查询订单详情 */
function getOrderDetail(orderId) {
  return request('GET', `/orders/${orderId}`, { requireAuth: true });
}

/** 创建支付 */
function createPayment(body) {
  return request('POST', '/payments', { body, requireAuth: true });
}

/** 模拟支付回调 */
function mockPaymentNotification(body) {
  return request('POST', '/payment-notifications/mock', {
    body,
    requireAuth: false,
    // Note: 需要添加 X-Demo-Payment-Signature header
  });
}

/** 申请退款 */
function createRefund(body) {
  return request('POST', '/refunds', { body, requireAuth: true });
}

/** 模拟退款回调 */
function mockRefundNotification(body) {
  return request('POST', '/refund-notifications/mock', {
    body,
    requireAuth: false,
  });
}

/** 分页查询退款单 */
function listRefunds(params) {
  return request('GET', '/refunds', { params, requireAuth: true });
}

// ============================================================
// Wallet — 钱包
// ============================================================

/** 查询钱包 */
function getWallet() {
  return request('GET', '/wallet', { requireAuth: true });
}

/** 分页查询钱包流水 */
function listWalletLedgers(params) {
  return request('GET', '/wallet/ledgers', { params, requireAuth: true });
}

/** 创建充值订单 */
function createRechargeOrder(body) {
  return request('POST', '/recharge-orders', { body, requireAuth: true });
}

// ============================================================
// Users — 用户中心
// ============================================================

/** 查询当前用户信息 */
function getMe() {
  return request('GET', '/me', { requireAuth: true });
}

/** 更新用户画像 */
function updateProfile(body) {
  return request('PATCH', '/me/profile', { body, requireAuth: true });
}

/** 分页查询消息 */
function listMessages(params) {
  return request('GET', '/messages', { params, requireAuth: true });
}

/** 标记消息已读 */
function readMessage(messageId) {
  return request('PATCH', `/messages/${messageId}/read`, { requireAuth: true });
}

// ============================================================
// Tickets — 客服工单
// ============================================================

/** 提交客服工单 */
function createSupportTicket(body) {
  return request('POST', '/support-tickets', { body, requireAuth: false });
}

/** 分页查询客服工单 */
function listSupportTickets(params) {
  return request('GET', '/support-tickets', { params, requireAuth: true });
}

/** 查询客服工单详情 */
function getSupportTicketDetail(ticketId) {
  return request('GET', `/support-tickets/${ticketId}`, { requireAuth: true });
}

// ============================================================
// Creator — 创作者
// ============================================================

/** 查询创作者档案 */
function getCreatorProfile() {
  return request('GET', '/creator-profile', { requireAuth: true });
}

/** 提交创作者申请 */
function createCreatorApplication(body) {
  return request('POST', '/creator-applications', { body, requireAuth: true });
}

/** 分页查询创作者申请 */
function listCreatorApplications(params) {
  return request('GET', '/creator-applications', { params, requireAuth: true });
}

/** 创建专辑草稿 */
function createCreatorAlbum(body) {
  return request('POST', '/creator/albums', { body, requireAuth: true });
}

/** 更新专辑 */
function updateCreatorAlbum(albumId, body) {
  return request('PATCH', `/creator/albums/${albumId}`, { body, requireAuth: true });
}

/** 提交上传任务 */
function createUploadTask(body) {
  return request('POST', '/upload-tasks', { body, requireAuth: true });
}

/** 分页查询上传任务 */
function listUploadTasks(params) {
  return request('GET', '/upload-tasks', { params, requireAuth: true });
}

/** 查询上传任务详情 */
function getUploadTaskDetail(uploadTaskId) {
  return request('GET', `/upload-tasks/${uploadTaskId}`, { requireAuth: true });
}

/** 提交内容审核 */
function createContentAudit(body) {
  return request('POST', '/content-audits', { body, requireAuth: true });
}

/** 分页查询审核记录 */
function listContentAudits(params) {
  return request('GET', '/content-audits', { params, requireAuth: true });
}

/** 提交专辑发布动作 */
function createAlbumPublishAction(albumId, body) {
  return request('POST', `/creator/albums/${albumId}/publish-actions`, { body, requireAuth: true });
}

// ============================================================
// Agent — 智能查询 (SSE)
// ============================================================

/**
 * 发送 Agent 查询（SSE 流式）
 * @param {string} question - 用户问题
 * @param {function} onData - 每收到一条 SSE 数据回调 (parsedData) => void
 * @param {function} onDone - 流结束回调
 * @param {function} onError - 出错回调
 * @param {AbortSignal} signal - 取消信号
 */
async function agentQuery(question, { onData, onDone, onError, signal } = {}) {
  try {
    const headers = { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' };
    if (__currentUserId) headers['X-User-Id'] = String(__currentUserId);

    const response = await fetch(AGENT_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: question }),
      signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new ApiError('AGENT_ERROR', text || 'Agent 查询失败', response.status);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data:')) {
          const jsonStr = line.substring(5).trim();
          if (jsonStr) {
            try {
              const data = JSON.parse(jsonStr);
              if (onData) onData(data);
            } catch {
              // 跳过非 JSON 行
            }
          }
        }
      }
    }

    // 处理剩余 buffer
    if (buffer.startsWith('data:')) {
      const jsonStr = buffer.substring(5).trim();
      if (jsonStr) {
        try {
          const data = JSON.parse(jsonStr);
          if (onData) onData(data);
        } catch { /* skip */ }
      }
    }

    if (onDone) onDone();
  } catch (err) {
    if (err.name === 'AbortError') return;
    if (onError) onError(err);
  }
}
