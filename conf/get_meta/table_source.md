## 数据定义
### 基础维度
本域用于维护全平台共享的内容分类、标签、渠道、语言和币种等基础主数据。

表说明：

- `dim_audio_category`：音频内容分类维表，维护有声小说、评书、戏曲、儿童、播客等分类层级。
- `dim_content_tag`：内容标签维表，维护悬疑推理、玄幻奇幻、历史幻想、都市传说等标签。
- `dim_channel`：渠道维表，维护 App、Web、小程序、车载端等访问和下单渠道。
- `dim_language`：语言维表，维护普通话、粤语、英语等音频语言。
- `dim_currency`：币种维表，维护订单支付和结算使用的币种。

依赖关系说明：

- `dim_audio_category` 通过 `parent_id` 自关联形成分类树。
- `dim_content_tag` 可通过 `parent_id` 自关联形成标签组和标签项。

#### `dim_audio_category`
音频内容分类维表，定义听书平台的频道、一级分类和二级分类。

- `id`：主键 ID。
- `parent_id`：父分类 ID，关联 `dim_audio_category.id`，顶级分类为空。
- `category_code`：分类编码，业务唯一标识。
- `category_name`：分类名称。
- `category_level`：分类层级。枚举值：
  - `1`：频道
  - `2`：一级分类
  - `3`：二级分类
- `category_type`：分类类型。枚举值：
  - `audiobook`：有声书分类
  - `program`：主播节目分类
  - `podcast`：播客分类
  - `radio`：音频电台分类
  - `course`：知识课程分类
- `sort_no`：排序号。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_dim_audio_category_code (category_code)`
- 外键约束：
  - `fk_dim_audio_category_parent (parent_id -> dim_audio_category.id)`
- 业务约束：
  - 顶级分类 `category_level = 1` 时 `parent_id` 必须为空。
  - 非顶级分类 `category_level > 1` 时 `parent_id` 必须不为空。
  - 子分类的 `category_level` 必须等于父分类的 `category_level + 1`。
  - 子分类的 `category_type` 必须与父分类的 `category_type` 一致。
  - 同一父分类下启用状态为 `yn = 1` 的 `category_name` 不允许重复。
  - 已被 `audio_album.category_id` 引用的分类不得物理删除，只能将 `yn` 置为 `0`。
  - 分类启停状态必须自上而下一致：启用分类的所有祖先分类必须均为启用状态；存在启用子分类时，父分类不得置为 `yn = 0`。
  - `sort_no` 在同一父分类下从小到大展示，允许不连续但不得为空。
  - 分类树最大深度固定为 3，禁止出现 `category_level > 3` 的记录。
  - `updated_at >= created_at`

#### `dim_content_tag`
内容标签维表，定义专辑和章节可复用的内容标签。

- `id`：主键 ID。
- `parent_id`：父标签 ID，关联 `dim_content_tag.id`，标签组为空。
- `tag_code`：标签编码，业务唯一标识。
- `tag_name`：标签名称。
- `tag_type`：标签类型。枚举值：
  - `genre`：题材
  - `style`：风格
  - `scene`：收听场景
  - `audience`：适听人群
  - `topic`：专题主题
- `sort_no`：排序号。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_dim_content_tag_code (tag_code)`
- 外键约束：
  - `fk_dim_content_tag_parent (parent_id -> dim_content_tag.id)`
- 业务约束：
  - 顶级标签组 `parent_id` 为空，标签项 `parent_id` 不为空。
  - 子标签的 `tag_type` 必须与父标签的 `tag_type` 一致。
  - 同一父标签下启用状态为 `yn = 1` 的 `tag_name` 不允许重复。
  - 已被 `album_tag_rel.tag_id` 或 `user_preference.tag_id` 引用的标签不得物理删除，只能将 `yn` 置为 `0`。
  - 存在启用子标签时，父标签不得置为 `yn = 0`。
  - 启用标签的所有祖先标签必须均为启用状态。
  - `tag_type = audience` 的标签用于适听人群，不能同时作为 `tag_type = genre` 的题材标签使用。
  - `sort_no` 在同一父标签下从小到大展示，允许不连续但不得为空。
  - `updated_at >= created_at`

#### `dim_channel`
渠道维表，定义用户访问、播放、下单和支付来源。

- `id`：主键 ID。
- `channel_code`：渠道编码，业务唯一标识。
- `channel_name`：渠道名称。
- `channel_type`：渠道类型。枚举值：
  - `app`：移动 App
  - `web`：网站
  - `mini_program`：小程序
  - `vehicle`：车载端
  - `partner`：合作渠道
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_dim_channel_code (channel_code)`
- 外键约束：
  - 无
- 业务约束：
  - 启用渠道 `yn = 1` 才能用于注册、播放、下单、支付和搜索统计。
  - 已被业务数据引用的渠道不得物理删除，只能将 `yn` 置为 `0`。
  - `channel_type = partner` 的渠道编码必须能区分合作方来源。
  - 同一 `channel_type` 下启用状态为 `yn = 1` 的 `channel_name` 不允许重复。
  - 渠道停用后只影响新增业务写入，不影响历史订单、播放和统计记录查询。
  - `updated_at >= created_at`

#### `dim_language`
语言维表，定义专辑和章节使用的语言。

- `id`：主键 ID。
- `language_code`：语言编码，业务唯一标识。
- `language_name`：语言名称。
- `sort_no`：排序号。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_dim_language_code (language_code)`
- 外键约束：
  - 无
- 业务约束：
  - 启用语言 `yn = 1` 才能被新建专辑引用。
  - 已被 `audio_album.language_id` 引用的语言不得物理删除，只能将 `yn` 置为 `0`。
  - 同一 `language_code` 只能对应一种展示名称。
  - 同一语言名称启用状态下不允许重复。
  - `sort_no` 用于前端语言筛选展示，允许不连续但不得为空。
  - `updated_at >= created_at`

#### `dim_currency`
币种维表，定义交易金额、结算金额和退款金额使用的币种。

- `id`：主键 ID。
- `currency_code`：币种代码，业务唯一标识。
- `currency_name`：币种名称。
- `symbol`：币种符号。
- `precision_scale`：金额精度位数。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_dim_currency_code (currency_code)`
- 外键约束：
  - 无
- 业务约束：
  - 启用币种 `yn = 1` 才能用于新建价格规则、订单、支付和退款。
  - 已被价格、订单、支付或退款数据引用的币种不得物理删除，只能将 `yn` 置为 `0`。
  - `precision_scale` 必须大于等于 `0`，人民币等常规法币使用 `2` 位小数。
  - 所有使用该币种的金额字段必须按照 `precision_scale` 保留小数位。
  - 同一币种代码只能对应一个币种名称和一个币种符号。
  - `updated_at >= created_at`

### 用户会员域
本域用于维护平台用户、用户画像、会员账户、关注关系、收藏书架和收听偏好。

表说明：

- `user_account`：用户账号主表，维护登录身份和基础资料。
- `user_profile`：用户画像表，维护性别、生日、地区和收听偏好。
- `member_account`：会员账户表，维护会员状态、等级、有效期和积分余额。
- `user_follow`：关注关系表，维护用户对主播、作者和机构的关注关系。
- `user_bookshelf`：用户书架表，维护收藏、订阅、追更和完播状态。
- `user_preference`：用户偏好表，维护分类、标签和播放设置。
- `user_message`：用户消息表，维护私信、系统通知、审核通知和交易通知。

依赖关系说明：

- `user_account -> user_profile`：一个用户最多对应一条画像记录。
- `user_account -> member_account`：一个用户最多对应一个会员账户。
- `user_account -> user_follow`：一个用户可关注多个主体。
- `user_account -> user_bookshelf`：一个用户可收藏或订阅多个专辑。
- `user_preference` 依赖 `user_account`，并可关联分类和标签。
- `user_account -> user_message`：一个用户可接收多条站内消息。

#### `user_account`
用户账号主表，存储昵称、手机号、邮箱、注册渠道和账号状态。

- `id`：主键 ID。
- `user_no`：用户编号，业务唯一标识。
- `nickname`：用户昵称。
- `avatar_url`：头像地址。
- `mobile`：手机号。
- `email`：邮箱。
- `register_channel_id`：注册渠道 ID，关联 `dim_channel.id`。
- `account_status`：账号状态。枚举值：
  - `normal`：正常
  - `muted`：禁言
  - `disabled`：停用
  - `cancelled`：已注销
- `last_login_at`：最后登录时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_account_no (user_no)`
  - `uk_user_account_mobile (mobile)`
  - `uk_user_account_email (email)`
- 外键约束：
  - `fk_user_account_register_channel (register_channel_id -> dim_channel.id)`
- 业务约束：
  - `register_channel_id` 必须指向启用状态 `yn = 1` 的渠道。
  - `mobile` 和 `email` 至少填写一个，用于账号找回和通知触达。
  - `mobile` 不为空时必须符合手机号格式，`email` 不为空时必须符合邮箱格式。
  - `account_status = normal` 的用户允许登录、播放、下单和互动。
  - `account_status = muted` 的用户允许登录、播放和下单，但不得新增评论、评分、举报和公开互动。
  - `account_status = disabled` 的用户不得登录、播放、下单或新增互动。
  - `account_status = cancelled` 的用户不得产生新增业务数据，历史订单、支付、播放和权益记录保留。
  - 注销账号的 `mobile`、`email` 是否释放由平台账号策略决定，同一批模拟数据内不复用。
  - `last_login_at` 只能在账号未注销时更新。
  - `updated_at >= created_at`
  - `last_login_at` 不为空时，`last_login_at >= created_at`

#### `user_profile`
用户画像表，与用户账号一对一，存储基础画像和内容偏好摘要。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `gender`：性别。枚举值：
  - `male`：男
  - `female`：女
  - `unknown`：未知
- `birthday`：生日。
- `province`：省。
- `city`：市。
- `occupation`：职业。
- `listening_scene_payload`：常用收听场景，JSON 数组格式。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_profile_user (user_id)`
- 外键约束：
  - `fk_user_profile_user (user_id -> user_account.id)`
- 业务约束：
  - 每个用户最多维护一条画像记录，画像记录必须晚于或等于账号创建时间。
  - `birthday` 不为空时必须早于 `created_at`。
  - `province` 不为空时 `city` 可以为空，`city` 不为空时 `province` 必须不为空。
  - `gender` 未采集时统一写入 `unknown`。
  - `listening_scene_payload` 必须为 JSON 数组，元素来自固定场景集合，如 `commute`、`sleep`、`study`、`family`、`driving`。
  - 同一数组内收听场景不得重复。
  - 画像只记录偏好摘要，具体分类和标签偏好以 `user_preference` 为准。
  - `created_at >= user_account.created_at`
  - `updated_at >= created_at`

#### `member_account`
会员账户表，维护用户 VIP 状态、会员等级、有效期和积分。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `member_level`：会员等级。枚举值：
  - `normal`：普通用户
  - `vip`：VIP 会员
  - `svip`：超级会员
- `member_status`：会员状态。枚举值：
  - `inactive`：未开通
  - `active`：生效中
  - `expired`：已过期
  - `frozen`：冻结
- `valid_from`：会员生效时间。
- `valid_to`：会员失效时间。
- `points_balance`：积分余额。
- `growth_value`：成长值。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_member_account_user (user_id)`
- 外键约束：
  - `fk_member_account_user (user_id -> user_account.id)`
- 业务约束：
  - `created_at >= user_account.created_at`
  - `points_balance >= 0`
  - `growth_value >= 0`
  - `member_level = normal` 时 `member_status` 只能为 `inactive` 或 `expired`。
  - `member_level in (vip, svip)` 且 `member_status = active` 时，`valid_from` 和 `valid_to` 必须不为空。
  - `member_status = active` 时 `valid_from <= 当前时间 < valid_to`。
  - `member_status = inactive` 时 `valid_from` 和 `valid_to` 可以为空。
  - `member_status = expired` 时 `valid_to <= 当前时间`。
  - `member_status = frozen` 时会员有效期保留，权益使用由业务服务拦截。
  - `svip` 用户同时拥有 `vip` 基础权益，权益判断以最高会员等级为准。
  - `valid_to` 不为空时，`valid_to > valid_from`
  - `updated_at >= created_at`

#### `user_follow`
关注关系表，维护用户关注主播、作者、版权机构等主体的关系。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `target_type`：关注对象类型。枚举值：
  - `narrator`：主播
  - `author`：作者
  - `organization`：版权机构
- `target_id`：关注对象 ID。
- `follow_status`：关注状态。枚举值：
  - `following`：关注中
  - `cancelled`：已取消
- `followed_at`：关注时间。
- `cancelled_at`：取消关注时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_follow_target (user_id, target_type, target_id)`
- 外键约束：
  - `fk_user_follow_user (user_id -> user_account.id)`
- 业务约束：
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`。
  - `target_type = author` 时 `target_id` 必须指向 `content_author.id`。
  - `target_type = organization` 时 `target_id` 必须指向 `content_organization.id`。
  - 被关注对象必须处于启用状态。
  - 用户不能关注已注销或停用的主体账号。
  - 同一用户对同一对象只能保留一条关注关系，重复关注更新 `follow_status` 和时间字段。
  - `followed_at >= user_account.created_at`
  - `follow_status = following` 时 `cancelled_at` 为空。
  - `follow_status = cancelled` 时 `cancelled_at >= followed_at`
  - 取消关注后再次关注时，`followed_at` 更新为最新关注时间，`cancelled_at` 清空。
  - `updated_at >= created_at`

#### `user_bookshelf`
用户书架表，维护用户对专辑的收藏、订阅、追更和完播状态。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `shelf_status`：书架状态。枚举值：
  - `favorited`：已收藏
  - `subscribed`：已订阅
  - `finished`：已完播
  - `removed`：已移除
- `last_track_id`：最近收听章节 ID，关联 `audio_track.id`。
- `last_position_seconds`：最近收听进度秒数。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_bookshelf_album (user_id, album_id)`
- 外键约束：
  - `fk_user_bookshelf_user (user_id -> user_account.id)`
  - `fk_user_bookshelf_album (album_id -> audio_album.id)`
  - `fk_user_bookshelf_last_track (last_track_id -> audio_track.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `shelf_status in (favorited, subscribed, finished)` 时专辑必须允许在用户侧展示。
  - `shelf_status = removed` 表示用户移出书架，历史记录保留。
  - 同一用户同一专辑只能有一条书架记录，重复收藏或订阅更新状态和时间。
  - `last_track_id` 为空时 `last_position_seconds` 必须为 `0` 或空。
  - `last_track_id` 不为空时，章节必须属于当前 `album_id`。
  - `last_position_seconds` 不得超过 `last_track_id` 对应章节的 `duration_seconds`。
  - `shelf_status = finished` 时，该专辑已发布章节在 `listening_progress` 中应均达到完播口径。
  - `created_at >= user_account.created_at`
  - `last_position_seconds >= 0`
  - `updated_at >= created_at`

#### `user_preference`
用户偏好表，维护用户偏好的分类、标签和播放设置。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `category_id`：偏好分类 ID，关联 `dim_audio_category.id`。
- `tag_id`：偏好标签 ID，关联 `dim_content_tag.id`。
- `preference_type`：偏好类型。枚举值：
  - `category`：分类偏好
  - `tag`：标签偏好
  - `play_setting`：播放设置
- `preference_payload`：偏好内容，JSON 格式。
- `weight_score`：偏好权重分。
- `preference_target_key`：偏好对象归一化键，由数据库生成，用于规避可空列唯一键失效。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_preference_key (user_id, preference_type, preference_target_key)`
- 外键约束：
  - `fk_user_preference_user (user_id -> user_account.id)`
  - `fk_user_preference_category (category_id -> dim_audio_category.id)`
  - `fk_user_preference_tag (tag_id -> dim_content_tag.id)`
- 业务约束：
  - `preference_type = category` 时 `category_id` 不为空。
  - `preference_type = category` 时 `tag_id` 为空。
  - `preference_type = tag` 时 `tag_id` 不为空。
  - `preference_type = tag` 时 `category_id` 为空。
  - `preference_type = play_setting` 时 `category_id` 和 `tag_id` 均为空，具体配置写入 `preference_payload`。
  - `category_id` 不为空时必须指向启用分类。
  - `tag_id` 不为空时必须指向启用标签。
  - `preference_payload` 必须为合法 JSON；播放设置可包含倍速、定时关闭、跳过片头片尾等配置。
  - `weight_score >= 0`
  - `preference_target_key` 由 `preference_type`、`category_id` 和 `tag_id` 生成，不允许业务侧手动写入。
  - `weight_score` 越大表示偏好越强，同一用户同一 `preference_type` 下用于推荐排序。
  - 同一用户的分类偏好和标签偏好可并存，但同一分类或标签只能保留一条记录。
  - `updated_at >= created_at`

#### `user_message`
用户消息表，维护私信、系统通知、审核通知、交易通知和活动通知。

- `id`：主键 ID。
- `message_no`：消息编号，业务唯一标识。
- `sender_user_id`：发送用户 ID，关联 `user_account.id`，系统消息为空。
- `receiver_user_id`：接收用户 ID，关联 `user_account.id`。
- `message_type`：消息类型。枚举值：
  - `private`：私信
  - `system`：系统通知
  - `audit`：审核通知
  - `trade`：交易通知
  - `activity`：活动通知
- `target_type`：关联对象类型。枚举值：
  - `none`：无关联对象
  - `album`：专辑
  - `track`：章节
  - `comment`：评论
  - `content_order`：内容订单
  - `recharge_order`：充值订单
  - `upload_task`：上传任务
  - `support_ticket`：反馈工单
- `target_id`：关联对象 ID。
- `message_title`：消息标题。
- `message_content`：消息内容。
- `read_status`：阅读状态。枚举值：
  - `unread`：未读
  - `read`：已读
  - `deleted`：已删除
- `sent_at`：发送时间。
- `read_at`：阅读时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_message_no (message_no)`
- 外键约束：
  - `fk_user_message_sender (sender_user_id -> user_account.id)`
  - `fk_user_message_receiver (receiver_user_id -> user_account.id)`
- 业务约束：
  - `receiver_user_id` 必须指向未注销用户。
  - `message_type = private` 时 `sender_user_id` 必须不为空。
  - `message_type != private` 时 `sender_user_id` 可以为空，表示平台系统发送。
  - `target_type = none` 时 `target_id` 必须为空。
  - `target_type != none` 时 `target_id` 必须不为空，并按对象类型指向对应业务表。
  - `message_title` 和 `message_content` 至少填写一个。
  - `read_status = unread` 时 `read_at` 必须为空。
  - `read_status = read` 时 `read_at` 必须不为空。
  - `read_status = deleted` 表示用户侧删除，后台消息记录保留。
  - `sent_at >= created_at`
  - `read_at` 不为空时，`read_at >= sent_at`
  - `updated_at >= created_at`

### 内容供给域
本域用于维护主播、作者、机构、专辑、章节、音频文件、版权和价格规则。

表说明：

- `content_organization`：内容机构表，维护版权方、出版方、制作方和 MCN 机构。
- `content_author`：作者表，维护原著作者、编剧和栏目作者。
- `content_narrator`：主播表，维护主播账号、签约类型和主页资料。
- `creator_profile`：创作者档案表，维护用户入驻听书号后的创作者身份。
- `creator_apply_record`：创作者入驻申请表，维护主播招募、认证主播和机构账号的申请审核。
- `audio_album`：音频专辑表，维护有声书、主播节目、播客等内容主档。
- `album_organization_rel`：专辑机构关系表，维护专辑与版权方、出品方、制作方、发行方等多角色关系。
- `album_author_rel`：专辑作者关系表，维护专辑与作者的多对多关系。
- `album_narrator_rel`：专辑主播关系表，维护专辑与主播的多对多关系。
- `album_tag_rel`：专辑标签关系表，维护专辑与标签的多对多关系。
- `audio_track`：音频章节表，维护专辑下的分集、章节和节目单集。
- `track_audio_file`：章节音频文件表，维护音频地址、码率、时长和审核状态。
- `content_upload_task`：内容上传任务表，维护创作者上传书籍、节目、章节和音频文件的处理过程。
- `content_audit_record`：内容审核记录表，维护专辑、章节、音频文件、上传任务的审核结果。
- `album_update_record`：专辑更新记录表，维护专辑最后更新、发布新书、发布章节等更新事件。
- `album_price_rule`：专辑价格规则表，维护免费、会员免费、单本购买和章节购买规则。

依赖关系说明：

- `creator_profile` 依赖 `user_account`，一个用户最多对应一个当前创作者档案。
- `creator_apply_record` 依赖 `user_account`、`content_organization` 和 `creator_profile`。
- `audio_album` 依赖 `dim_audio_category`、`dim_language` 和 `content_organization`。
- `audio_album` 与 `content_organization` 通过 `album_organization_rel` 形成多角色关系。
- `audio_album -> audio_track -> track_audio_file` 构成内容资产主线。
- `audio_album` 与 `content_author`、`content_narrator`、`dim_content_tag` 通过关系表形成多对多关系。
- `content_upload_task` 依赖创作者、专辑、章节和音频文件。
- `content_audit_record` 依赖审核对象，并可关联上传任务。
- `album_update_record` 依赖专辑，并可关联章节和创作者。
- `album_price_rule` 依赖 `audio_album`，用于定义专辑维度的售卖和试看规则。

#### `content_organization`
内容机构表，维护版权机构、出版机构、制作团队和主播 MCN。

- `id`：主键 ID。
- `organization_code`：机构编码，业务唯一标识。
- `organization_name`：机构名称。
- `organization_type`：机构类型。枚举值：
  - `copyright_owner`：版权方
  - `publisher`：出版方
  - `production`：制作方
  - `mcn`：主播机构
  - `platform`：平台自营
- `contact_name`：联系人姓名。
- `contact_info`：联系人联系方式，可填写手机号、邮箱、座机或即时通讯账号。
- `intro`：机构简介。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_organization_code (organization_code)`
- 外键约束：
  - 无
- 业务约束：
  - `organization_type = platform` 表示平台自营机构，通常只能有一条主记录或按业务线拆分。
  - `organization_type = mcn` 的机构可关联多个主播。
  - `organization_type in (copyright_owner, publisher, production, platform)` 的机构可作为专辑 `organization_id`。
  - 启用机构 `yn = 1` 才能被新建主播和专辑引用。
  - 已被主播、专辑或订单权益间接引用的机构不得物理删除，只能将 `yn` 置为 `0`。
  - `contact_info` 不为空时应为可触达的联系方式。
  - 停用机构后，其已上架专辑不自动下架，是否下架由内容运营流程处理。
  - `updated_at >= created_at`

#### `content_author`
作者表，维护原著作者、编剧、栏目作者等创作者资料。

- `id`：主键 ID。
- `author_code`：作者编码，业务唯一标识。
- `author_name`：作者名称。
- `author_type`：作者类型。枚举值：
  - `original`：原著作者
  - `screenwriter`：编剧
  - `columnist`：栏目作者
  - `anonymous`：佚名
- `intro`：作者简介。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_author_code (author_code)`
- 外键约束：
  - 无
- 业务约束：
  - `author_type = anonymous` 时 `author_name` 固定使用“佚名”或平台约定的匿名展示名。
  - 启用作者 `yn = 1` 才能被新增专辑作者关系引用。
  - 已被 `album_author_rel.author_id` 引用的作者不得物理删除，只能将 `yn` 置为 `0`。
  - 同一启用作者名称和作者类型组合不允许重复。
  - 作者停用后不影响历史专辑展示，新增专辑不得继续绑定该作者。
  - `intro` 为空时前端展示可使用默认简介，不影响专辑上架。
  - `updated_at >= created_at`

#### `content_narrator`
主播表，维护主播展示资料、签约状态和统计摘要。

- `id`：主键 ID。
- `narrator_code`：主播编码，业务唯一标识。
- `narrator_name`：主播名称。
- `avatar_url`：主播头像地址。
- `organization_id`：所属机构 ID，关联 `content_organization.id`。
- `contract_type`：签约类型。枚举值：
  - `exclusive`：独家签约
  - `signed`：签约
  - `open`：开放入驻
  - `official`：官方账号
- `intro`：主播简介。
- `follower_count`：关注人数。
- `album_count`：专辑数量。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_narrator_code (narrator_code)`
- 外键约束：
  - `fk_content_narrator_organization (organization_id -> content_organization.id)`
- 业务约束：
  - `organization_id` 不为空时必须指向启用机构。
  - `contract_type = exclusive` 的主播在平台内标记为独家签约主播。
  - `contract_type = official` 的主播通常对应平台或机构官方账号。
  - 启用主播 `yn = 1` 才能被新增专辑主播关系引用。
  - 已被 `album_narrator_rel.narrator_id` 或 `user_follow.target_id` 引用的主播不得物理删除，只能将 `yn` 置为 `0`。
  - `follower_count >= 0`
  - `album_count >= 0`
  - `follower_count` 应等于 `user_follow` 中当前关注状态为 `following` 的记录数，允许作为冗余统计字段异步更新。
  - `album_count` 应等于 `album_narrator_rel` 中该主播关联且专辑未下架的专辑数，允许作为冗余统计字段异步更新。
  - 停用主播后不影响历史播放、订单、评论和榜单记录查询。
  - `updated_at >= created_at`

#### `creator_profile`
创作者档案表，维护用户入驻听书号后的创作者身份、认证状态和创作主页信息。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `creator_no`：创作者编号，业务唯一标识。
- `creator_name`：创作者展示名称。
- `creator_type`：创作者类型。枚举值：
  - `individual`：个人创作者
  - `studio`：工作室
  - `organization`：机构账号
  - `official`：官方账号
- `narrator_id`：关联主播 ID，关联 `content_narrator.id`。
- `organization_id`：关联机构 ID，关联 `content_organization.id`。
- `certification_status`：认证状态。枚举值：
  - `uncertified`：未认证
  - `pending`：认证中
  - `certified`：已认证
  - `rejected`：认证失败
  - `revoked`：认证撤销
- `creator_intro`：创作者简介。
- `homepage_url`：创作者主页地址。
- `settled_at`：入驻时间。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_creator_profile_no (creator_no)`
  - `uk_creator_profile_user (user_id)`
- 外键约束：
  - `fk_creator_profile_user (user_id -> user_account.id)`
  - `fk_creator_profile_narrator (narrator_id -> content_narrator.id)`
  - `fk_creator_profile_organization (organization_id -> content_organization.id)`
- 业务约束：
  - `user_id` 必须指向正常或禁言状态的用户，停用和注销用户不得入驻。
  - `creator_type in (individual, studio, official)` 时 `narrator_id` 必须不为空。
  - `creator_type = organization` 时 `organization_id` 必须不为空。
  - `certification_status = certified` 时 `settled_at` 必须不为空。
  - `certification_status in (rejected, revoked)` 时不得新增上传任务。
  - 启用创作者 `yn = 1` 才能上传书籍、节目、章节和音频文件。
  - `creator_name` 应与关联主播或机构展示名称保持一致，允许后台单独维护展示别名。
  - `settled_at` 不为空时，`settled_at >= user_account.created_at`
  - `updated_at >= created_at`

#### `creator_apply_record`
创作者入驻申请表，维护主播招募、认证主播、机构账号和听书号入驻的申请审核。

- `id`：主键 ID。
- `apply_no`：申请编号，业务唯一标识。
- `user_id`：申请用户 ID，关联 `user_account.id`。
- `creator_id`：创作者 ID，关联 `creator_profile.id`，首次入驻申请可为空。
- `organization_id`：申请关联机构 ID，关联 `content_organization.id`。
- `apply_type`：申请类型。枚举值：
  - `creator_settle`：创作者入驻
  - `narrator_certification`：主播认证
  - `organization_certification`：机构认证
  - `contract_upgrade`：签约升级
- `apply_payload`：申请材料，JSON 格式。
- `apply_status`：申请状态。枚举值：
  - `submitted`：已提交
  - `reviewing`：审核中
  - `approved`：已通过
  - `rejected`：已拒绝
  - `cancelled`：已取消
- `reject_reason`：拒绝原因。
- `submitted_at`：提交时间。
- `reviewed_at`：审核时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_creator_apply_record_no (apply_no)`
- 外键约束：
  - `fk_creator_apply_record_user (user_id -> user_account.id)`
  - `fk_creator_apply_record_creator (creator_id -> creator_profile.id)`
  - `fk_creator_apply_record_organization (organization_id -> content_organization.id)`
- 业务约束：
  - `user_id` 必须指向正常或禁言状态的用户。
  - `creator_id` 不为空时必须属于当前 `user_id`。
  - 同一用户同一 `apply_type` 同一时间只能存在一条未完结申请。
  - `apply_payload` 必须为合法 JSON，并记录身份材料、样音、作品链接、机构证明等申请资料。
  - `apply_type = creator_settle` 时 `creator_id` 可为空，审核通过后创建新的 `creator_profile`。
  - `apply_type in (narrator_certification, organization_certification, contract_upgrade)` 且申请基于已有创作者身份发起时，`creator_id` 必须不为空。
  - `apply_status in (submitted, reviewing)` 时 `reviewed_at` 必须为空。
  - `apply_status = approved` 时 `reviewed_at` 必须不为空，审核通过后应创建或更新 `creator_profile`。
  - `apply_status = rejected` 时 `reviewed_at` 和 `reject_reason` 必须不为空。
  - `apply_status = cancelled` 时不得继续审核。
  - `apply_type = organization_certification` 时 `organization_id` 必须不为空。
  - `submitted_at >= user_account.created_at`
  - `reviewed_at` 不为空时，`reviewed_at >= submitted_at`
  - `updated_at >= created_at`

#### `audio_album`
音频专辑表，维护有声书、主播节目、播客、评书、戏曲等内容主档。

- `id`：主键 ID。
- `album_code`：专辑编码，业务唯一标识。
- `album_title`：专辑标题。
- `album_type`：专辑类型。枚举值：
  - `audiobook`：有声书
  - `program`：主播节目
  - `podcast`：播客
  - `radio`：电台
  - `course`：知识课程
- `category_id`：分类 ID，关联 `dim_audio_category.id`。
- `language_id`：语言 ID，关联 `dim_language.id`。
- `organization_id`：版权或制作机构 ID，关联 `content_organization.id`。
- `cover_url`：封面地址。
- `summary`：专辑简介。
- `album_status`：专辑状态。枚举值：
  - `draft`：草稿
  - `reviewing`：审核中
  - `published`：已上架
  - `paused`：暂停更新
  - `offline`：已下架
- `publish_status`：更新状态。枚举值：
  - `serializing`：连载中
  - `completed`：已完结
  - `unknown`：未知
- `age_rating`：适听年龄。枚举值：
  - `all`：全年龄
  - `children`：儿童
  - `teen`：青少年
  - `adult`：成人
- `track_count`：章节总数。
- `total_duration_seconds`：总时长秒数。
- `play_count`：播放次数。
- `favorite_count`：收藏次数。
- `rating_score`：评分，取值范围 `0-10`。
- `published_at`：上架时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_audio_album_code (album_code)`
- 外键约束：
  - `fk_audio_album_category (category_id -> dim_audio_category.id)`
  - `fk_audio_album_language (language_id -> dim_language.id)`
  - `fk_audio_album_organization (organization_id -> content_organization.id)`
- 业务约束：
  - `category_id` 必须指向启用分类，且分类类型应与 `album_type` 匹配。
  - `language_id` 必须指向启用语言。
  - `organization_id` 不为空时必须指向启用机构。
  - `album_status = draft` 时允许缺少章节、主播和价格规则。
  - `album_status = reviewing` 时必须至少配置一个主播关系和基础专辑信息。
  - `album_status = published` 时必须至少存在一条 `track_status = published` 的章节。
  - `album_status = published` 时必须至少存在一条主讲主播关系，且主讲主播处于启用状态。
  - `album_status = published` 时 `cover_url`、`summary`、`category_id`、`language_id` 不得为空。
  - `album_status = paused` 表示暂停新增章节，已上架章节仍可播放。
  - `album_status = offline` 表示用户侧不可新购和新增播放，历史订单、权益和播放记录保留。
  - `publish_status = completed` 时不再新增正篇章节，允许新增番外或修订章节。
  - `publish_status = serializing` 时允许继续新增章节。
  - `track_count >= 0`
  - `track_count` 应等于当前专辑下未删除章节数量，允许作为冗余统计字段异步更新。
  - `total_duration_seconds >= 0`
  - `total_duration_seconds` 应等于当前专辑下已发布章节时长总和，允许作为冗余统计字段异步更新。
  - `play_count >= 0`
  - `favorite_count >= 0`
  - `favorite_count` 应等于 `user_bookshelf` 中收藏或订阅该专辑的有效记录数，允许作为冗余统计字段异步更新。
  - `rating_score >= 0 and rating_score <= 10`
  - `rating_score` 应由 `content_rating` 的有效评分聚合生成，未评分专辑可为 `0`。
  - `album_status = published` 时 `published_at` 不为空。
  - `published_at` 不为空时，`published_at >= created_at`
  - 已产生订单、权益或播放记录的专辑不得物理删除，只能调整 `album_status`。
  - `updated_at >= created_at`

#### `album_organization_rel`
专辑机构关系表，维护专辑与版权方、出品方、制作方、发行方和内容来源方的多角色关系。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `organization_id`：机构 ID，关联 `content_organization.id`。
- `organization_role`：机构角色。枚举值：
  - `copyright_owner`：版权方
  - `publisher`：出版方
  - `producer`：出品方
  - `production`：制作方
  - `distributor`：发行方
  - `source_platform`：内容来源平台
  - `mcn`：主播机构
- `authorization_status`：授权状态。枚举值：
  - `valid`：有效
  - `pending`：待确认
  - `expired`：已过期
  - `terminated`：已终止
- `effective_from`：授权生效时间。
- `effective_to`：授权失效时间。
- `sort_no`：排序号。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_album_organization_rel (album_id, organization_id, organization_role)`
- 外键约束：
  - `fk_album_organization_rel_album (album_id -> audio_album.id)`
  - `fk_album_organization_rel_organization (organization_id -> content_organization.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `organization_id` 必须指向启用机构。
  - 已上架专辑至少应存在一个有效的版权方、出品方、制作方或平台自营机构关系。
  - 同一专辑同一机构可承担多个角色，但同一角色只能保留一条当前关系。
  - `authorization_status = valid` 时当前时间必须落在授权有效期内，永久授权 `effective_to` 可为空。
  - `authorization_status in (expired, terminated)` 时不得用于新上架或新销售授权。
  - `effective_to` 不为空时，`effective_to > effective_from`
  - `sort_no` 用于机构展示顺序，允许不连续但不得为空。
  - `created_at >= audio_album.created_at`
  - `updated_at >= created_at`

#### `album_update_record`
专辑更新记录表，维护专辑发布新书、发布章节、恢复更新、完结和下架等更新事件。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `creator_id`：创作者 ID，关联 `creator_profile.id`。
- `update_type`：更新类型。枚举值：
  - `album_published`：专辑上架
  - `track_published`：章节发布
  - `batch_tracks_published`：批量章节发布
  - `resume_update`：恢复更新
  - `pause_update`：暂停更新
  - `completed`：专辑完结
  - `offline`：专辑下架
- `update_title`：更新标题。
- `update_summary`：更新摘要。
- `track_count_delta`：本次新增章节数。
- `duration_delta_seconds`：本次新增时长秒数。
- `updated_at_event`：业务更新时间。
- `created_at`：创建时间。

- 唯一性约束：
  - 无
- 外键约束：
  - `fk_album_update_record_album (album_id -> audio_album.id)`
  - `fk_album_update_record_track (track_id -> audio_track.id)`
  - `fk_album_update_record_creator (creator_id -> creator_profile.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `track_id` 不为空时，章节必须属于当前 `album_id`。
  - `update_type = track_published` 时 `track_id` 必须不为空，`track_count_delta = 1`。
  - `update_type = batch_tracks_published` 时 `track_count_delta > 1`。
  - `update_type in (album_published, resume_update, pause_update, completed, offline)` 时 `track_id` 可以为空。
  - `track_count_delta >= 0`
  - `duration_delta_seconds >= 0`
  - `updated_at_event >= audio_album.created_at`
  - 专辑详情页的“最后更新”可取该专辑最近一条有效更新记录的 `updated_at_event`。
  - 主播主页的“近期动态”可由该表写入或同步生成 `user_activity_feed`。

#### `album_author_rel`
专辑作者关系表，维护专辑与作者的多对多关系。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `author_id`：作者 ID，关联 `content_author.id`。
- `author_role`：作者角色。枚举值：
  - `original_author`：原著作者
  - `screenwriter`：编剧
  - `translator`：译者
  - `editor`：编辑
- `sort_no`：排序号。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_album_author_rel (album_id, author_id, author_role)`
- 外键约束：
  - `fk_album_author_rel_album (album_id -> audio_album.id)`
  - `fk_album_author_rel_author (author_id -> content_author.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `author_id` 必须指向启用作者。
  - 同一专辑至少应有一个 `author_role = original_author` 的作者；节目类和播客类专辑可按业务规则豁免。
  - 同一专辑可配置多名作者，`sort_no` 用于前端署名顺序。
  - `sort_no` 在同一专辑同一角色下不得重复。
  - 已发布专辑的作者关系变更应保留审计记录，当前表只保存最新有效关系。
  - `created_at >= audio_album.created_at`
  - `created_at >= content_author.created_at`

#### `album_narrator_rel`
专辑主播关系表，维护专辑与主播的多对多关系。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `narrator_id`：主播 ID，关联 `content_narrator.id`。
- `narrator_role`：主播角色。枚举值：
  - `main`：主讲
  - `cast`：参演
  - `host`：主持
  - `guest`：嘉宾
- `sort_no`：排序号。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_album_narrator_rel (album_id, narrator_id, narrator_role)`
- 外键约束：
  - `fk_album_narrator_rel_album (album_id -> audio_album.id)`
  - `fk_album_narrator_rel_narrator (narrator_id -> content_narrator.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `narrator_id` 必须指向启用主播。
  - 已上架专辑必须至少存在一名 `narrator_role = main` 或 `narrator_role = host` 的主播。
  - 同一专辑可以配置多个 `cast` 主播，`sort_no` 用于演员表展示顺序。
  - `sort_no` 在同一专辑同一角色下不得重复。
  - 主播停用后不得新增关系，已有关系是否展示由专辑状态和运营规则决定。
  - `created_at >= audio_album.created_at`
  - `created_at >= content_narrator.created_at`

#### `album_tag_rel`
专辑标签关系表，维护专辑与标签的多对多关系。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `tag_id`：标签 ID，关联 `dim_content_tag.id`。
- `sort_no`：排序号。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_album_tag_rel (album_id, tag_id)`
- 外键约束：
  - `fk_album_tag_rel_album (album_id -> audio_album.id)`
  - `fk_album_tag_rel_tag (tag_id -> dim_content_tag.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `tag_id` 必须指向启用标签。
  - 同一专辑的启用标签数量建议控制在运营配置上限内。
  - 同一专辑下相同标签只能出现一次。
  - `sort_no` 用于标签展示顺序，允许不连续但不得为空。
  - 专辑下架后标签关系保留，用于历史统计和再次上架。
  - `created_at >= audio_album.created_at`

#### `audio_track`
音频章节表，维护专辑下的章节、分集和节目单集。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_no`：章节序号。
- `track_title`：章节标题。
- `track_type`：章节类型。枚举值：
  - `normal`：正篇
  - `trailer`：预告
  - `bonus`：番外
  - `live_record`：直播回放
- `duration_seconds`：章节时长秒数。
- `free_flag`：是否免费，`1` 表示免费，`0` 表示付费。
- `trial_seconds`：可试看秒数。
- `track_status`：章节状态。枚举值：
  - `draft`：草稿
  - `reviewing`：审核中
  - `published`：已上架
  - `offline`：已下架
- `play_count`：播放次数。
- `published_at`：发布时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_audio_track_no (album_id, track_no)`
- 外键约束：
  - `fk_audio_track_album (album_id -> audio_album.id)`
- 业务约束：
  - `track_no > 0`
  - 同一专辑下 `track_no` 必须唯一，章节展示按 `track_no` 升序排列。
  - 正篇章节 `track_type = normal` 应使用连续章节序号；预告、番外、直播回放可穿插但不得与正篇冲突。
  - `duration_seconds >= 0`
  - `track_status = published` 时 `duration_seconds > 0`。
  - `trial_seconds >= 0`
  - `trial_seconds <= duration_seconds`
  - `free_flag = 1` 时用户无需会员或购买权益即可完整播放该章节。
  - `free_flag = 0` 时用户必须满足会员权益、专辑权益、章节权益或试看规则。
  - `free_flag = 1` 时 `trial_seconds` 可等于 `duration_seconds`。
  - `free_flag = 0` 时 `trial_seconds` 表示未购用户可试听时长。
  - `play_count >= 0`
  - `play_count` 应由 `play_session` 聚合生成，允许作为冗余统计字段异步更新。
  - `track_status = draft` 时不得存在可用音频文件对用户侧开放。
  - `track_status = reviewing` 时可存在音频文件，但不得对普通用户开放播放。
  - `track_status = published` 时 `published_at` 不为空。
  - `track_status = published` 时必须至少存在一条 `file_status = available` 的音频文件。
  - `track_status = offline` 时不得新增播放会话，历史播放进度保留。
  - `created_at >= audio_album.created_at`
  - `published_at` 不为空时，`published_at >= created_at`
  - `updated_at >= created_at`

#### `track_audio_file`
章节音频文件表，维护章节的不同码率、格式和存储地址。

- `id`：主键 ID。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `file_code`：音频文件编码，业务唯一标识。
- `file_url`：音频文件地址。
- `file_format`：文件格式。枚举值：
  - `mp3`
  - `m4a`
  - `aac`
- `bitrate_kbps`：码率。
- `sample_rate_hz`：采样率。
- `file_size_bytes`：文件大小。
- `duration_seconds`：文件时长秒数。
- `version_no`：文件版本号，同一章节同一格式同一码率下从 `1` 开始递增。
- `is_current`：是否当前生效文件，`1` 表示当前文件，`0` 表示历史文件。
- `file_status`：文件状态。枚举值：
  - `available`：可用
  - `processing`：转码中
  - `failed`：转码失败
  - `deleted`：已删除
- `current_quality_key`：当前文件质量归一化键，由数据库生成，用于限制同一章节同一格式同一码率只能有一个当前文件。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_track_audio_file_code (file_code)`
  - `uk_track_audio_file_version (track_id, file_format, bitrate_kbps, version_no)`
  - `uk_track_audio_file_current_quality (current_quality_key)`
- 外键约束：
  - `fk_track_audio_file_track (track_id -> audio_track.id)`
- 业务约束：
  - 同一章节同一格式同一码率只能存在一条 `is_current = 1` 的当前文件。
  - 历史失败、删除或替换文件必须保留不同 `version_no`。
  - `is_current` 只能取 `0` 或 `1`。
  - `file_url` 必须为平台可访问的对象存储地址或 CDN 地址。
  - `file_status = available` 时 `file_url`、`file_size_bytes`、`duration_seconds` 必须有效。
  - `file_status = processing` 时允许文件大小和时长暂未完成回填。
  - `file_status = failed` 时不得被播放服务选用。
  - `file_status = deleted` 时不得被播放服务选用，但记录保留用于审计。
  - `bitrate_kbps > 0`
  - `sample_rate_hz > 0`
  - `file_size_bytes > 0`
  - `duration_seconds >= 0`
  - 可用音频文件的 `duration_seconds` 应与 `audio_track.duration_seconds` 保持一致，允许存在转码误差。
  - 同一章节可存在多个码率文件，播放服务按网络状态和会员权益选择文件。
  - `created_at >= audio_track.created_at`
  - `updated_at >= created_at`

#### `content_upload_task`
内容上传任务表，维护创作者上传书籍、节目、章节和音频文件的处理过程。

- `id`：主键 ID。
- `upload_no`：上传任务编号，业务唯一标识。
- `creator_id`：创作者 ID，关联 `creator_profile.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `file_id`：音频文件 ID，关联 `track_audio_file.id`。
- `upload_type`：上传类型。枚举值：
  - `album`：专辑资料
  - `track`：章节资料
  - `audio_file`：音频文件
  - `cover`：封面图片
  - `batch_tracks`：批量章节
- `source_file_name`：源文件名称。
- `source_file_url`：源文件地址。
- `file_size_bytes`：源文件大小。
- `process_status`：处理状态。枚举值：
  - `submitted`：已提交
  - `uploading`：上传中
  - `uploaded`：上传完成
  - `processing`：处理中
  - `processed`：处理完成
  - `failed`：处理失败
  - `cancelled`：已取消
- `failure_reason`：失败原因。
- `submitted_at`：提交时间。
- `processed_at`：处理完成时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_upload_task_no (upload_no)`
- 外键约束：
  - `fk_content_upload_task_creator (creator_id -> creator_profile.id)`
  - `fk_content_upload_task_album (album_id -> audio_album.id)`
  - `fk_content_upload_task_track (track_id -> audio_track.id)`
  - `fk_content_upload_task_file (file_id -> track_audio_file.id)`
- 业务约束：
  - `creator_id` 必须指向启用且认证通过的创作者。
  - `upload_type = album` 时 `album_id` 可以为空，处理完成后应创建或关联专辑。
  - `upload_type in (track, audio_file, cover, batch_tracks)` 时 `album_id` 必须不为空。
  - `upload_type in (track, audio_file)` 时 `track_id` 可以为空，处理完成后应创建或关联章节。
  - `upload_type = audio_file` 且处理完成后必须关联 `file_id`。
  - `source_file_url` 必须为平台可访问的临时上传地址或对象存储地址。
  - `file_size_bytes` 不为空时必须大于 `0`。
  - `process_status in (submitted, uploading, uploaded, processing)` 时 `processed_at` 必须为空。
  - `process_status = processed` 时 `processed_at` 必须不为空。
  - `process_status = failed` 时 `failure_reason` 必须不为空。
  - `process_status = cancelled` 时不得继续进入审核。
  - `submitted_at >= creator_profile.created_at`
  - `processed_at` 不为空时，`processed_at >= submitted_at`
  - `updated_at >= created_at`

#### `content_audit_record`
内容审核记录表，维护专辑、章节、音频文件、上传任务、评论和创作者资料的审核过程。

- `id`：主键 ID。
- `audit_no`：审核编号，业务唯一标识。
- `upload_task_id`：上传任务 ID，关联 `content_upload_task.id`。
- `target_type`：审核对象类型。枚举值：
  - `album`：专辑
  - `track`：章节
  - `audio_file`：音频文件
  - `upload_task`：上传任务
  - `comment`：评论
  - `creator_profile`：创作者档案
- `target_id`：审核对象 ID。
- `audit_type`：审核类型。枚举值：
  - `machine`：机审
  - `manual`：人工审核
  - `appeal`：申诉复核
- `audit_status`：审核状态。枚举值：
  - `pending`：待审核
  - `approved`：已通过
  - `rejected`：已拒绝
  - `need_modify`：需修改
  - `blocked`：封禁
- `audit_reason`：审核原因。
- `audit_payload`：审核明细，JSON 格式。
- `auditor_name`：审核人名称。
- `audited_at`：审核时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_audit_record_no (audit_no)`
- 外键约束：
  - `fk_content_audit_record_upload_task (upload_task_id -> content_upload_task.id)`
- 业务约束：
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `target_type = audio_file` 时 `target_id` 必须指向 `track_audio_file.id`。
  - `target_type = upload_task` 时 `target_id` 必须指向 `content_upload_task.id`。
  - `target_type = comment` 时 `target_id` 必须指向 `content_comment.id`。
  - `target_type = creator_profile` 时 `target_id` 必须指向 `creator_profile.id`。
  - `audit_status = pending` 时 `audited_at` 必须为空。
  - `audit_status in (approved, rejected, need_modify, blocked)` 时 `audited_at` 必须不为空。
  - `audit_status in (rejected, need_modify, blocked)` 时 `audit_reason` 必须不为空。
  - `audit_type = machine` 时 `auditor_name` 可以为空。
  - 审核通过后应同步更新审核对象的业务状态。
  - 审核拒绝或封禁后不得对用户侧展示对应内容。
  - `audited_at` 不为空时，`audited_at >= created_at`
  - `updated_at >= created_at`

#### `album_price_rule`
专辑价格规则表，维护专辑售卖、会员免费、章节购买和试看规则。

- `id`：主键 ID。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `price_type`：价格类型。枚举值：
  - `free`：全本免费
  - `vip_free`：会员免费
  - `album_paid`：整本付费
  - `track_paid`：章节付费
  - `limited_free`：限时免费
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `album_price_amount`：整本价格。
- `track_price_amount`：单章价格。
- `free_track_count`：免费章节数。
- `effective_from`：生效时间。
- `effective_to`：失效时间。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_album_price_rule_period (album_id, price_type, effective_from)`
- 外键约束：
  - `fk_album_price_rule_album (album_id -> audio_album.id)`
  - `fk_album_price_rule_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `currency_code` 必须指向启用币种。
  - 同一专辑同一时间点只能有一条启用价格规则生效。
  - 启用价格规则的有效期不得与同一专辑其他启用价格规则重叠。
  - `price_type = free` 时 `album_price_amount = 0`，`track_price_amount = 0`。
  - `price_type = vip_free` 时普通用户按试看规则播放，会员用户可完整播放。
  - `price_type = album_paid` 时 `album_price_amount > 0`，`track_price_amount` 可为空或为 `0`。
  - `price_type = track_paid` 时 `track_price_amount > 0`，`album_price_amount` 可为空或为整本打包价。
  - `price_type = limited_free` 时 `effective_to` 必须不为空。
  - `album_price_amount >= 0`
  - `track_price_amount >= 0`
  - `free_track_count >= 0`
  - `free_track_count` 不得大于专辑 `track_count`。
  - 免费章节通常从 `track_no` 最小的正篇章节开始计算。
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - 停用价格规则 `yn = 0` 不参与新增订单定价，但历史订单保留原成交价。
  - `effective_to` 不为空时，`effective_to > effective_from`
  - `created_at >= audio_album.created_at`
  - `updated_at >= created_at`

### 播放互动域
本域用于维护用户播放会话、收听进度、评论、评分、点赞、分享和举报。

表说明：

- `play_session`：播放会话表，记录一次连续播放行为。
- `listening_progress`：收听进度表，维护用户在章节上的最新进度。
- `content_comment`：内容评论表，维护专辑和章节评论。
- `content_rating`：内容评分表，维护用户对专辑的评分。
- `user_reaction`：用户互动表，维护点赞、点踩、分享等轻互动。
- `content_report`：内容举报表，维护用户举报和平台处理结果。
- `user_activity_feed`：用户动态表，维护主播主页近期动态、发布新书、发布节目和内容删除提示。
- `support_ticket`：反馈工单表，维护功能建议、使用反馈、版权投诉和客服处理过程。

依赖关系说明：

- `play_session` 依赖用户、专辑、章节和渠道。
- `listening_progress` 依赖用户、专辑和章节。
- `content_comment`、`content_rating`、`user_reaction` 和 `content_report` 依赖用户以及被互动对象。
- `user_activity_feed` 依赖发布主体，并可关联专辑、章节、节目或动态资源。
- `support_ticket` 依赖用户，并可关联内容举报、订单或上传任务。

#### `play_session`
播放会话表，记录用户一次连续播放章节的行为。

- `id`：主键 ID。
- `session_no`：播放会话编号，业务唯一标识。
- `user_id`：用户 ID，关联 `user_account.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `channel_id`：渠道 ID，关联 `dim_channel.id`。
- `start_position_seconds`：开始播放位置秒数。
- `end_position_seconds`：结束播放位置秒数。
- `played_seconds`：本次实际播放秒数。
- `play_start_at`：播放开始时间。
- `play_end_at`：播放结束时间。
- `play_status`：播放状态。枚举值：
  - `completed`：正常结束
  - `interrupted`：中断
  - `failed`：失败
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_play_session_no (session_no)`
- 外键约束：
  - `fk_play_session_user (user_id -> user_account.id)`
  - `fk_play_session_album (album_id -> audio_album.id)`
  - `fk_play_session_track (track_id -> audio_track.id)`
  - `fk_play_session_channel (channel_id -> dim_channel.id)`
- 业务约束：
  - `user_id` 必须指向未注销用户。
  - `album_id` 必须指向未物理删除的专辑。
  - `track_id` 必须属于当前 `album_id`。
  - `track_id` 必须指向 `track_status = published` 的章节，历史补录数据除外。
  - `channel_id` 必须指向启用渠道。
  - 付费章节播放前必须校验 `entitlement_record`、`member_account` 或 `album_price_rule` 的试看规则。
  - `start_position_seconds >= 0`
  - `end_position_seconds >= 0`
  - `start_position_seconds` 和 `end_position_seconds` 不得超过章节 `duration_seconds`。
  - `play_status = completed` 时 `play_end_at` 必须不为空。
  - `play_status = failed` 时 `played_seconds` 可以为 `0`。
  - `play_status in (completed, interrupted)` 时 `played_seconds` 应大于 `0`。
  - `played_seconds >= 0`
  - `played_seconds` 不得大于 `play_end_at - play_start_at` 对应秒数。
  - `play_end_at` 不为空时，`play_end_at >= play_start_at`
  - 同一用户同一时间允许存在多个播放会话，但同一设备并发播放由业务服务限制。
  - 播放会话创建后不可物理删除，可用于重算播放量和收听时长。

#### `listening_progress`
收听进度表，维护用户在每个章节上的最新进度和完播状态。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `position_seconds`：当前收听位置秒数。
- `duration_seconds`：章节总时长秒数。
- `finished_flag`：是否完播，`1` 表示完播，`0` 表示未完播。
- `last_played_at`：最后播放时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_listening_progress_track (user_id, track_id)`
- 外键约束：
  - `fk_listening_progress_user (user_id -> user_account.id)`
  - `fk_listening_progress_album (album_id -> audio_album.id)`
  - `fk_listening_progress_track (track_id -> audio_track.id)`
- 业务约束：
  - `album_id` 必须指向未物理删除的专辑。
  - `track_id` 必须属于当前 `album_id`。
  - 每个用户每个章节只保留一条最新进度记录。
  - 新播放会话结束后应更新对应章节的最新进度。
  - `position_seconds >= 0`
  - `position_seconds <= duration_seconds`
  - `duration_seconds >= 0`
  - `duration_seconds` 应与 `audio_track.duration_seconds` 保持一致，章节时长修订时允许同步更新。
  - `finished_flag = 1` 时 `position_seconds >= duration_seconds * 0.95`
  - `finished_flag = 0` 时 `position_seconds < duration_seconds * 0.95`
  - `last_played_at >= created_at`
  - `last_played_at` 不得早于用户账号创建时间。
  - 章节下架后进度记录保留，但不得继续产生新进度，补录数据除外。
  - `updated_at >= created_at`

#### `content_comment`
内容评论表，维护用户对专辑或章节发布的评论。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `target_type`：评论对象类型。枚举值：
  - `album`：专辑
  - `track`：章节
- `target_id`：评论对象 ID。
- `parent_comment_id`：父评论 ID，关联 `content_comment.id`。
- `comment_text`：评论内容。
- `audit_status`：审核状态。枚举值：
  - `pending`：待审核
  - `approved`：已通过
  - `rejected`：已拒绝
- `like_count`：点赞数。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - 无
- 外键约束：
  - `fk_content_comment_user (user_id -> user_account.id)`
  - `fk_content_comment_parent (parent_comment_id -> content_comment.id)`
- 业务约束：
  - `user_id` 必须指向状态允许评论的用户。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `target_type = track` 时该章节必须属于可展示专辑。
  - `comment_text` 不得为空，且长度必须符合平台评论长度限制。
  - 新增评论默认 `audit_status = pending` 或按审核策略直接进入 `approved`。
  - `audit_status = approved` 的评论才允许在用户侧公开展示。
  - `audit_status = rejected` 的评论不参与公开展示和互动计数。
  - `like_count >= 0`
  - `like_count` 应由 `user_reaction` 中有效点赞记录聚合生成，允许作为冗余统计字段异步更新。
  - `parent_comment_id` 不为空时，父评论与当前评论的 `target_type`、`target_id` 一致。
  - 父评论不得指向当前评论自身，且不得形成循环回复链。
  - 已被回复的评论不得物理删除，可通过审核状态或软删除策略隐藏。
  - `updated_at >= created_at`

#### `content_rating`
内容评分表，维护用户对专辑的评分。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `rating_score`：评分，取值范围 `1-10`。
- `rating_text`：评分短评。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_rating_user_album (user_id, album_id)`
- 外键约束：
  - `fk_content_rating_user (user_id -> user_account.id)`
  - `fk_content_rating_album (album_id -> audio_album.id)`
- 业务约束：
  - `user_id` 必须指向状态允许评分的用户。
  - `album_id` 必须指向未物理删除且用户侧可见的专辑。
  - 同一用户对同一专辑只能保留一条评分记录，重复评分更新原记录。
  - 用户评分前应至少产生过播放、收藏、订阅、购买或会员可听记录之一。
  - `rating_score >= 1 and rating_score <= 10`
  - `rating_text` 为空时表示仅评分不评论。
  - 评分更新后应触发 `audio_album.rating_score` 的聚合重算。
  - `created_at >= user_account.created_at`
  - `updated_at >= created_at`

#### `user_reaction`
用户互动表，维护点赞、点踩、分享和转发等轻互动。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `target_type`：互动对象类型。枚举值：
  - `album`：专辑
  - `track`：章节
  - `comment`：评论
  - `narrator`：主播
- `target_id`：互动对象 ID。
- `reaction_type`：互动类型。枚举值：
  - `like`：点赞
  - `dislike`：点踩
  - `share`：分享
  - `forward`：转发
- `reaction_status`：互动状态。枚举值：
  - `active`：有效
  - `cancelled`：已取消
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_reaction_key (user_id, target_type, target_id, reaction_type)`
- 外键约束：
  - `fk_user_reaction_user (user_id -> user_account.id)`
- 业务约束：
  - `user_id` 必须指向状态允许互动的用户。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `target_type = comment` 时 `target_id` 必须指向 `content_comment.id`。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`。
  - `reaction_type in (like, dislike)` 时同一用户对同一对象只能保持一个有效态。
  - `reaction_type in (share, forward)` 可记录用户最近一次动作，次数统计由行为日志或统计表扩展。
  - `reaction_status = cancelled` 时该记录不计入点赞、点踩、分享等展示计数。
  - 被互动对象下架或审核拒绝后不得新增有效互动。
  - `updated_at >= created_at`

#### `content_report`
内容举报表，维护用户对专辑、章节、评论和主播的举报记录。

- `id`：主键 ID。
- `report_no`：举报编号，业务唯一标识。
- `user_id`：举报用户 ID，关联 `user_account.id`。
- `target_type`：举报对象类型。枚举值：
  - `album`：专辑
  - `track`：章节
  - `comment`：评论
  - `narrator`：主播
- `target_id`：举报对象 ID。
- `report_reason`：举报原因。枚举值：
  - `copyright`：版权问题
  - `illegal`：违法违规
  - `violent`：暴恐内容
  - `pornographic`：低俗色情
  - `spam`：垃圾广告
  - `other`：其他
- `report_text`：举报说明。
- `handle_status`：处理状态。枚举值：
  - `pending`：待处理
  - `accepted`：已受理
  - `rejected`：已驳回
  - `closed`：已关闭
- `handled_at`：处理时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_report_no (report_no)`
- 外键约束：
  - `fk_content_report_user (user_id -> user_account.id)`
- 业务约束：
  - `user_id` 必须指向状态允许举报的用户。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `target_type = comment` 时 `target_id` 必须指向 `content_comment.id`。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`。
  - 同一用户对同一对象同一举报原因在未处理完成前不得重复提交。
  - `report_reason = other` 时 `report_text` 必须填写。
  - `handle_status = pending` 时 `handled_at` 必须为空。
  - `handle_status in (accepted, rejected, closed)` 时 `handled_at` 不为空。
  - `handle_status = accepted` 表示举报成立，后续可触发内容下架、评论隐藏或账号处理。
  - `handle_status = rejected` 表示举报不成立，不影响被举报对象状态。
  - `handle_status = closed` 表示无需进一步处理或已合并到其他工单。
  - `handled_at` 不为空时，`handled_at >= created_at`
  - `updated_at >= created_at`

#### `user_activity_feed`
用户动态表，维护主播主页、创作者主页和用户个人主页中的近期动态。

- `id`：主键 ID。
- `feed_no`：动态编号，业务唯一标识。
- `actor_user_id`：动态主体用户 ID，关联 `user_account.id`。
- `creator_id`：动态主体创作者 ID，关联 `creator_profile.id`。
- `feed_type`：动态类型。枚举值：
  - `publish_album`：发布新书
  - `publish_program`：发布节目
  - `publish_track`：发布章节
  - `update_album`：更新专辑
  - `delete_resource`：资源删除
  - `follow`：关注
  - `system_notice`：系统动态
- `target_type`：动态对象类型。枚举值：
  - `none`：无对象
  - `album`：专辑
  - `track`：章节
  - `narrator`：主播
  - `organization`：机构
  - `topic`：专题
- `target_id`：动态对象 ID。
- `feed_title`：动态标题。
- `feed_content`：动态内容。
- `visibility`：可见范围。枚举值：
  - `public`：公开
  - `followers`：粉丝可见
  - `private`：仅自己可见
  - `deleted`：已删除
- `published_at`：动态发布时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_user_activity_feed_no (feed_no)`
- 外键约束：
  - `fk_user_activity_feed_actor (actor_user_id -> user_account.id)`
  - `fk_user_activity_feed_creator (creator_id -> creator_profile.id)`
- 业务约束：
  - `actor_user_id` 和 `creator_id` 至少填写一个。
  - `creator_id` 不为空时，动态主体应与该创作者关联用户一致。
  - `target_type = none` 时 `target_id` 必须为空。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`。
  - `target_type = organization` 时 `target_id` 必须指向 `content_organization.id`。
  - `target_type = topic` 时 `target_id` 必须指向 `content_topic.id`。
  - `feed_type = publish_album` 时 `target_type = album`。
  - `feed_type = publish_track` 时 `target_type = track`。
  - `visibility = deleted` 的动态不在用户侧展示，但保留历史记录。
  - `published_at >= created_at`
  - `updated_at >= created_at`

#### `support_ticket`
反馈工单表，维护功能建议、使用反馈、版权投诉、支付问题和客服处理过程。

- `id`：主键 ID。
- `ticket_no`：工单编号，业务唯一标识。
- `user_id`：提交用户 ID，关联 `user_account.id`，未登录用户提交时为空。
- `ticket_type`：工单类型。枚举值：
  - `feature_feedback`：功能建议
  - `usage_feedback`：使用反馈
  - `copyright_complaint`：版权投诉
  - `payment_issue`：支付问题
  - `account_issue`：账号问题
  - `content_issue`：内容问题
  - `other`：其他问题
- `related_type`：关联对象类型。枚举值：
  - `none`：无关联对象
  - `album`：专辑
  - `track`：章节
  - `content_order`：内容订单
  - `recharge_order`：充值订单
  - `payment`：支付流水
  - `refund`：退款单
  - `upload_task`：上传任务
  - `report`：举报记录
- `related_id`：关联对象 ID。
- `ticket_title`：工单标题。
- `ticket_content`：工单内容。
- `contact_mobile`：联系手机号。
- `contact_email`：联系邮箱。
- `ticket_status`：工单状态。枚举值：
  - `submitted`：已提交
  - `processing`：处理中
  - `waiting_user`：等待用户补充
  - `resolved`：已解决
  - `rejected`：已驳回
  - `closed`：已关闭
- `handle_result`：处理结果。
- `submitted_at`：提交时间。
- `handled_at`：处理时间。
- `closed_at`：关闭时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_support_ticket_no (ticket_no)`
- 外键约束：
  - `fk_support_ticket_user (user_id -> user_account.id)`
- 业务约束：
  - `user_id` 为空时表示未登录用户提交的公开反馈，`contact_mobile` 和 `contact_email` 至少填写一个。
  - `user_id` 不为空时必须指向未注销用户。
  - `contact_mobile` 不为空时必须符合手机号格式。
  - `contact_email` 不为空时必须符合邮箱格式。
  - `related_type = none` 时 `related_id` 必须为空。
  - `related_type != none` 时 `related_id` 必须不为空，并按对象类型指向对应业务表。
  - `ticket_type = copyright_complaint` 时 `ticket_content` 必须包含权利说明或投诉材料摘要。
  - `ticket_type = payment_issue` 时 `related_type` 应为 `content_order`、`recharge_order`、`payment` 或 `refund`。
  - `ticket_status in (submitted, processing, waiting_user)` 时 `closed_at` 必须为空。
  - `ticket_status in (resolved, rejected, closed)` 时 `handled_at` 必须不为空。
  - `ticket_status = closed` 时 `closed_at` 必须不为空。
  - `handle_result` 在已解决、已驳回和已关闭状态下必须不为空。
  - `submitted_at >= created_at`
  - `handled_at` 不为空时，`handled_at >= submitted_at`
  - `closed_at` 不为空时，`closed_at >= handled_at`
  - `updated_at >= created_at`

### 交易权益域
本域用于维护 VIP 套餐、内容订单、支付流水、退款单和权益核销。

表说明：

- `vip_plan`：VIP 套餐表，维护会员套餐、周期、价格和权益配置。
- `wallet_account`：钱包账户表，维护用户余额账户和冻结金额。
- `wallet_ledger`：钱包流水表，维护充值、消费、退款、冻结和解冻流水。
- `recharge_order`：充值订单表，维护账户充值订单、支付和到账状态。
- `content_order`：内容订单表，维护 VIP、专辑和章节购买订单。
- `content_order_item`：内容订单明细表，维护订单购买对象。
- `payment_record`：支付流水表，维护支付渠道、支付金额和支付状态。
- `refund_record`：退款单表，维护退款申请、审核和打款状态。
- `refund_record_item`：退款明细表，维护内容订单按明细退款的对象和金额。
- `entitlement_record`：权益记录表，维护用户获得的会员、专辑和章节权益。

依赖关系说明：

- `wallet_account` 依赖用户和币种，一个用户可按币种维护多个钱包账户。
- `wallet_ledger` 依赖钱包账户，并可关联充值订单、内容订单、支付流水和退款单。
- `recharge_order` 依赖用户、钱包账户、渠道和币种。
- `content_order` 依赖用户、渠道和币种。
- `content_order_item` 依赖订单，并按购买类型关联 VIP 套餐、专辑或章节。
- `payment_record` 依赖内容订单或充值订单，用于统一记录第三方支付、余额支付和抵扣流水。
- `refund_record` 依赖成功支付流水，按退款对象关联内容订单或充值订单。
- `refund_record_item` 依赖退款单和内容订单明细，用于支撑组合订单、部分章节和部分专辑退款。
- `entitlement_record` 依赖用户和订单，用于记录支付成功后的可用权益。

#### `vip_plan`
VIP 套餐表，定义会员周期、价格和权益配置。

- `id`：主键 ID。
- `plan_code`：套餐编码，业务唯一标识。
- `plan_name`：套餐名称。
- `member_level`：会员等级。枚举值：
  - `vip`：VIP 会员
  - `svip`：超级会员
- `duration_days`：会员有效天数。
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `sale_price_amount`：销售价。
- `original_price_amount`：划线价。
- `benefit_payload`：权益配置，JSON 格式。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_vip_plan_code (plan_code)`
- 外键约束：
  - `fk_vip_plan_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `currency_code` 必须指向启用币种。
  - 启用套餐 `yn = 1` 才能被新增订单引用。
  - 已被订单明细引用的套餐不得物理删除，只能将 `yn` 置为 `0`。
  - `duration_days > 0`
  - `sale_price_amount >= 0`
  - `original_price_amount >= sale_price_amount`
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - `benefit_payload` 必须为合法 JSON，可包含可听范围、免广告、高清音质、会员标识等权益。
  - `member_level = svip` 的套餐权益必须覆盖或高于 `vip` 基础权益。
  - 停用套餐不影响已购买用户的会员有效期和权益。
  - `updated_at >= created_at`

#### `wallet_account`
钱包账户表，维护用户账户余额、冻结金额和可用金额。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `wallet_status`：钱包状态。枚举值：
  - `active`：正常
  - `frozen`：冻结
  - `closed`：已关闭
- `balance_amount`：账户总余额。
- `frozen_amount`：冻结金额。
- `available_amount`：可用余额。
- `opened_at`：开户时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_wallet_account_user_currency (user_id, currency_code)`
- 外键约束：
  - `fk_wallet_account_user (user_id -> user_account.id)`
  - `fk_wallet_account_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `user_id` 必须指向未注销用户。
  - `currency_code` 必须指向启用币种。
  - 同一用户同一币种只能有一个钱包账户。
  - `balance_amount >= 0`
  - `frozen_amount >= 0`
  - `available_amount >= 0`
  - `available_amount = balance_amount - frozen_amount`
  - `wallet_status = active` 时允许充值、消费、退款入账和提现扩展。
  - `wallet_status = frozen` 时不得消费和提现，但允许退款入账。
  - `wallet_status = closed` 时不得新增钱包流水，历史记录保留。
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - `opened_at >= user_account.created_at`
  - `updated_at >= created_at`

#### `wallet_ledger`
钱包流水表，维护充值入账、消费扣减、退款入账、冻结和解冻记录。

- `id`：主键 ID。
- `ledger_no`：钱包流水号，业务唯一标识。
- `wallet_id`：钱包账户 ID，关联 `wallet_account.id`。
- `user_id`：用户 ID，关联 `user_account.id`。
- `ledger_type`：流水类型。枚举值：
  - `recharge`：充值入账
  - `consume`：消费扣减
  - `refund`：退款入账
  - `freeze`：冻结
  - `unfreeze`：解冻
  - `adjust`：人工调整
- `related_type`：关联对象类型。枚举值：
  - `recharge_order`：充值订单
  - `content_order`：内容订单
  - `payment`：支付流水
  - `refund`：退款单
  - `manual`：人工操作
- `related_id`：关联对象 ID。
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `amount_delta`：余额变动金额，正数为增加，负数为扣减。
- `frozen_delta`：冻结金额变动，正数为冻结，负数为解冻。
- `balance_after`：变动后账户总余额。
- `frozen_after`：变动后冻结金额。
- `available_after`：变动后可用余额。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_wallet_ledger_no (ledger_no)`
- 外键约束：
  - `fk_wallet_ledger_wallet (wallet_id -> wallet_account.id)`
  - `fk_wallet_ledger_user (user_id -> user_account.id)`
  - `fk_wallet_ledger_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `wallet_id` 对应的钱包账户必须属于当前 `user_id`。
  - `currency_code` 必须与钱包账户币种一致。
  - `amount_delta` 和 `frozen_delta` 不得同时为 `0`。
  - `ledger_type = recharge` 时 `amount_delta > 0`，`related_type = recharge_order`。
  - `ledger_type = consume` 时 `amount_delta < 0`，`related_type` 应为 `content_order` 或 `payment`。
  - `ledger_type = refund` 时 `amount_delta > 0`，`related_type = refund`。
  - `ledger_type = freeze` 时 `frozen_delta > 0`。
  - `ledger_type = unfreeze` 时 `frozen_delta < 0`。
  - `balance_after >= 0`
  - `frozen_after >= 0`
  - `available_after >= 0`
  - `available_after = balance_after - frozen_after`
  - 按 `wallet_id + created_at + id` 排序后，当前余额应由上一条流水余额和本次变动推导。
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。

#### `recharge_order`
充值订单表，维护用户账户充值、支付和到账状态。

- `id`：主键 ID。
- `recharge_no`：充值订单号，业务唯一标识。
- `user_id`：用户 ID，关联 `user_account.id`。
- `wallet_id`：钱包账户 ID，关联 `wallet_account.id`。
- `channel_id`：充值渠道 ID，关联 `dim_channel.id`。
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `recharge_amount`：充值金额。
- `gift_amount`：赠送金额。
- `payable_amount`：应付金额。
- `recharge_status`：充值状态。枚举值：
  - `created`：已创建
  - `paying`：支付中
  - `paid`：已支付
  - `credited`：已入账
  - `cancelled`：已取消
  - `failed`：充值失败
  - `refunded`：已退款
- `paid_at`：支付完成时间。
- `credited_at`：入账时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_recharge_order_no (recharge_no)`
- 外键约束：
  - `fk_recharge_order_user (user_id -> user_account.id)`
  - `fk_recharge_order_wallet (wallet_id -> wallet_account.id)`
  - `fk_recharge_order_channel (channel_id -> dim_channel.id)`
  - `fk_recharge_order_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `user_id` 必须指向状态允许充值的用户。
  - `wallet_id` 对应的钱包账户必须属于当前 `user_id`。
  - `currency_code` 必须与钱包账户币种一致。
  - `channel_id` 必须指向启用渠道。
  - `recharge_amount > 0`
  - `gift_amount >= 0`
  - `payable_amount >= 0`
  - `payable_amount` 通常等于 `recharge_amount`，赠送金额只影响入账金额。
  - `recharge_status in (created, paying)` 时 `paid_at` 和 `credited_at` 必须为空。
  - `recharge_status in (paid, credited, refunded)` 时 `paid_at` 必须不为空。
  - `recharge_status = credited` 时 `credited_at` 必须不为空，并生成 `wallet_ledger` 充值流水。
  - `recharge_status in (cancelled, failed)` 时不得生成入账流水。
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - `paid_at` 不为空时，`paid_at >= created_at`
  - `credited_at` 不为空时，`credited_at >= paid_at`
  - `updated_at >= created_at`

#### `content_order`
内容订单表，维护用户购买 VIP、专辑或章节形成的订单主信息。

- `id`：主键 ID。
- `order_no`：订单号，业务唯一标识。
- `user_id`：用户 ID，关联 `user_account.id`。
- `channel_id`：下单渠道 ID，关联 `dim_channel.id`。
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `order_type`：订单类型。枚举值：
  - `vip`：会员订单
  - `album`：专辑订单
  - `track`：章节订单
  - `bundle`：组合订单
- `order_status`：订单状态。枚举值：
  - `created`：已创建
  - `paid`：已支付
  - `cancelled`：已取消
  - `refunding`：退款中
  - `refunded`：已退款
  - `closed`：已关闭
- `total_amount`：订单总金额。
- `discount_amount`：优惠金额。
- `payable_amount`：应付金额。
- `paid_at`：支付完成时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_order_no (order_no)`
- 外键约束：
  - `fk_content_order_user (user_id -> user_account.id)`
  - `fk_content_order_channel (channel_id -> dim_channel.id)`
  - `fk_content_order_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `user_id` 必须指向状态允许下单的用户。
  - `channel_id` 必须指向启用渠道。
  - `currency_code` 必须指向启用币种。
  - `order_type = vip` 时订单明细必须且只能包含 `vip_plan` 类型明细。
  - `order_type = album` 时订单明细必须且只能包含 `album` 类型明细。
  - `order_type = track` 时订单明细必须且只能包含 `track` 类型明细。
  - `order_type = bundle` 时订单明细可包含多个不同类型明细。
  - `total_amount >= 0`
  - `discount_amount >= 0`
  - `discount_amount <= total_amount`
  - `payable_amount = total_amount - discount_amount`
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - `order_status = created` 时 `paid_at` 必须为空。
  - `order_status = paid` 时 `paid_at` 不为空。
  - `order_status = cancelled` 时不得再新增成功支付流水。
  - `order_status = refunding` 时必须存在未完结退款单。
  - `order_status = refunded` 时退款成功金额应等于已支付金额。
  - `order_status = closed` 表示订单超时、风控关闭或人工关闭，不得继续支付。
  - 订单支付成功后应生成对应 `entitlement_record`。
  - `created_at >= user_account.created_at`
  - `paid_at` 不为空时，`paid_at >= created_at`
  - `updated_at >= created_at`

#### `content_order_item`
内容订单明细表，维护订单下购买的 VIP 套餐、专辑或章节。

- `id`：主键 ID。
- `order_id`：订单 ID，关联 `content_order.id`。
- `item_type`：明细类型。枚举值：
  - `vip_plan`：VIP 套餐
  - `album`：专辑
  - `track`：章节
- `vip_plan_id`：VIP 套餐 ID，关联 `vip_plan.id`。
- `album_id`：专辑 ID，关联 `audio_album.id`。
- `track_id`：章节 ID，关联 `audio_track.id`。
- `item_name`：明细名称。
- `quantity`：数量。
- `unit_price_amount`：单价。
- `discount_amount`：明细优惠金额。
- `payable_amount`：明细应付金额。
- `item_target_key`：订单明细对象归一化键，由数据库生成，用于规避可空列唯一键失效。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_content_order_item_target (order_id, item_type, item_target_key)`
- 外键约束：
  - `fk_content_order_item_order (order_id -> content_order.id)`
  - `fk_content_order_item_vip_plan (vip_plan_id -> vip_plan.id)`
  - `fk_content_order_item_album (album_id -> audio_album.id)`
  - `fk_content_order_item_track (track_id -> audio_track.id)`
- 业务约束：
  - `quantity > 0`
  - `item_type = vip_plan` 时 `quantity` 固定为 `1`。
  - `item_type in (album, track)` 时 `quantity` 固定为 `1`，重复购买由权益有效性校验拦截。
  - `unit_price_amount >= 0`
  - `discount_amount >= 0`
  - `discount_amount <= quantity * unit_price_amount`
  - `payable_amount = quantity * unit_price_amount - discount_amount`
  - 金额字段必须与订单币种精度一致。
  - `item_target_key` 由 `item_type` 和对应对象 ID 生成，不允许业务侧手动写入。
  - `item_type = vip_plan` 时 `vip_plan_id` 不为空，`album_id` 和 `track_id` 为空。
  - `item_type = vip_plan` 时 `vip_plan_id` 必须指向启用套餐。
  - `item_type = album` 时 `album_id` 不为空，`vip_plan_id` 和 `track_id` 为空。
  - `item_type = album` 时专辑必须处于可购买状态。
  - `item_type = track` 时 `album_id` 和 `track_id` 不为空，`vip_plan_id` 为空。
  - `item_type = track` 时章节必须处于可购买状态。
  - `track_id` 不为空时，章节必须属于当前 `album_id`。
  - 同一订单内不得重复出现同一购买对象。
  - 明细 `payable_amount` 汇总应等于订单 `payable_amount`。
  - `created_at >= content_order.created_at`

#### `payment_record`
支付流水表，维护内容订单和充值订单的支付发起、成功和失败记录。

- `id`：主键 ID。
- `payment_no`：支付流水号，业务唯一标识。
- `pay_subject_type`：支付对象类型。枚举值：
  - `content_order`：内容订单
  - `recharge_order`：充值订单
- `pay_subject_id`：支付对象 ID。
- `payment_channel`：支付渠道。枚举值：
  - `wechat_pay`：微信支付
  - `alipay`：支付宝
  - `apple_pay`：苹果支付
  - `balance`：余额支付
  - `coupon`：优惠券抵扣
- `currency_code`：币种编码，关联 `dim_currency.currency_code`。
- `payment_amount`：支付金额。
- `payment_status`：支付状态。枚举值：
  - `created`：已创建
  - `processing`：处理中
  - `success`：支付成功
  - `failed`：支付失败
  - `closed`：已关闭
- `paid_at`：支付成功时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_payment_record_no (payment_no)`
- 外键约束：
  - `fk_payment_record_currency (currency_code -> dim_currency.currency_code)`
- 业务约束：
  - `pay_subject_type = content_order` 时 `pay_subject_id` 必须指向 `content_order.id`。
  - `pay_subject_type = recharge_order` 时 `pay_subject_id` 必须指向 `recharge_order.id`。
  - `pay_subject_id` 对应支付对象必须处于允许支付状态。
  - `currency_code` 必须与支付对象的 `currency_code` 一致。
  - `payment_amount >= 0`
  - `payment_amount` 不得大于支付对象剩余待支付金额。
  - 金额字段必须符合 `dim_currency.precision_scale` 的精度要求。
  - 同一支付对象允许存在多条支付流水，但最多只能有一条 `payment_status = success` 的现金支付流水。
  - `payment_channel = coupon` 表示优惠抵扣流水，不作为现金支付渠道。
  - `pay_subject_type = recharge_order` 时 `payment_channel` 只能为 `wechat_pay`、`alipay` 或 `apple_pay`。
  - `pay_subject_type = content_order` 时允许使用余额支付和优惠券抵扣组合支付。
  - `payment_status = created` 或 `processing` 时 `paid_at` 必须为空。
  - `payment_status = success` 时 `paid_at` 不为空。
  - `payment_status in (failed, closed)` 时不得生成权益或钱包入账。
  - 内容订单支付成功后应更新 `content_order.order_status = paid`，写入订单 `paid_at`，并生成对应 `entitlement_record`。
  - 充值订单支付成功后应更新 `recharge_order.recharge_status = paid`，写入 `paid_at`，入账完成后再更新为 `credited` 并生成 `wallet_ledger`。
  - `paid_at` 不为空时，`paid_at >= created_at`
  - `created_at >= 支付对象.created_at`
  - `updated_at >= created_at`

#### `refund_record`
退款单表，维护内容订单和充值订单的退款申请、审核和打款结果。

- `id`：主键 ID。
- `refund_no`：退款单号，业务唯一标识。
- `refund_subject_type`：退款对象类型。枚举值：
  - `content_order`：内容订单
  - `recharge_order`：充值订单
- `refund_subject_id`：退款对象 ID。
- `payment_id`：支付流水 ID，关联 `payment_record.id`。
- `refund_reason`：退款原因。
- `refund_amount`：退款金额。
- `refund_status`：退款状态。枚举值：
  - `requested`：已申请
  - `approved`：已通过
  - `rejected`：已拒绝
  - `success`：退款成功
  - `failed`：退款失败
- `requested_at`：申请时间。
- `handled_at`：审核时间。
- `refunded_at`：退款到账时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_refund_record_no (refund_no)`
- 外键约束：
  - `fk_refund_record_payment (payment_id -> payment_record.id)`
- 业务约束：
  - `refund_subject_type = content_order` 时 `refund_subject_id` 必须指向 `content_order.id`。
  - `refund_subject_type = recharge_order` 时 `refund_subject_id` 必须指向 `recharge_order.id`。
  - `refund_subject_id` 对应退款对象必须处于可退款状态。
  - `payment_id` 必须指向 `payment_status = success` 的支付流水。
  - `payment_id` 对应支付对象必须等于当前退款对象。
  - `refund_amount > 0`
  - `refund_amount <= payment_record.payment_amount`
  - 同一支付流水累计退款金额不得超过 `payment_record.payment_amount`。
  - `refund_subject_type = content_order` 时，退款单必须至少存在一条 `refund_record_item` 明细。
  - `refund_subject_type = recharge_order` 时，退款金额不得超过充值订单未消费且可退金额。
  - 金额字段必须符合退款对象币种精度要求。
  - `refund_status = requested` 时 `handled_at` 和 `refunded_at` 必须为空。
  - `refund_status = approved` 时 `handled_at` 必须不为空，`refunded_at` 可为空。
  - `refund_status = rejected` 时 `handled_at` 必须不为空，`refunded_at` 必须为空。
  - `refund_status = success` 时 `handled_at` 和 `refunded_at` 必须不为空。
  - `refund_status = failed` 时 `handled_at` 必须不为空。
  - 内容订单退款成功后应按退款明细撤销或缩短对应 `entitlement_record`。
  - 充值订单退款成功后应生成钱包扣减流水，并更新 `recharge_order.recharge_status = refunded`。
  - `handled_at` 不为空时，`handled_at >= requested_at`
  - `refunded_at` 不为空时，`refunded_at >= handled_at`
  - `requested_at >= 支付对象.paid_at`
  - `created_at >= 退款对象.created_at`
  - `updated_at >= created_at`

#### `refund_record_item`
退款明细表，维护内容订单按订单明细维度发生的退款对象、退款数量和退款金额。

- `id`：主键 ID。
- `refund_id`：退款单 ID，关联 `refund_record.id`。
- `order_item_id`：订单明细 ID，关联 `content_order_item.id`。
- `item_type`：退款明细类型。枚举值：
  - `vip_plan`：VIP 套餐
  - `album`：专辑
  - `track`：章节
- `refund_quantity`：退款数量。
- `refund_amount`：退款金额。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_refund_record_item_order_item (refund_id, order_item_id)`
- 外键约束：
  - `fk_refund_record_item_refund (refund_id -> refund_record.id)`
  - `fk_refund_record_item_order_item (order_item_id -> content_order_item.id)`
- 业务约束：
  - `refund_id` 必须指向 `refund_subject_type = content_order` 的退款单。
  - `order_item_id` 必须属于当前退款单对应的 `content_order`。
  - `item_type` 必须与 `content_order_item.item_type` 一致。
  - `refund_quantity > 0`
  - `refund_quantity <= content_order_item.quantity`
  - `refund_amount > 0`
  - `refund_amount <= content_order_item.payable_amount`
  - 同一订单明细累计退款金额不得超过该明细实付金额。
  - 同一退款单下退款明细 `refund_amount` 汇总必须等于 `refund_record.refund_amount`。
  - `item_type = vip_plan` 时退款成功后应按会员有效期消耗情况撤销或缩短会员权益。
  - `item_type = album` 时退款成功后应撤销对应专辑权益。
  - `item_type = track` 时退款成功后应撤销对应章节权益。
  - 金额字段必须符合订单币种精度要求。
  - `created_at >= refund_record.created_at`

#### `entitlement_record`
权益记录表，维护用户因会员、购买、赠送获得的专辑或章节权益。

- `id`：主键 ID。
- `user_id`：用户 ID，关联 `user_account.id`。
- `source_type`：权益来源。枚举值：
  - `vip`：会员权益
  - `purchase`：购买
  - `gift`：赠送
  - `promotion`：活动
- `order_id`：订单 ID，关联 `content_order.id`。
- `target_type`：权益对象类型。枚举值：
  - `vip`：会员
  - `album`：专辑
  - `track`：章节
- `target_id`：权益对象 ID。
- `valid_from`：权益生效时间。
- `valid_to`：权益失效时间。
- `entitlement_status`：权益状态。枚举值：
  - `active`：有效
  - `expired`：已过期
  - `revoked`：已撤销
- `source_key`：权益来源归一化键，由数据库生成，用于规避可空列唯一键失效。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_entitlement_record_key (user_id, target_type, target_id, source_type, source_key)`
- 外键约束：
  - `fk_entitlement_record_user (user_id -> user_account.id)`
  - `fk_entitlement_record_order (order_id -> content_order.id)`
- 业务约束：
  - `target_type = vip` 时 `target_id` 必须指向 `vip_plan.id`。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = track` 时 `target_id` 必须指向 `audio_track.id`。
  - `source_type = purchase` 时 `order_id` 必须不为空，且订单状态必须为 `paid`。
  - `source_type in (gift, promotion)` 时 `order_id` 可以为空，但必须保留外部活动或人工发放审计信息。
  - `source_key` 由 `source_type` 和 `order_id` 生成，不允许业务侧手动写入。
  - `source_type = vip` 时权益有效期应与会员账户有效期一致或落在会员有效期内。
  - `valid_from` 必须不为空。
  - `valid_to` 不为空时，`valid_to > valid_from`
  - `entitlement_status = active` 时当前时间必须落在有效期内，永久权益 `valid_to` 可为空。
  - `entitlement_status = expired` 时 `valid_to <= 当前时间`。
  - `entitlement_status = revoked` 表示退款、风控或人工撤销，不得继续用于播放鉴权。
  - 同一用户同一对象存在多条权益时，以有效期覆盖且状态为 `active` 的记录为准。
  - `created_at >= user_account.created_at`
  - `order_id` 不为空时，订单必须属于当前 `user_id`。
  - 退款成功后，对应购买权益必须置为 `revoked` 或调整有效期。
  - `updated_at >= created_at`

### 运营推荐域
本域用于维护榜单、榜单明细、推荐位、专题和搜索词。

表说明：

- `ranking_list`：榜单表，维护热播榜、新书榜、完结榜、主播榜等榜单定义。
- `ranking_item`：榜单明细表，维护榜单周期内的专辑或主播排名。
- `recommend_slot`：推荐位表，维护首页、分类页、详情页等推荐位。
- `recommend_item`：推荐明细表，维护推荐位上的专辑、主播、专题和链接。
- `content_topic`：内容专题表，维护平台运营专题。
- `content_topic_item`：专题明细表，维护专题下聚合的专辑、主播和榜单入口。
- `search_query_log`：搜索明细日志表，维护每一次搜索请求、搜索类型、结果数和点击对象。
- `search_keyword_stat`：搜索词统计表，维护搜索热词和搜索结果点击数据。

依赖关系说明：

- `ranking_item` 依赖 `ranking_list`，并按对象类型关联专辑或主播。
- `recommend_item` 依赖 `recommend_slot`，并按对象类型关联专辑、主播、专题或外部链接。
- `content_topic -> content_topic_item`：一个专题可聚合多个专辑、主播或榜单入口。
- `search_query_log -> search_keyword_stat`：搜索明细按日期、渠道和关键词聚合为搜索词统计。

#### `ranking_list`
榜单表，定义平台榜单类型、统计周期和展示范围。

- `id`：主键 ID。
- `ranking_code`：榜单编码，业务唯一标识。
- `ranking_name`：榜单名称。
- `ranking_type`：榜单类型。枚举值：
  - `hot_album`：热播专辑榜
  - `new_album`：新书榜
  - `completed_album`：完结榜
  - `paid_album`：畅销榜
  - `narrator`：主播榜
- `category_id`：分类 ID，关联 `dim_audio_category.id`。
- `period_type`：周期类型。枚举值：
  - `daily`：日榜
  - `weekly`：周榜
  - `monthly`：月榜
  - `total`：总榜
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_ranking_list_code (ranking_code)`
- 外键约束：
  - `fk_ranking_list_category (category_id -> dim_audio_category.id)`
- 业务约束：
  - `category_id` 为空时表示全站榜单，不为空时表示分类榜单。
  - `category_id` 不为空时必须指向启用分类。
  - 启用榜单 `yn = 1` 才能生成新的榜单明细和在前端展示。
  - 已产生榜单明细的榜单不得物理删除，只能将 `yn` 置为 `0`。
  - 同一 `ranking_type`、`category_id`、`period_type` 下启用榜单不允许重复。
  - `ranking_type = narrator` 时榜单明细的 `target_type` 只能为 `narrator`。
  - `ranking_type in (hot_album, new_album, completed_album, paid_album)` 时榜单明细的 `target_type` 只能为 `album`。
  - 停用榜单后历史榜单明细保留，用于历史页面和分析。
  - `updated_at >= created_at`

#### `ranking_item`
榜单明细表，维护榜单在某个统计周期内的排名对象。

- `id`：主键 ID。
- `ranking_id`：榜单 ID，关联 `ranking_list.id`。
- `stat_date`：统计日期。
- `target_type`：排名对象类型。枚举值：
  - `album`：专辑
  - `narrator`：主播
- `target_id`：排名对象 ID。
- `rank_no`：排名。
- `score_value`：榜单得分。
- `play_count`：统计周期播放次数。
- `favorite_count`：统计周期收藏次数。
- `order_count`：统计周期订单数。
- `created_at`：创建时间。

- 唯一性约束：
  - `uk_ranking_item_rank (ranking_id, stat_date, rank_no)`
  - `uk_ranking_item_target (ranking_id, stat_date, target_type, target_id)`
- 外键约束：
  - `fk_ranking_item_ranking (ranking_id -> ranking_list.id)`
- 业务约束：
  - `ranking_id` 必须指向启用榜单。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`。
  - `target_type` 必须与 `ranking_list.ranking_type` 的对象范围一致。
  - `stat_date` 的统计粒度必须与 `ranking_list.period_type` 对齐。
  - 同一榜单同一统计日期内 `rank_no` 必须从 `1` 开始递增。
  - 同一榜单同一统计日期内同一对象只能出现一次。
  - `rank_no > 0`
  - `score_value >= 0`
  - `play_count >= 0`
  - `favorite_count >= 0`
  - `order_count >= 0`
  - `ranking_type = hot_album` 时 `score_value` 主要由播放次数、完播率、收藏数综合计算。
  - `ranking_type = new_album` 时目标专辑应为近期上架专辑。
  - `ranking_type = completed_album` 时目标专辑的 `publish_status` 应为 `completed`。
  - `ranking_type = paid_album` 时 `order_count` 应参与榜单得分。
  - `order_count` 只统计支付成功且未全额退款的有效成交订单，不统计创建、取消、关闭、退款中和已全额退款订单。

#### `recommend_slot`
推荐位表，定义首页、分类页、详情页和播放页的运营位。

- `id`：主键 ID。
- `slot_code`：推荐位编码，业务唯一标识。
- `slot_name`：推荐位名称。
- `page_code`：页面编码。枚举值：
  - `home`：首页
  - `category`：分类页
  - `album_detail`：专辑详情页
  - `player`：播放页
  - `search`：搜索页
- `slot_type`：推荐位类型。枚举值：
  - `banner`：焦点图
  - `album_list`：专辑列表
  - `narrator_list`：主播列表
  - `topic_list`：专题列表
  - `rank_entry`：榜单入口
- `max_item_count`：最大展示数量。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_recommend_slot_code (slot_code)`
- 外键约束：
  - 无
- 业务约束：
  - 启用推荐位 `yn = 1` 才能新增启用推荐明细。
  - 已被推荐明细引用的推荐位不得物理删除，只能将 `yn` 置为 `0`。
  - 同一页面 `page_code` 下启用状态的 `slot_code` 必须唯一。
  - `slot_type = banner` 时推荐明细应配置 `image_url`。
  - `slot_type = album_list` 时推荐明细的 `target_type` 优先为 `album`。
  - `slot_type = narrator_list` 时推荐明细的 `target_type` 优先为 `narrator`。
  - `slot_type = topic_list` 时推荐明细的 `target_type` 优先为 `topic`。
  - `slot_type = rank_entry` 时推荐明细的 `target_type` 优先为 `ranking`。
  - `max_item_count > 0`
  - `max_item_count` 表示同一推荐位同一时间最多展示的启用明细数。
  - `updated_at >= created_at`

#### `recommend_item`
推荐明细表，维护推荐位中的专辑、主播、专题、榜单或链接。

- `id`：主键 ID。
- `slot_id`：推荐位 ID，关联 `recommend_slot.id`。
- `target_type`：推荐对象类型。枚举值：
  - `album`：专辑
  - `narrator`：主播
  - `topic`：专题
  - `ranking`：榜单
  - `url`：外部链接
- `target_id`：推荐对象 ID。
- `title`：展示标题。
- `image_url`：展示图片地址。
- `jump_url`：跳转地址。
- `sort_no`：排序号。
- `effective_from`：生效时间。
- `effective_to`：失效时间。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_recommend_item_sort (slot_id, sort_no, effective_from)`
- 外键约束：
  - `fk_recommend_item_slot (slot_id -> recommend_slot.id)`
- 业务约束：
  - `slot_id` 必须指向启用推荐位。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`，且专辑应为用户侧可展示状态。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`，且主播应为启用状态。
  - `target_type = topic` 时 `target_id` 必须指向 `content_topic.id`，且专题应为已发布状态。
  - `target_type = ranking` 时 `target_id` 必须指向 `ranking_list.id`，且榜单应为启用状态。
  - `target_type = url` 时 `jump_url` 必须不为空，`target_id` 可为空。
  - `target_type != url` 时 `target_id` 必须不为空。
  - `title` 为空时使用目标对象标题或名称作为默认展示标题。
  - `yn = 1` 时当前时间必须落在 `effective_from` 和 `effective_to` 定义的有效期内，永久投放 `effective_to` 可为空。
  - 同一推荐位同一排序号下，启用推荐明细的有效期不得重叠。
  - `effective_to` 不为空时，`effective_to > effective_from`
  - 同一推荐位同一生效时间段内 `sort_no` 不得重复。
  - 同一推荐位同一生效时间段内启用明细数量不得超过 `recommend_slot.max_item_count`。
  - 推荐明细过期后不得继续展示，但历史记录保留用于投放分析。
  - `updated_at >= created_at`

#### `content_topic`
内容专题表，维护精彩专题、活动专题和频道专题。

- `id`：主键 ID。
- `topic_code`：专题编码，业务唯一标识。
- `topic_title`：专题标题。
- `topic_type`：专题类型。枚举值：
  - `editorial`：编辑推荐
  - `promotion`：营销活动
  - `category`：分类专题
  - `festival`：节日专题
- `cover_url`：封面地址。
- `summary`：专题简介。
- `topic_status`：专题状态。枚举值：
  - `draft`：草稿
  - `published`：已发布
  - `offline`：已下线
- `published_at`：发布时间。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_topic_code (topic_code)`
- 外键约束：
  - 无
- 业务约束：
  - `topic_status = draft` 时专题仅运营后台可见。
  - `topic_status = published` 时 `published_at` 不为空。
  - `topic_status = published` 时必须至少存在一条启用的 `content_topic_item`。
  - `topic_status = offline` 时用户侧不可见，但历史推荐和统计记录保留。
  - `topic_type = category` 时专题内容应围绕同一分类或相邻分类组织。
  - `topic_type = promotion` 时可关联活动投放，当前表只保存专题展示信息。
  - `cover_url` 在专题发布时不得为空。
  - `published_at` 不为空时，`published_at >= created_at`
  - `updated_at >= created_at`

#### `content_topic_item`
专题明细表，维护专题下展示的专辑、主播和榜单入口。

- `id`：主键 ID。
- `topic_id`：专题 ID，关联 `content_topic.id`。
- `target_type`：专题对象类型。枚举值：
  - `album`：专辑
  - `narrator`：主播
  - `ranking`：榜单
- `target_id`：专题对象 ID。
- `title`：展示标题。
- `summary`：展示摘要。
- `image_url`：展示图片地址。
- `sort_no`：排序号。
- `yn`：是否启用，`1` 表示启用，`0` 表示停用。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_content_topic_item_target (topic_id, target_type, target_id)`
  - `uk_content_topic_item_sort (topic_id, sort_no)`
- 外键约束：
  - `fk_content_topic_item_topic (topic_id -> content_topic.id)`
- 业务约束：
  - `topic_id` 必须指向未物理删除的专题。
  - `target_type = album` 时 `target_id` 必须指向 `audio_album.id`，且专辑应为用户侧可展示状态。
  - `target_type = narrator` 时 `target_id` 必须指向 `content_narrator.id`，且主播应为启用状态。
  - `target_type = ranking` 时 `target_id` 必须指向 `ranking_list.id`，且榜单应为启用状态。
  - 同一专题内同一对象只能出现一次。
  - `sort_no > 0`
  - 同一专题内 `sort_no` 不得重复。
  - `yn = 1` 的明细才参与专题前端展示。
  - `title` 为空时使用目标对象标题或名称作为默认展示标题。
  - 专题下线后明细关系保留，用于再次发布和历史分析。
  - `created_at >= content_topic.created_at`
  - `updated_at >= created_at`

#### `search_query_log`
搜索明细日志表，维护每一次搜索请求、搜索类型、结果数量和点击对象。

- `id`：主键 ID。
- `query_no`：搜索请求编号，业务唯一标识。
- `user_id`：用户 ID，关联 `user_account.id`，未登录搜索为空。
- `channel_id`：渠道 ID，关联 `dim_channel.id`。
- `keyword`：搜索词。
- `search_type`：搜索类型。枚举值：
  - `all`：综合搜索
  - `album`：专辑搜索
  - `book`：书籍搜索
  - `program`：节目搜索
  - `track`：章节搜索
  - `narrator`：主播搜索
  - `organization`：机构搜索
  - `topic`：专题搜索
- `result_count`：搜索结果数量。
- `clicked_flag`：是否点击结果，`1` 表示点击，`0` 表示未点击。
- `clicked_target_type`：点击对象类型。枚举值：
  - `none`：未点击
  - `album`：专辑
  - `track`：章节
  - `narrator`：主播
  - `organization`：机构
  - `topic`：专题
- `clicked_target_id`：点击对象 ID。
- `created_at`：创建时间，即搜索发生时间。

- 唯一性约束：
  - `uk_search_query_log_no (query_no)`
- 外键约束：
  - `fk_search_query_log_user (user_id -> user_account.id)`
  - `fk_search_query_log_channel (channel_id -> dim_channel.id)`
- 业务约束：
  - `channel_id` 必须指向启用或历史有效渠道。
  - `keyword` 去除首尾空格后不得为空。
  - `search_type = book` 时搜索结果对象主要为有声书专辑。
  - `search_type = program` 时搜索结果对象主要为主播节目专辑。
  - `search_type = album` 时搜索结果对象主要为专辑。
  - `search_type = track` 时搜索结果对象主要为章节。
  - `search_type = narrator` 时搜索结果对象主要为主播。
  - `search_type = organization` 时搜索结果对象主要为机构。
  - `search_type = topic` 时搜索结果对象主要为专题。
  - `result_count >= 0`
  - `clicked_flag = 0` 时 `clicked_target_type = none`，`clicked_target_id` 为空。
  - `clicked_flag = 1` 时 `clicked_target_type != none`，`clicked_target_id` 不为空。
  - `clicked_target_type = album` 时 `clicked_target_id` 必须指向 `audio_album.id`。
  - `clicked_target_type = track` 时 `clicked_target_id` 必须指向 `audio_track.id`。
  - `clicked_target_type = narrator` 时 `clicked_target_id` 必须指向 `content_narrator.id`。
  - `clicked_target_type = organization` 时 `clicked_target_id` 必须指向 `content_organization.id`。
  - `clicked_target_type = topic` 时 `clicked_target_id` 必须指向 `content_topic.id`。
  - `created_at` 记录搜索发生时间。
  - 搜索明细可按合规要求对敏感词、隐私词进行脱敏或不入库。

#### `search_keyword_stat`
搜索词统计表，按日期、渠道和搜索词沉淀搜索行为结果。

- `id`：主键 ID。
- `stat_date`：统计日期。
- `channel_id`：渠道 ID，关联 `dim_channel.id`。
- `keyword`：搜索词。
- `search_count`：搜索次数。
- `result_click_count`：搜索结果点击次数。
- `album_click_count`：专辑点击次数。
- `narrator_click_count`：主播点击次数。
- `created_at`：创建时间。
- `updated_at`：更新时间。

- 唯一性约束：
  - `uk_search_keyword_stat_key (stat_date, channel_id, keyword)`
- 外键约束：
  - `fk_search_keyword_stat_channel (channel_id -> dim_channel.id)`
- 业务约束：
  - `channel_id` 必须指向启用或历史有效渠道。
  - `keyword` 去除首尾空格后不得为空。
  - 同一统计日期、渠道、搜索词只能保留一条统计记录。
  - `search_count >= 0`
  - `result_click_count >= 0`
  - `album_click_count >= 0`
  - `narrator_click_count >= 0`
  - `result_click_count <= search_count`
  - `album_click_count` 只聚合 `clicked_target_type = album` 的搜索点击。
  - `narrator_click_count` 只聚合 `clicked_target_type = narrator` 的搜索点击。
  - `clicked_target_type in (track, organization, topic)` 的搜索点击只计入 `result_click_count`，不计入专辑或主播点击数。
  - `album_click_count + narrator_click_count <= result_click_count`
  - `stat_date` 不得晚于数据生成日期。
  - 搜索词大小写、全半角和繁简归一规则由搜索服务统一处理。
  - 低频、敏感或隐私搜索词可按合规规则脱敏、归并或不入库。
  - 当天统计可被重复刷新，历史封账日期的数据不再修改。
  - `updated_at >= created_at`



