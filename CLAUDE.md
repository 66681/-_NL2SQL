# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

听书平台后端 API — FastAPI 应用，提供有声内容服务的完整业务链路：内容供给、专辑上架、音频播放、用户互动、会员权益、订单支付、运营推荐。

## 常用命令

```bash
uv sync                          # 安装依赖
uv run init_db.py                # 初始化数据库（DROP DATABASE + CREATE DATABASE + 执行 DDL，所有数据丢失）
uv run -m generate.main --profile smoke   # 生成小规模测试数据（~500 用户）
uv run -m generate.main --profile full    # 生成全量测试数据（~20000 用户）
uv run -m generate.main --layers 1 2      # 只运行指定层
uv run -m app.main               # 启动 API 服务（http://127.0.0.1:8000/docs）
uv run python date-agent-fronted/server.py  # 启动 Agent 查询前端
uv run -m pytest                 # 运行全部测试
uv run -m pytest tests/test_content_api.py -k test_categories   # 运行单个测试
uv run ruff check .              # Lint
uv run pyright .                 # Type check
```

## .env 配置

```bash
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123321
DB_NAME=audio
APP_PORT=8000
DEMO_PAYMENT_SIGNATURE=mock-payment-signature
```

`app/config.py` 和 `generate/config.py` 各自独立加载 `.env`。

## 架构

### 技术栈

- **Python 3.12+**，uv 包管理
- **FastAPI** + **uvicorn**，同步模式
- **PyMySQL** 直接写原生 SQL，无 ORM、无异步
- **Pydantic v2** 用于请求体校验
- **pytest** + **httpx** + FastAPI `TestClient` 做测试

### 目录结构

```
app/              # API 应用
  main.py         # FastAPI 入口，注册 11 个 router（10 个业务 + 1 个 Agent query）+ 全局异常处理（AppError / RequestValidationError / ValueError）+ CORS + 请求 ID 中间件
  config.py       # .env 配置加载（DB_CONFIG, APP_PORT, DEMO_PAYMENT_SIGNATURE）
  database.py     # PyMySQL 封装：db_cursor() 事务 context manager + fetch_one/fetch_all/execute/executemany
  dependencies.py # FastAPI Depends：从 X-User-Id header 解析并验证当前用户
  response.py     # 统一响应格式：ok(data) / fail(code, message)
  errors.py       # AppError 异常 + bad_request/unauthorized/forbidden/not_found/conflict 工厂函数
  utils.py        # 工具函数：分页 offset_limit、时区 Asia/Shanghai、金额 Decimal→float、生成编号 make_no 等
  routers/
    common.py     # 跨 router 共享的 payload 组装逻辑（价格规则、播放权限、权益判断、专辑摘要等）
    content.py    # 公共内容浏览（分类树、标签树、专辑/章节查询、榜单、专题、推荐位）
    search.py     # 搜索
    playback.py   # 播放会话、收听进度
    library.py    # 书架、关注
    interactions.py # 评论、评分、举报、动态
    trade.py      # 订单、支付、退款、会员
    wallet.py     # 钱包、充值
    users.py      # 用户中心、消息
    tickets.py    # 客服工单
    creator.py    # 创作者/主播供给管理
tests/            # API 测试：通过 monkeypatch 替换 router 模块中的 fetch_one/fetch_all 来 mock DB
generate/         # 测试数据生成框架
  main.py         # CLI 入口，6 层生成器 + 验收检查
  config.py       # full/smoke 两种 profile 的数据量配置 + 6 层表定义
  db.py           # 生成器用的 PyMySQL 封装（连接复用 + KILL CONNECTION 中断支持）
  layers/         # Layer1~6 生成器（继承 BaseGenerator），按依赖顺序生成
  insert_support.py # 批量 INSERT 工具
  progress.py     # Rich 进度条集成
  seed_importer.py # 从 seeds/ 目录导入 CSV 种子数据
sql/audio.sql     # 全量 DDL（单文件）
seeds/            # CSV 种子数据，按层组织
init_db.py        # 数据库初始化脚本（DROP DATABASE → CREATE DATABASE → 执行 sql/audio.sql）
```

### 核心设计约定

**响应格式**：所有 API 返回 `{"code": 0, "message": "ok", "data": {...}}`。成功 code=0；业务错误 code 为字符串（如 `"ALBUM_NOT_FOUND"`）；验证错误 HTTP 422 + code=`"VALIDATION_ERROR"`。

**用户认证**：通过 `X-User-Id` header 传递用户 ID（无 JWT/OAuth）。`get_current_user_id` 校验用户存在且 account_status='normal'；`get_optional_current_user_id` 允许不传。

**数据库操作**：所有 handler 直接写 SQL 字符串，无 DAO/Repository 层。需要事务时用 `db_cursor()` context manager，自动 commit/rollback。单条查询用 `fetch_one`，多条用 `fetch_all`。

**Pydantic 请求体约定**：所有请求体使用 camelCase 字段名，通过 `Field(description=...)` 添加说明，`ConfigDict(json_schema_extra={"example": {...}})` 提供示例：

```python
class SomeRequest(BaseModel):
    model_config = ConfigDict(json_schema_extra={"example": {"fieldName": "value"}})
    fieldName: str = Field(description="字段说明")
```

### `app/routers/common.py` 核心函数

这是所有 router 共享的 payload 组装层，新增 handler 时应优先复用：

| 函数 | 用途 |
|------|------|
| `album_summary(row, user_id?)` | 专辑卡片标准组装（价格规则 + 用户状态 + 主讲/作者摘要） |
| `can_play_track(track, price_rule, user_id?)` | 播放权限完整判断 |
| `album_user_state(album_id, user_id?)` | 书架收藏、评分、权益状态聚合 |
| `fetch_album_base(album_id)` | 专辑基础查询（JOIN 分类 + 语言） |
| `fetch_track_base(track_id)` | 章节基础查询（JOIN 专辑） |
| `fetch_authors(album_id)` / `fetch_narrators(album_id)` / `fetch_tags(album_id)` | 专辑关联数据查询 |
| `format_price_rule(rule)` | 价格规则响应格式化 |
| `target_exists(target_type, target_id)` | 跨 target_type 的存在性校验 |
| `current_price_rule(album_id)` | 当前生效价格规则 |
| `has_active_member(user_id?)` | 有效会员判断 |
| `track_progress(user_id?, track_id)` | 用户章节收听进度 |
| `default_channel_id()` | 默认渠道 ID |
| `target_name(target_type, target_id)` | 对象名称查询（专辑/章节/主播等） |

### 播放权限模型（`can_play_track`）

- free 定价 / free_flag=1 / track_no ≤ free_track_count → 免费播放
- vip_free 定价 + 有效会员 → VIP 免费播放
- 已购买 album/track 权益 → 购买后播放
- 其他 → 仅试听（trial_seconds）

### `utils.py` 关键函数

| 函数 | 用途 |
|------|------|
| `offset_limit(page_no, page_size)` | 分页，page_size 上限 100 |
| `money(value)` | Decimal→float 金额转换 |
| `make_no(prefix)` | 生成业务编号（前缀 + 时间戳 + UUID8） |
| `json_value(value, default)` | 安全 JSON 反序列化 |
| `local_now()` | Asia/Shanghai 当前时间 |
| `format_datetime(value)` / `format_date(value)` | 时间格式化 |
| `count_total(sql, params)` | COUNT 查询快捷封装 |

### 测试模式

- 不连真实数据库（`test_db_integration.py` 除外，该文件连接真实 DB 做集成测试）
- `helpers.FakeCursor` 模拟游标，通过 `on_execute` 回调控制返回结果：

```python
def on_execute(sql, params, cursor):
    if "FROM some_table" in sql:
        cursor.result = [{"id": 1, "name": "test"}]

cursor = FakeCursor(on_execute=on_execute)
monkeypatch.setattr(router_module, "fetch_all", lambda *a, **kw: cursor.fetchall())
```

- `patch_auth_user(monkeypatch, user_id)` 只 mock `dependencies.fetch_one`；router handler 中直接调用的 `fetch_one`/`fetch_all` 需要单独 mock
- conftest.py 提供 `client` fixture（FastAPI TestClient），并设置默认 DB 环境变量防止 config 加载失败

### 数据生成框架

6 层按依赖顺序执行，每层先 TRUNCATE 再批量 INSERT：

| Layer | 内容 |
|-------|------|
| 1 | 基础维度（分类/标签/渠道/语言/币种）+ 用户/机构/作者/主播 |
| 2 | 内容供给（专辑/章节/音频文件/价格规则/审核/创作者入驻） |
| 3 | 用户会员与偏好（画像/会员/关注/书架/偏好） |
| 4 | 交易权益与资金（VIP套餐/钱包/订单/支付/退款/权益） |
| 5 | 播放互动与服务（会话/进度/评论/评分/举报/动态/工单/消息） |
| 6 | 运营推荐与搜索（榜单/推荐位/专题/搜索日志） |

`BaseGenerator` 子类实现 `run()` 方法，使用 `self.insert_rows()` 批量写入，`self.stream_rows()` 流式写入大数据量表。种子数据从 `seeds/` 目录读取 CSV。

### Lint 配置

- ruff（含 isort `I` 规则）
- pyright `typeCheckingMode: basic`

## Agent 系统（听书问数）

基于 LangGraph 的自然语言查数 Agent，将用户中文问题转为 SQL 执行并流式返回结果。

### 基础设施（Docker）

```bash
cd docker
docker compose up -d              # 启动全部 5 个基础设施服务
docker compose down               # 停止
```

| 服务 | 端口 | 用途 |
|------|------|------|
| MySQL 8.0 | 3306 | 业务库 `audio` + 元数据库 `meta` |
| Elasticsearch 8.x + IK | 9200 | 字段值全文检索 |
| Kibana | 5601 | ES 可视化管理 |
| Qdrant v1.16 | 6333 | 表/列/指标的向量相似度检索 |
| TEI (BGE-large-zh) | 8081 | 文本向量化（1024 维） |

`app_config.yaml` 中 `db_meta` 连接 `meta` 库（Agent 自身知识库），`db_dw` 连接 `audio` 库（业务数据仓库）。两个库都在同一个 MySQL 实例上。

### .env 补充

Agent 系统额外需要 `conf/app_config.yaml` 中的 LLM API key（DeepSeek，模型 `deepseek-chat`），以及 `.env` 中初始化 `meta` 库的配置：

```bash
META_DB_HOST=127.0.0.1
META_DB_PORT=3306
META_DB_USER=root
META_DB_PASSWORD=123321
META_DB_NAME=meta
```

### 知识库构建

Agent 依赖预构建的元数据知识库（表、列、指标），存储在 `meta` MySQL + Qdrant 向量库 + ES 全文索引中：

```bash
# 表/列元数据知识库
uv run -m app.scripts.build_meta_knowledge -c conf/meta_config.yaml

# 指标知识库
uv run -m app.scripts.build_meta_knowledge -c conf/metric_config.yaml
```

构建流程：读取 YAML → 写入 meta MySQL 表 → 向量化列名/描述/别名写入 Qdrant → 抽取字段 distinct 值写入 ES。

### Agent 架构总览

```
用户问题 (POST /api/query, SSE 流式)
  → 关键词提取 (jieba 分词)
  → 并行召回：Qdrant 列 + Qdrant 指标 + ES 字段值（三路并行）
  → 合并去重，补全外键/主键
  → LLM 过滤不相关的指标 + LLM 过滤不相关的表列（两路并行）
  → 补充日期上下文 + DB 方言信息
  → LLM 生成 SQL（deepseek-chat）
  → MySQL EXPLAIN 校验
    ├─ 通过 → 执行 SQL → 流式返回
    └─ 失败 → LLM 纠错 → 执行 SQL → 流式返回
```

实际 graph 定义见 `app/agent/graph.py`，部分节点间存在并行执行关系。

### 新增模块

| 模块 | 模式 | 职责 |
|------|------|------|
| `app/agent/` | LangGraph StateGraph | 12 节点 Agent 流水线，节点定义在 `nodes/` 下各文件 |
| `app/clients/` | Singleton Manager | ES / Qdrant / TEI Embedding / MySQL (meta + audio) 连接管理，全局单例，lifespan 初始化 |
| `app/models/` | ORM + TypedDict | `mysql/` = meta 库的 SQLAlchemy 模型；`qdrant/` + `es/` = TypedDict 定义向量/文档 schema |
| `app/repositories/` | Repository | 封装对 meta MySQL、audio MySQL（DW）、Qdrant（两集合）、ES 的数据访问 |
| `app/services/` | Service | `MetaKnowledgeService` 构建知识库；`QueryService` 编排 Agent 图并流式输出 SSE |
| `app/prompt/` | 文件加载 | `prompt_loader.py` 从 `prompts/*.prompt` 加载 LLM prompt 模板 |
| `app/conf/` | OmegaConf | 类型化配置 dataclass，映射 `conf/app_config.yaml` |
| `app/api/` | FastAPI Router | `/api/query` SSE 流式端点，通过 Depends 注入 `QueryService` |
| `app/core/` | Lifespan + Loguru | `lifespan.py` 管理全部 client 生命周期；`log.py` 注入 request_id 到日志 |

### 关键约定

- **两个 MySQL 库**：`audio` = 业务数据（只读，执行用户 SQL），`meta` = Agent 元数据（表/列/指标定义）。`app/database.py` 的 `db_cursor()` 只用于原有的业务 API handler，Agent 系统使用 `DwMysqlRepository`（SQLAlchemy async）。
- **SSE 输出格式**：`data:{json}\n\n`，前端逐块接收 Agent 各节点的执行结果。
- **Prompt 模板**：存放在项目根 `prompts/` 目录，`.prompt` 后缀，通过 `loader_prompt(name)` 加载。
- **向量维度固定 1024**：BGE-large-zh-v1.5 产出 1024 维向量，Qdrant collection 和 `app_config.yaml` 中必须一致。
- **Agent 节点间通信**：通过 `DataAgentState`（TypedDict）共享状态，`DataAgentContext`（TypedDict）注入 repositories。节点函数签名统一为 `async (state: DataAgentState, runtime: Runtime[DataAgentContext])`。
- **SQL 生成上下文**：LLM 生成 SQL 时已知当前日期、MySQL 版本/方言、相关表和列的完整 schema、相关指标定义。
