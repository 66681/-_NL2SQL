/**
 * 听书问数 — 前端应用主逻辑
 * 包含：路由、侧边栏、Toast、Modal、所有页面渲染
 */

// ============================================================
// 全局引用（来自 api.js 的导出在 window 作用域中作为全局可用）
// ============================================================
// 由于使用 <script> 标签加载，API 模块的导出挂载在全局
// 本文件通过全局函数访问 API

// ============================================================
// 页面定义
// ============================================================
const PAGES = [
  { id: 'dashboard',  label: '数据概览',     icon: 'chart',  section: null,      auth: false },
  { id: 'albums',     label: '专辑管理',     icon: 'album',  section: 'content', auth: false },
  { id: 'search',     label: '搜索',         icon: 'search', section: 'content', auth: false },
  { id: 'comments',   label: '评论互动',     icon: 'comment',section: 'social',  auth: false },
  { id: 'orders',     label: '订单交易',     icon: 'order',  section: 'trade',   auth: true  },
  { id: 'wallet',     label: '钱包',         icon: 'wallet', section: 'trade',   auth: true  },
  { id: 'users',      label: '用户中心',     icon: 'user',   section: 'account', auth: true  },
  { id: 'tickets',    label: '客服工单',     icon: 'ticket', section: 'account', auth: false },
  { id: 'agent',      label: 'AI 智能问数',  icon: 'agent',  section: null,      auth: false },
];

const SECTION_LABELS = {
  content: '内容浏览',
  social:  '互动社区',
  trade:   '交易与钱包',
  account: '账户与服务',
};

// SVG 图标路径 (简化版 Feather Icons)
const ICONS = {
  chart:   '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  album:   '<path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  search:  '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
  comment: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
  order:   '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  wallet:  '<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="12" y1="11" x2="12" y2="15"/><circle cx="16" cy="13" r="1"/>',
  user:    '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  ticket:  '<path d="M21.5 10.5V6a2 2 0 00-2-2h-15a2 2 0 00-2 2v4.5a2.5 2.5 0 010 5V20a2 2 0 002 2h15a2 2 0 002-2v-4.5a2.5 2.5 0 010-5z"/>',
  agent:   '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
};

// ============================================================
// 路由与状态
// ============================================================
let currentPage = 'dashboard';
let pageState = {}; // 每个页面可存储自己的状态（如当前页码）

function navigate(pageId, params) {
  if (currentPage === pageId && !params) return;
  currentPage = pageId;
  if (params) pageState[pageId] = { ...pageState[pageId], ...params };
  renderSidebar();
  renderPage();
}

// ============================================================
// DOM 引用
// ============================================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  get sidebar()     { return $('#sidebar'); },
  get sidebarNav()  { return $('#sidebarNav'); },
  get pageTitle()   { return $('#pageTitle'); },
  get pageContent() { return $('#pageContent'); },
  get headerActions(){ return $('#headerActions'); },
  get modalOverlay(){ return $('#modalOverlay'); },
  get modalTitle()  { return $('#modalTitle'); },
  get modalBody()   { return $('#modalBody'); },
  get modalContainer() { return $('#modalContainer'); },
  get confirmOverlay(){ return $('#confirmOverlay'); },
  get toastContainer(){ return $('#toastContainer'); },
  get loadingOverlay(){ return $('#loadingOverlay'); },
  get userAvatar()  { return $('#userAvatar'); },
  get userName()    { return $('#userName'); },
  get userRole()    { return $('#userRole'); },
};

// ============================================================
// 工具函数
// ============================================================

/** HTML 转义 */
function esc(str) {
  if (str == null) return '';
  const s = String(str);
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/** 截断文本 */
function truncate(str, len = 60) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '...' : str;
}

/** 格式化金额 */
function fmtMoney(val) {
  if (val == null) return '-';
  return Number(val).toFixed(2);
}

/** 格式化时间 */
function fmtTime(val) {
  if (!val) return '-';
  return val.replace('T', ' ').substring(0, 19);
}

/** 防抖 */
function debounce(fn, ms = 300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

/** 生成 SVG 图标 */
function iconSvg(name, size = 18) {
  const paths = ICONS[name] || '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}">${paths}</svg>`;
}

// ============================================================
// Toast 通知
// ============================================================
function showToast(message, type = 'info', duration = 3500) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-text">${esc(message)}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>`;
  dom.toastContainer.appendChild(toast);
  if (duration > 0) setTimeout(() => toast.remove(), duration);
}

// ============================================================
// 模态框
// ============================================================
function openModal(title, bodyHtml, { size = '', onClose } = {}) {
  dom.modalTitle.textContent = title;
  dom.modalBody.innerHTML = bodyHtml;
  dom.modalContainer.className = 'modal' + (size ? ` modal-${size}` : '');
  dom.modalOverlay.style.display = 'flex';
  dom.modalOverlay._onClose = onClose;
}

function closeModal() {
  dom.modalOverlay.style.display = 'none';
  if (dom.modalOverlay._onClose) {
    dom.modalOverlay._onClose();
    dom.modalOverlay._onClose = null;
  }
}

// ============================================================
// 确认对话框
// ============================================================
function confirmDialog(message) {
  return new Promise((resolve) => {
    $('#confirmMessage').textContent = message;
    dom.confirmOverlay.style.display = 'flex';
    const cleanup = () => { dom.confirmOverlay.style.display = 'none'; };
    $('#btnConfirmOk').onclick = () => { cleanup(); resolve(true); };
    $('#btnConfirmCancel').onclick = () => { cleanup(); resolve(false); };
  });
}

// ============================================================
// 加载状态
// ============================================================
function showLoading() { dom.loadingOverlay.style.display = 'flex'; }
function hideLoading() { dom.loadingOverlay.style.display = 'none'; }

// ============================================================
// 通用数据加载包装器
// ============================================================
async function withLoading(fn) {
  showLoading();
  try {
    return await fn();
  } catch (err) {
    const msg = err.message || '请求失败';
    showToast(msg, 'error');
    throw err;
  } finally {
    hideLoading();
  }
}

// ============================================================
// 通用页面渲染辅助
// ============================================================

/** 渲染空状态 */
function renderEmpty(message = '暂无数据', hint = '') {
  return `
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/>
        <polyline points="13 2 13 9 20 9"/>
      </svg>
      <div class="empty-state-text">${esc(message)}</div>
      ${hint ? `<div class="empty-state-hint">${esc(hint)}</div>` : ''}
    </div>`;
}

/** 渲染分页控件 */
function renderPagination(pageNo, pageSize, total, onPageChange) {
  const totalPages = Math.ceil(total / pageSize) || 1;
  if (totalPages <= 1) return '';
  let html = '<div class="pagination">';
  html += `<button class="btn btn-sm btn-outline" ${pageNo <= 1 ? 'disabled' : ''} data-page="${pageNo - 1}">&laquo;</button>`;
  for (let i = 1; i <= Math.min(totalPages, 7); i++) {
    html += `<button class="btn btn-sm ${i === pageNo ? 'btn-primary' : 'btn-outline'}" data-page="${i}">${i}</button>`;
  }
  if (totalPages > 7) html += `<span class="pagination-info">...${totalPages}</span>`;
  html += `<button class="btn btn-sm btn-outline" ${pageNo >= totalPages ? 'disabled' : ''} data-page="${pageNo + 1}">&raquo;</button>`;
  html += `<span class="pagination-info">${(pageNo-1)*pageSize+1}-${Math.min(pageNo*pageSize,total)} / ${total}</span>`;
  html += '</div>';
  // 延迟绑定事件
  setTimeout(() => {
    $$('#pageContent .pagination [data-page]').forEach(btn => {
      btn.addEventListener('click', () => onPageChange(parseInt(btn.dataset.page)));
    });
  }, 0);
  return html;
}

/** 渲染状态徽章 */
function badgeStatus(status, map) {
  const cls = (map && map[status]) || 'gray';
  return `<span class="badge badge-${cls}">${esc(status)}</span>`;
}

const STATUS_BADGE_MAP = {
  published: 'green', draft: 'gray', reviewing: 'orange', paused: 'orange', offline: 'red',
  active: 'green', completed: 'blue', cancelled: 'red', expired: 'gray',
  success: 'green', failed: 'red', pending: 'orange', approved: 'green', rejected: 'red',
  normal: 'green', disabled: 'red', muted: 'orange',
  created: 'blue', paid: 'green', refunding: 'orange', refunded: 'gray',
  unread: 'orange', read: 'gray',
};

// ============================================================
// 侧边栏渲染
// ============================================================
function renderSidebar() {
  let html = '';
  let lastSection = null;
  for (const page of PAGES) {
    if (page.section !== lastSection) {
      if (lastSection && page.section) html += '</div>';
      if (page.section) {
        html += `<div class="nav-section"><span class="nav-section-title">${SECTION_LABELS[page.section] || page.section}</span>`;
      }
      lastSection = page.section;
    }
    html += `
      <button class="nav-item${currentPage === page.id ? ' active' : ''}" data-page="${page.id}">
        ${iconSvg(page.icon)}
        <span>${page.label}</span>
      </button>`;
  }
  if (lastSection) html += '</div>';
  dom.sidebarNav.innerHTML = html;

  // 绑定导航点击
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.page));
  });
}

// ============================================================
// 用户头像更新
// ============================================================
function updateSidebarUser() {
  const uid = getUserId();
  if (uid) {
    dom.userAvatar.textContent = String(uid).slice(0, 2);
    dom.userName.textContent = `用户 #${uid}`;
    dom.userRole.textContent = '已登录';
    dom.userAvatar.style.background = 'var(--color-primary)';
    dom.userAvatar.style.color = 'white';
  } else {
    dom.userAvatar.textContent = '?';
    dom.userName.textContent = '未设置用户';
    dom.userRole.textContent = '访客模式';
    dom.userAvatar.style.background = 'var(--color-primary-light)';
    dom.userAvatar.style.color = 'var(--color-primary)';
  }
}

// ============================================================
// 全局用户变更回调
// ============================================================
window.__onUserChanged = () => {
  updateSidebarUser();
  renderPage(); // 重新渲染当前页面
};

// ============================================================
// 页面路由 — 分发渲染
// ============================================================
function renderPage() {
  dom.headerActions.innerHTML = '';
  const pageId = currentPage;
  const titleMap = {};
  PAGES.forEach(p => titleMap[p.id] = p.label);
  dom.pageTitle.textContent = titleMap[pageId] || pageId;

  switch (pageId) {
    case 'dashboard': renderDashboard(); break;
    case 'albums':    renderAlbumsPage(); break;
    case 'search':    renderSearchPage(); break;
    case 'comments':  renderCommentsPage(); break;
    case 'orders':    renderOrdersPage(); break;
    case 'wallet':    renderWalletPage(); break;
    case 'users':     renderUsersPage(); break;
    case 'tickets':   renderTicketsPage(); break;
    case 'agent':     renderAgentPage(); break;
    default:          dom.pageContent.innerHTML = renderEmpty('页面不存在');
  }
}

// ============================================================
// 页面: 数据概览
// ============================================================
async function renderDashboard() {
  dom.pageContent.innerHTML = '<div class="stats-grid">' +
    Array.from({length:4}, () => '<div class="stat-card"><div class="stat-card-label">加载中...</div><div class="stat-card-value">—</div></div>').join('') +
    '</div>';

  try {
    // 并行加载多个统计数据
    const [albumsRes, rankingsRes, topicsRes] = await Promise.allSettled([
      listAlbums({ pageNo: 1, pageSize: 1 }),
      listRankings({ periodType: 'total' }),
      listTopics({ pageNo: 1, pageSize: 1 }),
    ]);

    const albumTotal = albumsRes.status === 'fulfilled' ? albumsRes.value.data.total : '—';
    const rankingCount = rankingsRes.status === 'fulfilled' ? rankingsRes.value.data.rankings.length : 0;
    const topicTotal = topicsRes.status === 'fulfilled' ? topicsRes.value.data.total : '—';

    // 如果有用户 ID，加载用户相关统计
    let walletInfo = null, orderTotal = '—', msgTotal = '—';
    if (getUserId()) {
      try { const r = await getWallet(); walletInfo = r.data.wallet; } catch {}
      try { const r = await listOrders({ pageNo: 1, pageSize: 1 }); orderTotal = r.data.total; } catch {}
      try { const r = await listMessages({ pageNo: 1, pageSize: 1 }); msgTotal = r.data.total; } catch {}
    }

    dom.pageContent.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-icon blue">${iconSvg('album', 20)}</div>
          <div class="stat-card-label">专辑总数</div>
          <div class="stat-card-value">${albumTotal}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon green">${iconSvg('chart', 20)}</div>
          <div class="stat-card-label">运营榜单</div>
          <div class="stat-card-value">${rankingCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon orange">${iconSvg('album', 20)}</div>
          <div class="stat-card-label">专题数量</div>
          <div class="stat-card-value">${topicTotal}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon red">${iconSvg('order', 20)}</div>
          <div class="stat-card-label">${getUserId() ? '我的订单' : '订单总数'}</div>
          <div class="stat-card-value">${orderTotal}</div>
        </div>
        ${getUserId() && walletInfo ? `
        <div class="stat-card">
          <div class="stat-card-icon blue">${iconSvg('wallet', 20)}</div>
          <div class="stat-card-label">钱包余额 (${esc(walletInfo.currencyCode)})</div>
          <div class="stat-card-value">${fmtMoney(walletInfo.availableAmount)}</div>
        </div>` : ''}
        ${getUserId() ? `
        <div class="stat-card">
          <div class="stat-card-icon green">${iconSvg('comment', 20)}</div>
          <div class="stat-card-label">未读消息</div>
          <div class="stat-card-value">${msgTotal}</div>
        </div>` : ''}
      </div>

      <div style="margin-top:var(--space-xl)">
        <div class="card">
          <div class="card-header">
            <span class="card-title">快捷入口</span>
          </div>
          <div class="card-body" style="display:flex;gap:var(--space-md);flex-wrap:wrap">
            <button class="btn btn-outline" onclick="navigate('albums')">${iconSvg('album')} 浏览专辑</button>
            <button class="btn btn-outline" onclick="navigate('search')">${iconSvg('search')} 搜索内容</button>
            <button class="btn btn-outline" onclick="navigate('agent')">${iconSvg('agent')} AI 智能问数</button>
            ${getUserId() ? `
              <button class="btn btn-outline" onclick="navigate('orders')">${iconSvg('order')} 查看订单</button>
              <button class="btn btn-outline" onclick="navigate('wallet')">${iconSvg('wallet')} 我的钱包</button>
            ` : `
              <button class="btn btn-primary" onclick="openSetUserIdModal()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                设置用户 ID 解锁更多功能
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    dom.pageContent.innerHTML = renderEmpty('数据加载失败', err.message);
  }
}

// ============================================================
// 页面: 专辑管理
// ============================================================
let albumsPage = { pageNo: 1, pageSize: 20, filters: {} };

async function renderAlbumsPage(params) {
  if (params) albumsPage = { ...albumsPage, ...params };
  const { pageNo, pageSize, filters } = albumsPage;

  dom.pageContent.innerHTML = `
    <div class="toolbar">
      <select class="form-select" id="filterAlbumType" style="min-width:120px">
        <option value="">全部类型</option>
        <option value="audiobook">有声书</option>
        <option value="program">主播节目</option>
      </select>
      <select class="form-select" id="filterPriceType" style="min-width:120px">
        <option value="">全部定价</option>
        <option value="free">免费</option>
        <option value="vip_free">会员免费</option>
        <option value="album_paid">整本付费</option>
        <option value="track_paid">章节付费</option>
      </select>
      <select class="form-select" id="filterSortBy" style="min-width:120px">
        <option value="popular">最热</option>
        <option value="newest">最新</option>
        <option value="rating">最高评分</option>
        <option value="favorite">最多收藏</option>
      </select>
      <div class="toolbar-spacer"></div>
      <button class="btn btn-primary" id="btnRefreshAlbums">
        ${iconSvg('search')} 查询
      </button>
    </div>
    <div id="albumsList"><div class="empty-state"><div class="spinner"></div></div></div>
    <div id="albumsPagination"></div>
  `;

  // 回填筛选值
  if (filters.albumType) $('#filterAlbumType').value = filters.albumType;
  if (filters.priceType) $('#filterPriceType').value = filters.priceType;
  if (filters.sortBy) $('#filterSortBy').value = filters.sortBy;

  // 事件绑定
  $('#btnRefreshAlbums').addEventListener('click', () => {
    albumsPage.filters = {
      albumType: $('#filterAlbumType').value,
      priceType: $('#filterPriceType').value,
      sortBy: $('#filterSortBy').value,
    };
    albumsPage.pageNo = 1;
    renderAlbumsPage();
  });

  await loadAlbumsList();
}

async function loadAlbumsList() {
  const { pageNo, pageSize, filters } = albumsPage;
  try {
    const res = await withLoading(() => listAlbums({ pageNo, pageSize, ...filters }));
    const { list, total } = res.data;

    if (!list.length) {
      $('#albumsList').innerHTML = renderEmpty('暂无专辑数据', '尝试调整筛选条件');
      $('#albumsPagination').innerHTML = '';
      return;
    }

    let html = '<div class="album-grid">';
    for (const album of list) {
      html += `
        <div class="album-card" data-album-id="${album.albumId}" onclick="showAlbumDetail(${album.albumId})">
          <div class="album-card-cover">
            ${album.coverUrl ? `<img src="${esc(album.coverUrl)}" alt="" onerror="this.style.display='none'">` : iconSvg('album', 40)}
          </div>
          <div class="album-card-body">
            <div class="album-card-title">${esc(album.albumTitle)}</div>
            <div class="album-card-meta">
              <span>${esc(album.categoryName || '')}</span>
              <span>${badgeStatus(album.publishStatus, {serializing:'blue',completed:'green'})}</span>
            </div>
          </div>
        </div>`;
    }
    html += '</div>';
    $('#albumsList').innerHTML = html;

    $('#albumsPagination').innerHTML = renderPagination(pageNo, pageSize, total, (p) => {
      albumsPage.pageNo = p;
      renderAlbumsPage();
    });
  } catch {
    $('#albumsList').innerHTML = renderEmpty('加载失败');
  }
}

// 专辑详情弹窗
async function showAlbumDetail(albumId) {
  openModal('专辑详情', '<div class="empty-state"><div class="spinner"></div></div>', { size: 'lg' });
  try {
    const [detailRes, tracksRes] = await Promise.all([
      getAlbumDetail(albumId),
      listAlbumTracks(albumId, { pageNo: 1, pageSize: 50 }),
    ]);
    const album = detailRes.data.album;
    const tracks = tracksRes.data.list;
    const priceRule = detailRes.data.priceRule;
    const authors = detailRes.data.authors || [];
    const narrators = detailRes.data.narrators || [];

    dom.modalBody.innerHTML = `
      <div class="detail-grid">
        <div class="detail-section">
          <div class="detail-section-header">基本信息</div>
          <div class="detail-section-body">
            <div class="detail-row"><span class="detail-label">标题</span><span class="detail-value">${esc(album.albumTitle)}</span></div>
            <div class="detail-row"><span class="detail-label">类型</span><span class="detail-value">${esc(album.albumType)}</span></div>
            <div class="detail-row"><span class="detail-label">分类</span><span class="detail-value">${esc(album.category?.categoryName)}</span></div>
            <div class="detail-row"><span class="detail-label">语言</span><span class="detail-value">${esc(album.languageCode)}</span></div>
            <div class="detail-row"><span class="detail-label">状态</span><span class="detail-value">${badgeStatus(album.publishStatus)}</span></div>
            <div class="detail-row"><span class="detail-label">章节数</span><span class="detail-value">${album.trackCount}</span></div>
            <div class="detail-row"><span class="detail-label">播放次数</span><span class="detail-value">${album.playCount?.toLocaleString()}</span></div>
            <div class="detail-row"><span class="detail-label">评分</span><span class="detail-value">${album.ratingScore ?? '-'}</span></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-header">定价与权益</div>
          <div class="detail-section-body">
            <div class="detail-row"><span class="detail-label">价格类型</span><span class="detail-value">${esc(priceRule?.priceType || '未知')}</span></div>
            <div class="detail-row"><span class="detail-label">整本价格</span><span class="detail-value">${fmtMoney(priceRule?.albumPriceAmount)}</span></div>
            <div class="detail-row"><span class="detail-label">单章价格</span><span class="detail-value">${fmtMoney(priceRule?.trackPriceAmount)}</span></div>
            <div class="detail-row"><span class="detail-label">免费章节数</span><span class="detail-value">${priceRule?.freeTrackCount ?? 0}</span></div>
            <div class="detail-row"><span class="detail-label">作者</span><span class="detail-value">${authors.map(a=>esc(a.authorName)).join(', ') || '-'}</span></div>
            <div class="detail-row"><span class="detail-label">主播</span><span class="detail-value">${narrators.map(n=>esc(n.narratorName)).join(', ') || '-'}</span></div>
          </div>
        </div>
      </div>
      <div class="detail-section mt-md">
        <div class="detail-section-header">章节列表 (${tracks.length})</div>
        <div class="detail-section-body" style="max-height:300px;overflow-y:auto">
          ${tracks.length === 0 ? renderEmpty('暂无章节') : `
            <table>
              <thead><tr><th>序号</th><th>标题</th><th>时长(秒)</th><th>免费</th><th>状态</th></tr></thead>
              <tbody>
                ${tracks.map(t => `
                  <tr>
                    <td>${t.trackNo}</td>
                    <td>${esc(t.trackTitle)}</td>
                    <td>${t.durationSeconds}</td>
                    <td>${t.freeFlag ? '✅' : '🔒'}</td>
                    <td>${badgeStatus(t.trackStatus)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  } catch (err) {
    dom.modalBody.innerHTML = renderEmpty('加载失败', err.message);
  }
}

// ============================================================
// 页面: 搜索
// ============================================================
let searchState = { keyword: '', pageNo: 1, pageSize: 20 };

async function renderSearchPage() {
  dom.pageContent.innerHTML = `
    <div class="toolbar">
      <input type="text" class="form-input" id="searchKeyword" placeholder="输入搜索关键词..."
             value="${esc(searchState.keyword)}" style="flex:1;min-width:200px">
      <select class="form-select" id="searchType" style="min-width:120px">
        <option value="all">全部</option>
        <option value="album">专辑</option>
        <option value="track">章节</option>
        <option value="narrator">主播</option>
        <option value="organization">机构</option>
        <option value="topic">专题</option>
      </select>
      <button class="btn btn-primary" id="btnDoSearch">${iconSvg('search')} 搜索</button>
    </div>
    <div id="searchResults"><div class="empty-state text-muted">输入关键词开始搜索</div></div>
    <div id="searchPagination"></div>
  `;

  $('#btnDoSearch').addEventListener('click', () => {
    searchState.keyword = $('#searchKeyword').value.trim();
    searchState.pageNo = 1;
    if (searchState.keyword) doSearch();
  });
  $('#searchKeyword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('#btnDoSearch').click();
  });

  if (searchState.keyword) doSearch();
}

async function doSearch() {
  $('#searchResults').innerHTML = '<div class="empty-state"><div class="spinner"></div></div>';
  try {
    const res = await withLoading(() => search({
      keyword: searchState.keyword,
      searchType: $('#searchType').value,
      channelId: 1,
      pageNo: searchState.pageNo,
      pageSize: searchState.pageSize,
    }));
    const { list, total } = res.data;

    if (!list.length) {
      $('#searchResults').innerHTML = renderEmpty('未找到结果', `关键词: "${searchState.keyword}"`);
      $('#searchPagination').innerHTML = '';
      return;
    }

    let html = '<div style="display:flex;flex-direction:column;gap:var(--space-md)">';
    for (const item of list) {
      html += `
        <div class="card" style="cursor:pointer" onclick="${item.targetType === 'album' ? `showAlbumDetail(${item.targetId})` : ''}">
          <div class="card-body flex gap-md items-center">
            <div style="width:60px;height:60px;border-radius:var(--radius-sm);background:var(--color-bg-secondary);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0">
              ${item.coverUrl ? `<img src="${esc(item.coverUrl)}" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none'">` : iconSvg('album', 24)}
            </div>
            <div style="flex:1;min-width:0">
              <div class="font-bold">${esc(item.title)}</div>
              <div class="text-sm text-muted">${esc(truncate(item.summary, 100))}</div>
              <div class="text-xs text-muted mt-md">
                <span class="badge badge-blue">${esc(item.targetType)}</span>
              </div>
            </div>
          </div>
        </div>`;
    }
    html += '</div>';
    $('#searchResults').innerHTML = html;

    $('#searchPagination').innerHTML = renderPagination(searchState.pageNo, searchState.pageSize, total, (p) => {
      searchState.pageNo = p;
      doSearch();
    });
  } catch {
    $('#searchResults').innerHTML = renderEmpty('搜索失败');
  }
}

// ============================================================
// 页面: 评论互动
// ============================================================
let commentsState = { targetType: 'album', targetId: 1, pageNo: 1, pageSize: 20 };

async function renderCommentsPage() {
  dom.pageContent.innerHTML = `
    <div class="toolbar">
      <select class="form-select" id="commentTargetType" style="min-width:100px">
        <option value="album">专辑评论</option>
        <option value="track">章节评论</option>
      </select>
      <input type="number" class="form-input" id="commentTargetId" placeholder="对象 ID" value="${commentsState.targetId}" style="width:120px">
      <button class="btn btn-primary" id="btnLoadComments">${iconSvg('search')} 查询</button>
      <div class="toolbar-spacer"></div>
      <button class="btn btn-outline" id="btnNewComment">${iconSvg('comment')} 发表评论</button>
    </div>
    <div id="commentsList"><div class="empty-state text-muted">请选择评论对象</div></div>
    <div id="commentsPagination"></div>
  `;

  $('#commentTargetType').value = commentsState.targetType;
  $('#btnLoadComments').addEventListener('click', () => {
    commentsState.targetType = $('#commentTargetType').value;
    commentsState.targetId = parseInt($('#commentTargetId').value) || 1;
    commentsState.pageNo = 1;
    loadComments();
  });
  $('#btnNewComment').addEventListener('click', openNewCommentModal);

  loadComments();
}

async function loadComments() {
  try {
    const res = await withLoading(() => listComments({
      targetType: commentsState.targetType,
      targetId: commentsState.targetId,
      pageNo: commentsState.pageNo,
      pageSize: commentsState.pageSize,
    }));
    const { list, total } = res.data;

    if (!list.length) {
      $('#commentsList').innerHTML = renderEmpty('暂无评论');
      $('#commentsPagination').innerHTML = '';
      return;
    }

    let html = '<div style="display:flex;flex-direction:column;gap:var(--space-sm)">';
    for (const c of list) {
      html += `
        <div class="card">
          <div class="card-body">
            <div class="flex items-center gap-sm mb-md">
              <div style="width:28px;height:28px;border-radius:50%;background:var(--color-bg-secondary);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600">
                ${esc(c.user?.nickname?.charAt(0) || '?')}
              </div>
              <span class="font-bold text-sm">${esc(c.user?.nickname || '匿名')}</span>
              <span class="text-xs text-muted">${fmtTime(c.createdAt)}</span>
              <span class="badge badge-green" style="margin-left:auto">👍 ${c.likeCount}</span>
            </div>
            <p class="text-sm">${esc(c.commentText)}</p>
          </div>
        </div>`;
    }
    html += '</div>';
    $('#commentsList').innerHTML = html;

    $('#commentsPagination').innerHTML = renderPagination(commentsState.pageNo, commentsState.pageSize, total, (p) => {
      commentsState.pageNo = p;
      loadComments();
    });
  } catch {
    $('#commentsList').innerHTML = renderEmpty('加载失败');
  }
}

function openNewCommentModal() {
  if (!getUserId()) {
    showToast('发表评论需要先设置用户 ID', 'warning');
    return;
  }
  openModal('发表评论', `
    <form id="formNewComment" class="form">
      <div class="form-group">
        <label class="form-label">评论对象类型</label>
        <select class="form-select" name="targetType">
          <option value="album">专辑</option>
          <option value="track">章节</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">对象 ID</label>
        <input type="number" class="form-input" name="targetId" value="1" min="1" required>
      </div>
      <div class="form-group">
        <label class="form-label">评论内容</label>
        <textarea class="form-textarea" name="commentText" required placeholder="说点什么..."></textarea>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
        <button type="submit" class="btn btn-primary">提交</button>
      </div>
    </form>
  `);

  $('#formNewComment').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await withLoading(() => createComment({
        targetType: fd.get('targetType'),
        targetId: parseInt(fd.get('targetId')),
        commentText: fd.get('commentText'),
      }));
      showToast('评论已提交', 'success');
      closeModal();
      loadComments();
    } catch {}
  });
}

// ============================================================
// 页面: 订单交易
// ============================================================
let ordersState = { pageNo: 1, pageSize: 20, orderType: '', orderStatus: '' };

async function renderOrdersPage() {
  if (!getUserId()) {
    dom.pageContent.innerHTML = renderEmpty('请先设置用户 ID', '订单功能需要登录用户');
    return;
  }

  dom.pageContent.innerHTML = `
    <div class="toolbar">
      <select class="form-select" id="filterOrderType" style="min-width:120px">
        <option value="">全部类型</option>
        <option value="vip">VIP</option>
        <option value="album">专辑</option>
        <option value="track">章节</option>
        <option value="bundle">组合</option>
      </select>
      <select class="form-select" id="filterOrderStatus" style="min-width:120px">
        <option value="">全部状态</option>
        <option value="created">已创建</option>
        <option value="paid">已支付</option>
        <option value="cancelled">已取消</option>
        <option value="refunding">退款中</option>
        <option value="refunded">已退款</option>
      </select>
      <button class="btn btn-primary" id="btnLoadOrders">查询</button>
      <div class="toolbar-spacer"></div>
      <button class="btn btn-outline" id="btnNewOrder">+ 创建订单</button>
    </div>
    <div id="ordersList"><div class="empty-state"><div class="spinner"></div></div></div>
    <div id="ordersPagination"></div>
  `;

  $('#btnLoadOrders').addEventListener('click', () => {
    ordersState.orderType = $('#filterOrderType').value;
    ordersState.orderStatus = $('#filterOrderStatus').value;
    ordersState.pageNo = 1;
    loadOrders();
  });
  $('#btnNewOrder').addEventListener('click', openNewOrderModal);

  loadOrders();
}

async function loadOrders() {
  try {
    const res = await withLoading(() => listOrders({
      pageNo: ordersState.pageNo,
      pageSize: ordersState.pageSize,
      orderType: ordersState.orderType || undefined,
      orderStatus: ordersState.orderStatus || undefined,
    }));
    const { list, total } = res.data;

    if (!list.length) {
      $('#ordersList').innerHTML = renderEmpty('暂无订单', '创建你的第一笔订单');
      $('#ordersPagination').innerHTML = '';
      return;
    }

    let html = '<div class="table-container"><table><thead><tr>';
    ['订单号','类型','首件商品','金额','币种','状态','时间'].forEach(h => html += `<th>${h}</th>`);
    html += '</tr></thead><tbody>';
    for (const o of list) {
      html += `<tr style="cursor:pointer" onclick="showOrderDetail(${o.orderId})">
        <td class="text-sm">${esc(o.orderNo)}</td>
        <td>${badgeStatus(o.orderType, {vip:'blue',album:'green',track:'orange',bundle:'orange'})}</td>
        <td>${esc(truncate(o.firstItemName, 30))}</td>
        <td>${fmtMoney(o.payableAmount)}</td>
        <td>${esc(o.currencyCode)}</td>
        <td>${badgeStatus(o.orderStatus)}</td>
        <td class="text-xs">${fmtTime(o.createdAt)}</td>
      </tr>`;
    }
    html += '</tbody></table></div>';
    $('#ordersList').innerHTML = html;

    $('#ordersPagination').innerHTML = renderPagination(ordersState.pageNo, ordersState.pageSize, total, (p) => {
      ordersState.pageNo = p;
      loadOrders();
    });
  } catch {
    $('#ordersList').innerHTML = renderEmpty('加载失败');
  }
}

async function showOrderDetail(orderId) {
  openModal('订单详情', '<div class="empty-state"><div class="spinner"></div></div>', { size: 'lg' });
  try {
    const res = await getOrderDetail(orderId);
    const { order, items, payments, refunds, entitlements } = res.data;
    dom.modalBody.innerHTML = `
      <div class="detail-grid">
        <div class="detail-section">
          <div class="detail-section-header">订单信息</div>
          <div class="detail-section-body">
            <div class="detail-row"><span class="detail-label">订单号</span><span class="detail-value">${esc(order.orderNo)}</span></div>
            <div class="detail-row"><span class="detail-label">类型</span><span class="detail-value">${esc(order.orderType)}</span></div>
            <div class="detail-row"><span class="detail-label">状态</span><span class="detail-value">${badgeStatus(order.orderStatus)}</span></div>
            <div class="detail-row"><span class="detail-label">应付金额</span><span class="detail-value">${fmtMoney(order.payableAmount)} ${esc(order.currencyCode)}</span></div>
            <div class="detail-row"><span class="detail-label">创建时间</span><span class="detail-value">${fmtTime(order.createdAt)}</span></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-header">商品明细</div>
          <div class="detail-section-body">
            ${items.map(i => `
              <div class="detail-row">
                <span class="detail-label">${esc(i.itemType)}</span>
                <span class="detail-value">${esc(i.itemName)} x${i.quantity} = ${fmtMoney(i.payableAmount)}</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
      ${payments.length ? `
      <div class="detail-section mt-md">
        <div class="detail-section-header">支付记录</div>
        <div class="detail-section-body">
          ${payments.map(p => `
            <div class="detail-row"><span class="detail-label">${esc(p.paymentNo)}</span>
            <span class="detail-value">${badgeStatus(p.paymentStatus)} ${fmtMoney(p.paymentAmount)} ${esc(p.paymentChannel)}</span></div>`).join('')}
        </div>
      </div>` : ''}
      ${entitlements.length ? `
      <div class="detail-section mt-md">
        <div class="detail-section-header">权益</div>
        <div class="detail-section-body">
          ${entitlements.map(e => `
            <div class="detail-row"><span class="detail-label">${esc(e.targetType)} #${e.targetId}</span>
            <span class="detail-value">${esc(e.targetName)} (${badgeStatus(e.entitlementStatus)})</span></div>`).join('')}
        </div>
      </div>` : ''}
    `;
  } catch (err) {
    dom.modalBody.innerHTML = renderEmpty('加载失败', err.message);
  }
}

function openNewOrderModal() {
  openModal('创建订单', `
    <form id="formNewOrder" class="form">
      <div class="form-group">
        <label class="form-label">订单类型</label>
        <select class="form-select" name="orderType">
          <option value="vip">VIP 会员</option>
          <option value="album">专辑购买</option>
          <option value="track">章节购买</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">VIP 套餐 ID / 专辑 ID / 章节 ID</label>
        <input type="number" class="form-input" name="itemId" value="1" min="1" required>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
        <button type="submit" class="btn btn-primary">下一步：预览金额</button>
      </div>
    </form>
  `);

  $('#formNewOrder').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const orderType = fd.get('orderType');
    const itemId = parseInt(fd.get('itemId'));
    const itemTypeMap = { vip: 'vip_plan', album: 'album', track: 'track' };
    const itemType = itemTypeMap[orderType];
    const idFieldMap = { vip_plan: 'vipPlanId', album: 'albumId', track: 'trackId' };

    try {
      const previewBody = {
        orderType,
        items: [{ itemType, [idFieldMap[itemType]]: itemId, quantity: 1 }],
      };
      const preview = await withLoading(() => previewOrder(previewBody));
      const data = preview.data;
      dom.modalBody.innerHTML = `
        <form id="formConfirmOrder" class="form">
          <div class="card">
            <div class="card-body">
              <h4 class="mb-md">订单预览</h4>
              <div class="detail-row"><span class="detail-label">订单类型</span><span class="detail-value">${esc(orderType)}</span></div>
              ${data.items.map(i => `
                <div class="detail-row"><span class="detail-label">商品</span><span class="detail-value">${esc(i.itemName)} x${i.quantity}</span></div>
                <div class="detail-row"><span class="detail-label">单价</span><span class="detail-value">${fmtMoney(i.unitPriceAmount)}</span></div>`).join('')}
              <div class="detail-row"><span class="detail-label">应付金额</span><span class="detail-value font-bold">${fmtMoney(data.payableAmount)} ${esc(data.currencyCode)}</span></div>
            </div>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
            <button type="submit" class="btn btn-primary">确认下单</button>
          </div>
        </form>
      `;
      $('#formConfirmOrder').addEventListener('submit', async (e2) => {
        e2.preventDefault();
        try {
          const orderRes = await withLoading(() => createOrder(previewBody));
          showToast('订单创建成功: ' + orderRes.data.order.orderNo, 'success');
          closeModal();
          loadOrders();
        } catch {}
      });
    } catch {}
  });
}

// ============================================================
// 页面: 钱包
// ============================================================
async function renderWalletPage() {
  if (!getUserId()) {
    dom.pageContent.innerHTML = renderEmpty('请先设置用户 ID', '钱包功能需要登录用户');
    return;
  }

  dom.pageContent.innerHTML = '<div class="empty-state"><div class="spinner"></div></div>';

  try {
    const [walletRes, ledgerRes] = await Promise.all([
      getWallet().catch(() => null),
      listWalletLedgers({ pageNo: 1, pageSize: 30 }).catch(() => null),
    ]);

    const wallet = walletRes?.data?.wallet;
    const ledgers = ledgerRes?.data?.list || [];

    dom.pageContent.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-icon blue">${iconSvg('wallet', 20)}</div>
          <div class="stat-card-label">可用余额</div>
          <div class="stat-card-value">${fmtMoney(wallet?.availableAmount)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon green">${iconSvg('chart', 20)}</div>
          <div class="stat-card-label">总余额</div>
          <div class="stat-card-value">${fmtMoney(wallet?.balanceAmount)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon orange">${iconSvg('order', 20)}</div>
          <div class="stat-card-label">冻结金额</div>
          <div class="stat-card-value">${fmtMoney(wallet?.frozenAmount)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-icon red">${iconSvg('ticket', 20)}</div>
          <div class="stat-card-label">币种</div>
          <div class="stat-card-value">${esc(wallet?.currencyCode || '-')}</div>
        </div>
      </div>

      <div class="card mt-lg">
        <div class="card-header"><span class="card-title">钱包流水</span></div>
        <div class="card-body">
          ${ledgers.length === 0 ? renderEmpty('暂无流水') : `
            <div class="table-container">
              <table>
                <thead><tr><th>流水号</th><th>类型</th><th>变动金额</th><th>变动后余额</th><th>时间</th></tr></thead>
                <tbody>
                  ${ledgers.map(l => `
                    <tr>
                      <td class="text-sm">${esc(l.ledgerNo)}</td>
                      <td>${badgeStatus(l.ledgerType, {recharge:'green',consume:'red',refund:'blue',freeze:'orange',unfreeze:'blue',adjust:'gray'})}</td>
                      <td style="color:${l.amountDelta > 0 ? 'var(--color-success)' : 'var(--color-danger)'}">
                        ${l.amountDelta > 0 ? '+' : ''}${fmtMoney(l.amountDelta)}
                      </td>
                      <td>${fmtMoney(l.balanceAfter)}</td>
                      <td class="text-xs">${fmtTime(l.createdAt)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  } catch {
    dom.pageContent.innerHTML = renderEmpty('加载失败');
  }
}

// ============================================================
// 页面: 用户中心
// ============================================================
async function renderUsersPage() {
  if (!getUserId()) {
    dom.pageContent.innerHTML = renderEmpty('请先设置用户 ID', '用户功能需要登录');
    return;
  }

  dom.pageContent.innerHTML = '<div class="empty-state"><div class="spinner"></div></div>';

  try {
    const [meRes, msgRes] = await Promise.all([
      getMe(),
      listMessages({ pageNo: 1, pageSize: 20 }).catch(() => null),
    ]);
    const user = meRes.data.user;
    const profile = meRes.data.profile;
    const member = meRes.data.member;
    const wallet = meRes.data.wallet;
    const messages = msgRes?.data?.list || [];

    dom.pageContent.innerHTML = `
      <div class="detail-grid">
        <div class="detail-section">
          <div class="detail-section-header">用户信息</div>
          <div class="detail-section-body">
            <div class="flex items-center gap-md mb-md">
              <div style="width:48px;height:48px;border-radius:50%;background:var(--color-primary-light);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:var(--color-primary)">
                ${esc(user.nickname?.charAt(0) || '?')}
              </div>
              <div>
                <div class="font-bold">${esc(user.nickname)}</div>
                <div class="text-sm text-muted">#${user.userId} · ${esc(user.accountStatus)}</div>
              </div>
            </div>
            <div class="detail-row"><span class="detail-label">性别</span><span class="detail-value">${esc(profile?.gender || '-')}</span></div>
            <div class="detail-row"><span class="detail-label">生日</span><span class="detail-value">${esc(profile?.birthday || '-')}</span></div>
            <div class="detail-row"><span class="detail-label">地区</span><span class="detail-value">${[profile?.province, profile?.city].filter(Boolean).join(' ') || '-'}</span></div>
            <div class="detail-row"><span class="detail-label">职业</span><span class="detail-value">${esc(profile?.occupation || '-')}</span></div>
            <div class="detail-row"><span class="detail-label">最后登录</span><span class="detail-value">${fmtTime(user.lastLoginAt)}</span></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-header">会员信息</div>
          <div class="detail-section-body">
            ${member ? `
              <div class="detail-row"><span class="detail-label">等级</span><span class="detail-value">${badgeStatus(member.memberLevel, {vip:'blue',svip:'orange'})}</span></div>
              <div class="detail-row"><span class="detail-label">状态</span><span class="detail-value">${badgeStatus(member.memberStatus)}</span></div>
              <div class="detail-row"><span class="detail-label">有效起</span><span class="detail-value">${fmtTime(member.validFrom)}</span></div>
              <div class="detail-row"><span class="detail-label">有效止</span><span class="detail-value">${fmtTime(member.validTo)}</span></div>
            ` : '<div class="text-muted text-sm">尚未开通会员</div>'}
            ${wallet ? `
              <hr style="margin:var(--space-md) 0;border:none;border-top:1px solid var(--color-border-light)">
              <div class="detail-row"><span class="detail-label">钱包余额</span><span class="detail-value">${fmtMoney(wallet.availableAmount)} ${esc(wallet.currencyCode)}</span></div>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="card mt-lg">
        <div class="card-header"><span class="card-title">站内消息</span></div>
        <div class="card-body">
          ${messages.length === 0 ? renderEmpty('暂无消息') : `
            <div style="display:flex;flex-direction:column;gap:var(--space-sm)">
              ${messages.map(m => `
                <div class="card" style="border-left:3px solid ${m.readStatus === 'unread' ? 'var(--color-primary)' : 'var(--color-border)'}">
                  <div class="card-body">
                    <div class="flex items-center justify-between mb-md">
                      <span class="font-bold text-sm">${esc(m.messageTitle)}</span>
                      <span class="badge badge-${m.readStatus === 'unread' ? 'orange' : 'gray'}">${esc(m.readStatus)}</span>
                    </div>
                    <p class="text-sm text-muted">${esc(truncate(m.messageContent, 120))}</p>
                    <div class="text-xs text-muted mt-md">${fmtTime(m.sentAt)}</div>
                  </div>
                </div>`).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  } catch {
    dom.pageContent.innerHTML = renderEmpty('加载失败');
  }
}

// ============================================================
// 页面: 客服工单
// ============================================================
let ticketsState = { pageNo: 1, pageSize: 20, ticketStatus: '' };

async function renderTicketsPage() {
  dom.pageContent.innerHTML = `
    <div class="toolbar">
      <select class="form-select" id="filterTicketStatus" style="min-width:120px">
        <option value="">全部状态</option>
        <option value="submitted">已提交</option>
        <option value="resolved">已解决</option>
      </select>
      <button class="btn btn-primary" id="btnLoadTickets">查询</button>
      <div class="toolbar-spacer"></div>
      <button class="btn btn-outline" id="btnNewTicket">+ 提交工单</button>
    </div>
    <div id="ticketsList"><div class="empty-state"><div class="spinner"></div></div></div>
    <div id="ticketsPagination"></div>
  `;

  $('#btnLoadTickets').addEventListener('click', () => {
    ticketsState.ticketStatus = $('#filterTicketStatus').value;
    ticketsState.pageNo = 1;
    loadTickets();
  });
  $('#btnNewTicket').addEventListener('click', openNewTicketModal);

  loadTickets();
}

async function loadTickets() {
  if (!getUserId()) {
    $('#ticketsList').innerHTML = renderEmpty('请先设置用户 ID 查看工单');
    $('#ticketsPagination').innerHTML = '';
    return;
  }
  try {
    const res = await withLoading(() => listSupportTickets({
      pageNo: ticketsState.pageNo,
      pageSize: ticketsState.pageSize,
      ticketStatus: ticketsState.ticketStatus || undefined,
    }));
    const { list, total } = res.data;

    if (!list.length) {
      $('#ticketsList').innerHTML = renderEmpty('暂无工单');
      $('#ticketsPagination').innerHTML = '';
      return;
    }

    let html = '<div class="table-container"><table><thead><tr>';
    ['工单号','标题','类型','状态','提交时间'].forEach(h => html += `<th>${h}</th>`);
    html += '</tr></thead><tbody>';
    for (const t of list) {
      html += `<tr style="cursor:pointer" onclick="showTicketDetail(${t.ticketId})">
        <td class="text-sm">${esc(t.ticketNo)}</td>
        <td>${esc(truncate(t.ticketTitle, 40))}</td>
        <td>${esc(t.ticketType)}</td>
        <td>${badgeStatus(t.ticketStatus, {submitted:'blue',processing:'orange',resolved:'green',rejected:'red',closed:'gray'})}</td>
        <td class="text-xs">${fmtTime(t.submittedAt)}</td>
      </tr>`;
    }
    html += '</tbody></table></div>';
    $('#ticketsList').innerHTML = html;

    $('#ticketsPagination').innerHTML = renderPagination(ticketsState.pageNo, ticketsState.pageSize, total, (p) => {
      ticketsState.pageNo = p;
      loadTickets();
    });
  } catch {
    $('#ticketsList').innerHTML = renderEmpty('加载失败');
  }
}

async function showTicketDetail(ticketId) {
  openModal('工单详情', '<div class="empty-state"><div class="spinner"></div></div>');
  try {
    const res = await getSupportTicketDetail(ticketId);
    const t = res.data.ticket;
    const rel = res.data.relatedObject;
    dom.modalBody.innerHTML = `
      <div class="detail-grid">
        <div class="detail-section">
          <div class="detail-section-header">工单信息</div>
          <div class="detail-section-body">
            <div class="detail-row"><span class="detail-label">工单号</span><span class="detail-value">${esc(t.ticketNo)}</span></div>
            <div class="detail-row"><span class="detail-label">标题</span><span class="detail-value">${esc(t.ticketTitle)}</span></div>
            <div class="detail-row"><span class="detail-label">类型</span><span class="detail-value">${esc(t.ticketType)}</span></div>
            <div class="detail-row"><span class="detail-label">状态</span><span class="detail-value">${badgeStatus(t.ticketStatus)}</span></div>
            <div class="detail-row"><span class="detail-label">提交时间</span><span class="detail-value">${fmtTime(t.submittedAt)}</span></div>
            <div class="detail-row"><span class="detail-label">处理时间</span><span class="detail-value">${fmtTime(t.handledAt)}</span></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-header">内容</div>
          <div class="detail-section-body">
            <p class="text-sm">${esc(t.ticketContent)}</p>
            ${rel ? `
              <div class="mt-md text-sm text-muted">
                关联: ${esc(rel.relatedType)} #${rel.relatedId}
                ${rel.title ? `(${esc(rel.title)})` : ''}
              </div>` : ''}
            ${t.handleResult ? `<div class="mt-md text-sm"><strong>处理结果:</strong> ${esc(t.handleResult)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    dom.modalBody.innerHTML = renderEmpty('加载失败', err.message);
  }
}

function openNewTicketModal() {
  openModal('提交工单', `
    <form id="formNewTicket" class="form">
      <div class="form-group">
        <label class="form-label">工单类型</label>
        <select class="form-select" name="ticketType">
          <option value="feature_feedback">功能建议</option>
          <option value="usage_feedback">使用反馈</option>
          <option value="copyright_complaint">版权投诉</option>
          <option value="payment_issue">支付问题</option>
          <option value="account_issue">账号问题</option>
          <option value="content_issue">内容问题</option>
          <option value="other">其他</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">标题</label>
        <input type="text" class="form-input" name="ticketTitle" required placeholder="简要描述问题">
      </div>
      <div class="form-group">
        <label class="form-label">内容</label>
        <textarea class="form-textarea" name="ticketContent" required placeholder="详细描述..."></textarea>
      </div>
      ${!getUserId() ? `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">联系电话</label>
          <input type="text" class="form-input" name="contactMobile" placeholder="选填">
        </div>
        <div class="form-group">
          <label class="form-label">联系邮箱</label>
          <input type="email" class="form-input" name="contactEmail" placeholder="选填">
        </div>
      </div>` : ''}
      <div class="form-actions">
        <button type="button" class="btn btn-outline" onclick="closeModal()">取消</button>
        <button type="submit" class="btn btn-primary">提交</button>
      </div>
    </form>
  `);

  $('#formNewTicket').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      ticketType: fd.get('ticketType'),
      ticketTitle: fd.get('ticketTitle'),
      ticketContent: fd.get('ticketContent'),
    };
    if (!getUserId()) {
      body.contactMobile = fd.get('contactMobile') || undefined;
      body.contactEmail = fd.get('contactEmail') || undefined;
    }
    try {
      await withLoading(() => createSupportTicket(body));
      showToast('工单已提交', 'success');
      closeModal();
      loadTickets();
    } catch {}
  });
}

// ============================================================
// 页面: AI 智能问数 (Agent)
// ============================================================
let agentMessages = [];
let agentAbortController = null;

function renderAgentPage() {
  dom.headerActions.innerHTML = `
    <button class="btn btn-sm btn-outline" id="btnClearChat">清空对话</button>
  `;

  let messagesHtml = '';
  if (agentMessages.length === 0) {
    messagesHtml = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
        </svg>
        <div class="empty-state-text">AI 智能问数</div>
        <div class="empty-state-hint">用自然语言提问，AI 会自动生成 SQL 并查询数据库</div>
        <div class="mt-md flex gap-sm items-center" style="justify-content:center;flex-wrap:wrap">
          <button class="btn btn-sm btn-outline suggestion-btn">有哪些专辑分类？</button>
          <button class="btn btn-sm btn-outline suggestion-btn">评分最高的10个专辑</button>
          <button class="btn btn-sm btn-outline suggestion-btn">各会员等级的订单金额统计</button>
          <button class="btn btn-sm btn-outline suggestion-btn">最近一周的热门搜索词</button>
        </div>
      </div>`;
  } else {
    messagesHtml = agentMessages.map(msg => {
      if (msg.role === 'assistant') {
        // 渲染 Agent 步骤结果
        let contentHtml = `<div class="font-bold mb-md">${esc(msg.question || '查询结果')}</div>`;
        // 显示执行步骤
        if (msg.steps.length > 0) {
          contentHtml += `<div class="text-xs text-muted mb-sm">执行步骤：${msg.steps.map(s => esc(s.name)).join(' → ')}</div>`;
        }
        if (msg.sql) {
          contentHtml += `<div class="text-xs text-muted mb-md">SQL:</div>
            <pre>${esc(msg.sql)}</pre>`;
        }
        if (msg.data) {
          contentHtml += renderAgentData(msg.data);
        }
        if (msg.error) {
          contentHtml += `<div class="badge badge-red">${esc(msg.error)}</div>`;
        }
        if (!msg.sql && !msg.data && !msg.error && msg.content) {
          contentHtml += `<div class="text-sm">${esc(msg.content)}</div>`;
        }
        return `<div class="chat-msg assistant">${contentHtml}</div>`;
      }
      return `<div class="chat-msg user">${esc(msg.content)}</div>`;
    }).join('');
  }

  dom.pageContent.innerHTML = `
    <div class="chat-container">
      <div class="chat-messages" id="chatMessages">${messagesHtml}</div>
      <div class="chat-input-area">
        <input type="text" class="form-input" id="agentInput" placeholder="输入你的问题，例如：查询播放量最高的5个专辑...">
        <button class="btn btn-primary" id="btnAgentSend" title="发送">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
  `;

  // 滚动到底部
  const chatEl = $('#chatMessages');
  if (chatEl) chatEl.scrollTop = chatEl.scrollHeight;

  // 事件绑定
  $('#btnClearChat').addEventListener('click', () => {
    agentMessages = [];
    renderAgentPage();
  });

  $('#btnAgentSend').addEventListener('click', sendAgentMessage);
  $('#agentInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendAgentMessage();
    }
  });

  // 建议按钮
  $$('.suggestion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $('#agentInput').value = btn.textContent;
      sendAgentMessage();
    });
  });
}

function sendAgentMessage() {
  const input = $('#agentInput');
  const question = input.value.trim();
  if (!question) return;
  input.value = '';
  input.focus();

  // 添加用户消息
  agentMessages.push({ role: 'user', content: question });
  // 添加占位 assistant 消息
  const assistantMsg = { role: 'assistant', question, steps: [], sql: '', data: null, error: null };
  agentMessages.push(assistantMsg);
  renderAgentPage();

  // 发送 SSE 请求
  if (agentAbortController) agentAbortController.abort();
  agentAbortController = new AbortController();

  agentQuery(question, {
    signal: agentAbortController.signal,
    onData: (data) => {
      // 后端 SSE 格式:
      //   {"stage": "提取关键字"}          — 进度阶段
      //   {"result": [...]}               — 最终查询结果
      //   {"error": "..."}                — 错误
      if (data.stage) {
        assistantMsg.steps.push({ name: data.stage, content: '' });
      } else if (data.result !== undefined) {
        assistantMsg.data = data.result;
      } else if (data.error) {
        assistantMsg.error = data.error;
      } else if (data.sql) {
        assistantMsg.sql = data.sql;
      }
      renderAgentPage();
    },
    onDone: () => {
      if (!assistantMsg.sql && !assistantMsg.data && !assistantMsg.error && assistantMsg.steps.length === 0) {
        assistantMsg.content = '查询完成，但未返回结果。';
      }
      renderAgentPage();
    },
    onError: (err) => {
      assistantMsg.error = err.message;
      renderAgentPage();
    },
  });
}

/** 渲染 Agent 返回的数据 */
function renderAgentData(data) {
  if (!data) return '';
  if (Array.isArray(data)) {
    if (data.length === 0) return '<div class="text-sm text-muted">查询结果为空</div>';
    // 表格渲染
    const keys = Object.keys(data[0]);
    let html = '<div class="table-container" style="max-height:400px;overflow:auto"><table><thead><tr>';
    keys.forEach(k => html += `<th>${esc(k)}</th>`);
    html += '</tr></thead><tbody>';
    data.forEach(row => {
      html += '<tr>';
      keys.forEach(k => {
        const val = row[k];
        html += `<td>${val == null ? '-' : esc(String(val))}</td>`;
      });
      html += '</tr>';
    });
    html += '</tbody></table></div>';
    html += `<div class="text-xs text-muted mt-md">共 ${data.length} 条记录</div>`;
    return html;
  }
  if (typeof data === 'object') {
    return `<pre>${esc(JSON.stringify(data, null, 2))}</pre>`;
  }
  return `<div class="text-sm">${esc(String(data))}</div>`;
}

// ============================================================
// 设置用户 ID 弹窗
// ============================================================
function openSetUserIdModal() {
  const tmpl = $('#tmplSetUserId');
  openModal('设置当前用户', tmpl.innerHTML);

  if (getUserId()) {
    $('#inputUserId').value = getUserId();
  }

  $('#formSetUserId').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('#inputUserId').value.trim();
    setUserId(val || null);
    updateSidebarUser();
    showToast(val ? `已切换到用户 #${val}` : '已切换为访客模式', 'info');
    closeModal();
  });

  $('#btnClearUserId').addEventListener('click', () => {
    setUserId(null);
    updateSidebarUser();
    showToast('已切换为访客模式', 'info');
    closeModal();
  });
}

// ============================================================
// 事件绑定 (全局)
// ============================================================
function bindGlobalEvents() {
  // 侧边栏切换
  $('#btnToggleSidebar').addEventListener('click', () => {
    dom.sidebar.classList.toggle('open');
  });

  // 模态框关闭
  $('#btnModalClose').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', (e) => {
    if (e.target === dom.modalOverlay) closeModal();
  });

  // 设置用户 ID 按钮
  $('#btnSetUserId').addEventListener('click', openSetUserIdModal);

  // 键盘快捷键
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

// ============================================================
// 启动应用
// ============================================================
function initApp() {
  bindGlobalEvents();
  updateSidebarUser();
  renderSidebar();
  renderPage();
}

// DOM 就绪后启动
document.addEventListener('DOMContentLoaded', initApp);
