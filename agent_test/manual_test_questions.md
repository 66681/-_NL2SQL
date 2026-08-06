# 听书问数 Agent 手动测试题集（20 题）

> 使用方法：将"自然语言问题"输入 Agent 查询框，对比 Agent 返回结果与"正确答案"。
> 每条题目都附有验证 SQL（可直接在数据库执行）和标准答案。
> 难度：🟢简单 🟡中等 🟠困难 🔴极难

---

## 🟢 简单（单表单条件聚合）

### Q1 — 平台有多少本有声书？

**自然语言问题**：咱们平台一共有多少本有声书？

**验证 SQL**：
```sql
SELECT COUNT(*) FROM audio_album;
```

**正确答案**：`1133`

---

### Q2 — 有多少注册用户？

**自然语言问题**：现在有多少注册用户？

**验证 SQL**：
```sql
SELECT COUNT(*) FROM user_account;
```

**正确答案**：`20000`

---

### Q3 — 有多少个章节？

**自然语言问题**：总共有多少个音频章节？

**验证 SQL**：
```sql
SELECT COUNT(*) FROM audio_track;
```

**正确答案**：`30969`

---

### Q4 — 正常状态的用户有多少？

**自然语言问题**：账号状态正常的用户有多少？

**验证 SQL**：
```sql
SELECT COUNT(*) FROM user_account WHERE account_status = 'normal';
```

**正确答案**：`19217`

---

### Q5 — 当前有效VIP会员有多少人？

**自然语言问题**：目前还在有效期内的VIP和SVIP会员有多少人？

**验证 SQL**：
```sql
SELECT COUNT(DISTINCT user_id)
FROM member_account
WHERE member_level IN ('vip', 'svip') AND member_status = 'active';
```

```sql
SELECT COUNT(DISTINCT user_id) AS active_vip_svip_count FROM member_account WHERE member_level IN ('vip', 'svip') AND member_status = 'active' AND valid_from <= '2026-06-26' AND (valid_to IS NULL OR valid_to >= '2026-06-26')
```

**正确答案**：`9083`

---

## 🟡 中等（分组 + JOIN + 排名）

### Q6 — 每个分类下有多少本有声书？（Top 5）

**自然语言问题**：看一下每个分类下面有多少本有声书，列出前5个分类

**验证 SQL**：
```sql
SELECT c.category_name, COUNT(*) AS cnt
FROM audio_album a
JOIN dim_audio_category c ON a.category_id = c.id
GROUP BY c.id, c.category_name
ORDER BY cnt DESC
LIMIT 5;
```

**正确答案**：
| category_name | cnt |
|---|---|
| 穿越架空 | 155 |
| 都市传说 | 136 |
| 玄幻奇幻 | 91 |
| 现代言情 | 77 |
| 古代言情 | 65 |

---

### Q7 — 哪个主播的书最多？（Top 5）

**自然语言问题**：每个主播名下有多少本有声书？按数量排个名，看前5名

**验证 SQL**：
```sql
SELECT n.narrator_name, COUNT(*) AS cnt
FROM album_narrator_rel anr
JOIN content_narrator n ON anr.narrator_id = n.id
GROUP BY n.id, n.narrator_name
ORDER BY cnt DESC
LIMIT 5;
```

**正确答案**：每个主播各 1 本（测试数据中每个主播只关联了 1 本有声书）

| narrator_name | cnt |
|---|---|
| 冠冠 | 1 |
| 弹冠剧社 | 1 |
| 清风有声书 | 1 |
| 丹斐有声 | 1 |
| 周建龙本尊 | 1 |

---

### Q8 — 哪个渠道的订单最多？

**自然语言问题**：每个渠道来了多少已支付的订单？金额也帮我算出来

**验证 SQL**：
```sql
SELECT ch.channel_name, COUNT(*) AS cnt, ROUND(SUM(o.payable_amount), 2) AS total
FROM content_order o
JOIN dim_channel ch ON o.channel_id = ch.id
WHERE o.order_status = 'paid'
GROUP BY ch.id, ch.channel_name
ORDER BY cnt DESC;
```

**正确答案**：
| channel_name | cnt | total |
|---|---|---|
| 小程序 | 12000 | 435486.10 |
| 合作渠道 | 12000 | 438315.48 |
| 车载端 | 12000 | 428093.08 |
| 官网 Web | 12000 | 443264.40 |
| 移动 App | 6000 | 222330.00 |

---

### Q9 — 不同会员等级的用户占比

**自然语言问题**：统计不同会员等级的用户数量，以及各占多少比例

**验证 SQL**：
```sql
SELECT member_level, COUNT(*) AS cnt,
       ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM member_account), 1) AS pct
FROM member_account
GROUP BY member_level;
```

**正确答案**：
| member_level | cnt | pct |
|---|---|---|
| normal | 10250 | 51.3% |
| vip | 9750 | 48.8% |

---

### Q10 — 每个月上架了多少新专辑？

**自然语言问题**：我想看看专辑上架数量每个月的走势变化

**验证 SQL**：
```sql
SELECT DATE_FORMAT(published_at, '%Y-%m') AS month, COUNT(*) AS cnt
FROM audio_album
WHERE published_at IS NOT NULL
GROUP BY DATE_FORMAT(published_at, '%Y-%m')
ORDER BY month;
```

**正确答案**：共 61 行，从 `2013-08` 到 `2026-06`，每月 1-4 本

---

## 🟠 困难（多表 JOIN + 复杂条件）

### Q11 — 哪些专辑评论最多？（Top 5）

**自然语言问题**：哪些有声书的评论数最多？帮我列出前5名，要有专辑名称和评论数

**验证 SQL**：
```sql
SELECT a.album_title, COUNT(*) AS cnt
FROM content_comment cc
JOIN audio_album a ON cc.target_id = a.id
WHERE cc.target_type = 'album'
GROUP BY a.id, a.album_title
ORDER BY cnt DESC
LIMIT 5;
```

**正确答案**：
| album_title | cnt |
|---|---|
| 御宴 | 46 |
| 重生六零福气包：我在全球疯狂囤货 | 46 |
| 最强冥界杀神 | 46 |
| 顶级溺宠 | 46 |
| 最后一个道士\|完本畅听\|... | 46 |

---

### Q12 — 播放量最高的3个专辑

**自然语言问题**：我们平台播放量最高的3本有声书是什么？

**验证 SQL**：

```sql
SELECT album_title, play_count
FROM audio_album
ORDER BY play_count DESC
LIMIT 3;
```

**正确答案**：
| album_title | play_count |
|---|---|
| 仙逆\|朱宇演播\|热播动漫原著\|... | 3,900,000,000 |
| 武极天下\|丹羽道演播 | 2,800,000,000 |
| 斗破苍穹\|《缘起》篇动漫热播\|... | 2,300,000,000 |

---

### Q13 — 哪些主播粉丝最多？（Top 5）

**自然语言问题**：哪些主播的粉丝最多？帮我排出前5名

**验证 SQL**：
```sql
SELECT n.narrator_name, COUNT(*) AS fan_count
FROM user_follow uf
JOIN content_narrator n ON uf.target_id = n.id
WHERE uf.target_type = 'narrator' AND uf.follow_status = 'following'
GROUP BY n.id, n.narrator_name
ORDER BY fan_count DESC
LIMIT 5;
```

**正确答案**：每个主播 18 个粉丝

| narrator_name | fan_count |
|---|---|
| 亦心小姐姐 | 18 |
| 弹冠剧社 | 18 |
| 曲中人工作室 | 18 |
| 清风有声书 | 18 |
| 五道口有声剧社 | 18 |

---

### Q14 — 各类订单的销量和金额

**自然语言问题**：不同类型的订单（VIP、专辑、章节、组合包）各卖了多少？总金额多少？

**验证 SQL**：
```sql
SELECT order_type, COUNT(*) AS cnt, ROUND(SUM(payable_amount), 2) AS total
FROM content_order
WHERE order_status = 'paid'
GROUP BY order_type
ORDER BY cnt DESC;
```

**正确答案**：
| order_type | cnt | total |
|---|---|---|
| album | 18236 | 390086.40 |
| vip | 16367 | 1562252.00 |
| track | 15013 | 11728.20 |
| bundle | 4384 | 3422.46 |

---

### Q15 — VIP套餐销量排名

**自然语言问题**：各种VIP套餐分别卖出了多少份？帮我从高到低排一下

**验证 SQL**：
```sql
SELECT vp.plan_name, COUNT(*) AS sales
FROM content_order_item coi
JOIN content_order co ON coi.order_id = co.id AND co.order_status = 'paid'
JOIN vip_plan vp ON coi.vip_plan_id = vp.id
WHERE coi.item_type = 'vip_plan'
GROUP BY vp.id, vp.plan_name
ORDER BY sales DESC;
```

**正确答案**：
| plan_name | sales |
|---|---|
| SVIP 年度会员 | 3069 |
| SVIP 月度会员 | 3006 |
| VIP 季度会员 | 2986 |
| VIP 年度会员 | 2478 |
| SVIP 季度会员 | 2427 |
| VIP 月度会员 | 2401 |

---

### Q16 — 一天中哪个时段播放最多？

**自然语言问题**：一天24小时中，哪个时段用户播放最活跃？按小时给我统计一下

**验证 SQL**：
```sql
SELECT HOUR(play_start_at) AS hour, COUNT(*) AS cnt
FROM play_session
WHERE play_start_at IS NOT NULL
GROUP BY HOUR(play_start_at)
ORDER BY hour;
```

**正确答案**：24 行，每小时约 12400-12600 次，峰值在 1:00（12620 次）。分布非常均匀（测试数据特征）。

---

## 🔴 极难（子查询 / 时序 / 反关联 / 分档）

### Q17 — 买了VIP且购买前就有收藏行为的用户

**自然语言问题**：买了VIP的用户里面，有多少人在买VIP之前就已经收藏过有声书了？

**验证 SQL**：

```sql
SELECT COUNT(DISTINCT co.user_id) AS cnt
FROM content_order co
WHERE co.order_type = 'vip' AND co.order_status = 'paid'
  AND EXISTS (
    SELECT 1 FROM user_bookshelf ub
    WHERE ub.user_id = co.user_id
      AND ub.shelf_status IN ('favorited', 'subscribed')
      AND ub.created_at < co.created_at
  );
```

**正确答案**：`10919`

---

### Q18 — 既没收藏过、也没评论过的沉默用户

**自然语言问题**：有没有用户既没收藏过任何有声书，也没写过任何评论？大概有多少？

**验证 SQL**：
```sql
SELECT COUNT(*) AS cnt
FROM user_account ua
WHERE ua.account_status = 'normal'
  AND ua.id NOT IN (
    SELECT DISTINCT user_id FROM user_bookshelf
    WHERE shelf_status IN ('favorited', 'subscribed')
  )
  AND ua.id NOT IN (
    SELECT DISTINCT user_id FROM content_comment
  );
```

**正确答案**：`0`（测试数据中所有用户都有互动记录）

---

### Q19 — 上架了但从未被播放过的专辑

**自然语言问题**：有哪些有声书已经上架了，但从来没有用户播放过？

**验证 SQL**：
```sql
SELECT a.id, a.album_title
FROM audio_album a
WHERE a.album_status = 'published'
  AND a.id NOT IN (SELECT DISTINCT album_id FROM play_session)
LIMIT 5;
```

**正确答案**：`0 行`（测试数据中所有上架专辑都有播放记录）

---

### Q20 — 各个榜单中都有多少作品

**自然语言问题**：每个榜单里都收录了多少作品？帮我列出所有榜单

**验证 SQL**：
```sql
SELECT rl.ranking_name, COUNT(*) AS cnt
FROM ranking_item ri
JOIN ranking_list rl ON ri.ranking_id = rl.id
GROUP BY rl.id, rl.ranking_name
ORDER BY cnt DESC;
```

**正确答案**：18 个榜单，每个 20 个作品

| ranking_name | cnt |
|---|---|
| 热播榜月榜 | 20 |
| 完结榜总榜 | 20 |
| 畅销榜总榜 | 20 |
| 免费榜周榜 | 20 |
| ... | 20 |

---

## 测试记录表

| # | 问题 | 难度 | Agent 结果 | 正确结果 | 是否通过 | 备注 |
|---|------|------|-----------|---------|---------|------|
| 1 | 平台有多少本有声书 | 🟢 | | 1133 | | |
| 2 | 有多少注册用户 | 🟢 | | 20000 | | |
| 3 | 总共有多少个章节 | 🟢 | | 30969 | | |
| 4 | 账号状态正常的用户 | 🟢 | | 19217 | | |
| 5 | 有效VIP会员有多少 | 🟡 | | 9083 | | |
| 6 | 每个分类下多少书（Top5） | 🟡 | | 见上表 | | |
| 7 | 哪个主播书最多（Top5） | 🟡 | | 各1本 | | |
| 8 | 各渠道订单和金额 | 🟡 | | 见上表 | | |
| 9 | 会员等级用户占比 | 🟡 | | 见上表 | | |
| 10 | 每月上架走势 | 🟡 | | 61行 | | |
| 11 | 评论最多专辑（Top5） | 🟠 | | 见上表 | | |
| 12 | 播放量最高3个专辑 | 🟠 | | 见上表 | | |
| 13 | 粉丝最多主播（Top5） | 🟠 | | 见上表 | | |
| 14 | 各类订单销量金额 | 🟠 | | 见上表 | | |
| 15 | VIP套餐销量排名 | 🟠 | | 见上表 | | |
| 16 | 各时段播放分布 | 🟠 | | 24行 | | |
| 17 | VIP购买前收藏用户 | 🔴 | | 10919 | | |
| 18 | 沉默用户数 | 🔴 | | 0 | | |
| 19 | 上架未播放专辑 | 🔴 | | 0个 | | |
| 20 | 各榜单作品数 | 🔴 | | 见上表 | | |

---

## 考察维度覆盖

| 维度 | 题目 |
|------|------|
| 简单聚合 COUNT | Q1-Q5 |
| WHERE 条件过滤 | Q4, Q5 |
| GROUP BY + ORDER BY + LIMIT | Q6, Q7, Q9, Q10, Q16 |
| 两表 JOIN | Q6, Q7, Q8, Q13, Q17, Q20 |
| 三表 JOIN | Q15 |
| 子查询 (SELECT IN SELECT) | Q9 |
| NOT IN 反关联 | Q18, Q19 |
| EXISTS / 时序比较 | Q17 |
| 多指标聚合 (COUNT+SUM) | Q8, Q14 |
| 时间函数 (DATE_FORMAT, HOUR) | Q10, Q16 |
| 枚举值过滤 (WHERE IN) | Q5, Q17, Q18 |
| 百分比计算 | Q9 |
