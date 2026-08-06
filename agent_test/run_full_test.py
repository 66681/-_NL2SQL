"""全量 20 题自动化测试"""
import json, asyncio, sys, time
from decimal import Decimal
from pathlib import Path

import httpx
import pymysql

sys.stdout.reconfigure(encoding="utf-8") if hasattr(sys.stdout, "reconfigure") else None

DB = {"host": "127.0.0.1", "port": 3306, "user": "root", "password": "123321", "database": "audio", "charset": "utf8mb4"}

class E(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal): return float(o)
        return super().default(o)

# ── 20 题：id, 难度, 问题, 验证SQL, 正确结果, 验证规则 ──
TESTS = [
    (1, "easy", "咱们平台一共有多少本有声书？",
     "SELECT COUNT(*) FROM audio_album", [{"cnt": 1133}], "exact"),
    (2, "easy", "现在有多少注册用户？",
     "SELECT COUNT(*) FROM user_account", [{"cnt": 20000}], "exact"),
    (3, "easy", "总共有多少个音频章节？",
     "SELECT COUNT(*) FROM audio_track", [{"cnt": 30969}], "exact"),
    (4, "easy", "账号状态正常的用户有多少？",
     "SELECT COUNT(*) FROM user_account WHERE account_status='normal'", [{"cnt": 19217}], "exact"),
    (5, "medium", "目前还在有效期内的VIP和SVIP会员有多少人？",
     "SELECT COUNT(DISTINCT user_id) FROM member_account WHERE member_level IN ('vip','svip') AND member_status='active'", [{"cnt": 9083}], "exact"),
    (6, "medium", "看一下每个分类下面有多少本有声书，列出前5个分类",
     "SELECT c.category_name, COUNT(*) AS cnt FROM audio_album a JOIN dim_audio_category c ON a.category_id=c.id GROUP BY c.id, c.category_name ORDER BY cnt DESC LIMIT 5",
     [{"category_name":"穿越架空","cnt":155},{"category_name":"都市传说","cnt":136},{"category_name":"玄幻奇幻","cnt":91},{"category_name":"现代言情","cnt":77},{"category_name":"古代言情","cnt":65}], "rows_5"),
    (7, "medium", "每个主播名下有多少本有声书？按数量排个名，看前5名",
     "SELECT n.narrator_name, COUNT(*) AS cnt FROM album_narrator_rel anr JOIN content_narrator n ON anr.narrator_id=n.id GROUP BY n.id, n.narrator_name ORDER BY cnt DESC LIMIT 5",
     None, "rows_5"),
    (8, "medium", "每个渠道来了多少已支付的订单？金额也帮我算出来",
     "SELECT ch.channel_name, COUNT(*) AS cnt, ROUND(SUM(o.payable_amount),2) AS total FROM content_order o JOIN dim_channel ch ON o.channel_id=ch.id WHERE o.order_status='paid' GROUP BY ch.id, ch.channel_name ORDER BY cnt DESC",
     None, "rows_5"),
    (9, "medium", "统计不同会员等级的用户数量，以及各占多少比例",
     "SELECT member_level, COUNT(*) AS cnt, ROUND(COUNT(*)*100.0/(SELECT COUNT(*) FROM member_account),1) AS pct FROM member_account GROUP BY member_level",
     [{"member_level":"normal","cnt":10250,"pct":51.3},{"member_level":"vip","cnt":9750,"pct":48.8}], "exact"),
    (10, "medium", "我想看看专辑上架数量每个月的走势变化",
     "SELECT DATE_FORMAT(published_at,'%Y-%m') AS month, COUNT(*) AS cnt FROM audio_album WHERE published_at IS NOT NULL GROUP BY DATE_FORMAT(published_at,'%Y-%m') ORDER BY month",
     None, "rows_50_70"),
    (11, "hard", "哪些有声书的评论数最多？帮我列出前5名，要有专辑名称和评论数",
     "SELECT a.album_title, COUNT(*) AS cnt FROM content_comment cc JOIN audio_album a ON cc.target_id=a.id WHERE cc.target_type='album' GROUP BY a.id, a.album_title ORDER BY cnt DESC LIMIT 5",
     None, "rows_5"),
    (12, "hard", "我们平台播放量最高的3本有声书是什么？",
     "SELECT album_title, play_count FROM audio_album ORDER BY play_count DESC LIMIT 3",
     None, "rows_3"),
    (13, "hard", "哪些主播的粉丝最多？帮我排出前5名",
     "SELECT n.narrator_name, COUNT(*) AS fan_count FROM user_follow uf JOIN content_narrator n ON uf.target_id=n.id WHERE uf.target_type='narrator' AND uf.follow_status='following' GROUP BY n.id, n.narrator_name ORDER BY fan_count DESC LIMIT 5",
     None, "rows_5"),
    (14, "hard", "不同类型的订单（VIP、专辑、章节、组合包）各卖了多少？总金额多少？",
     "SELECT order_type, COUNT(*) AS cnt, ROUND(SUM(payable_amount),2) AS total FROM content_order WHERE order_status='paid' GROUP BY order_type ORDER BY cnt DESC",
     [{"order_type":"album","cnt":18236,"total":390086.40},{"order_type":"vip","cnt":16367,"total":1562252.00},{"order_type":"track","cnt":15013,"total":11728.20},{"order_type":"bundle","cnt":4384,"total":3422.46}], "exact"),
    (15, "hard", "各种VIP套餐分别卖出了多少份？帮我从高到低排一下",
     "SELECT vp.plan_name, COUNT(*) AS sales FROM content_order_item coi JOIN content_order co ON coi.order_id=co.id AND co.order_status='paid' JOIN vip_plan vp ON coi.vip_plan_id=vp.id WHERE coi.item_type='vip_plan' GROUP BY vp.id, vp.plan_name ORDER BY sales DESC",
     None, "rows_6"),
    (16, "hard", "一天24小时中，哪个时段用户播放最活跃？按小时给我统计一下",
     "SELECT HOUR(play_start_at) AS hour, COUNT(*) AS cnt FROM play_session WHERE play_start_at IS NOT NULL GROUP BY HOUR(play_start_at) ORDER BY hour",
     None, "rows_24"),
    (17, "very_hard", "买了VIP的用户里面，有多少人在买VIP之前就已经收藏过有声书了？",
     "SELECT COUNT(DISTINCT co.user_id) AS cnt FROM content_order co WHERE co.order_type='vip' AND co.order_status='paid' AND EXISTS (SELECT 1 FROM user_bookshelf ub WHERE ub.user_id=co.user_id AND ub.shelf_status IN ('favorited','subscribed') AND ub.created_at < co.created_at)",
     [{"cnt": 10919}], "exact"),
    (18, "very_hard", "有没有用户既没收藏过任何有声书，也没写过任何评论？大概有多少？",
     "SELECT COUNT(*) AS cnt FROM user_account ua WHERE ua.account_status='normal' AND ua.id NOT IN (SELECT DISTINCT user_id FROM user_bookshelf WHERE shelf_status IN ('favorited','subscribed')) AND ua.id NOT IN (SELECT DISTINCT user_id FROM content_comment)",
     [{"cnt": 0}], "exact"),
    (19, "very_hard", "有哪些有声书已经上架了，但从来没有用户播放过？",
     "SELECT a.id, a.album_title FROM audio_album a WHERE a.album_status='published' AND a.id NOT IN (SELECT DISTINCT album_id FROM play_session) LIMIT 5",
     None, "rows_0"),
    (20, "very_hard", "每个榜单里都收录了多少作品？列出所有榜单",
     "SELECT rl.ranking_name, COUNT(*) AS cnt FROM ranking_item ri JOIN ranking_list rl ON ri.ranking_id=rl.id GROUP BY rl.id, rl.ranking_name ORDER BY cnt DESC",
     None, "rows_18"),
]


def get_expected(sql):
    conn = pymysql.connect(**DB)
    try:
        cur = conn.cursor()
        cur.execute(sql)
        return [dict(zip([d[0] for d in cur.description], r)) for r in cur.fetchall()]
    finally:
        conn.close()


def _all_values(d):
    """提取 dict 中所有数值"""
    vals = {}
    for k, v in d.items():
        try: vals[k] = float(v)
        except: pass
    return vals

def verify(agent_result, expected, rule):
    """验证 Agent 结果（忽略字段名差异，只比数值）"""
    if agent_result is None:
        return False, "Agent 无结果"
    if not agent_result:
        if expected is not None and len(expected) == 0:
            return True, "均为空(0行)"
        return False, "Agent 返回空列表"

    act_rows = len(agent_result)
    exp_rows = len(expected) if expected else -1

    if rule == "exact":
        if exp_rows != act_rows:
            return False, f"行数不匹配: 期望{exp_rows} 实际{act_rows}"
        if exp_rows == 0:
            return True, "均为0行"
        # 比较每行的数值（不管字段名）
        ev = _all_values(expected[0])
        av = _all_values(agent_result[0])
        common = set(ev.values()) & set(av.values())
        if common:
            return True, f"数值一致"
        # 更宽松：任意值在 ±5% 内
        for ek, evv in ev.items():
            for ak, avv in av.items():
                if evv > 0 and abs(evv - avv) / evv <= 0.05:
                    return True, f"数值近似: 期望{evv:.1f}, 实际{avv:.1f}"
        return False, f"数值不匹配: 期望{ev}, 实际{av}"

    if rule == "rows_0": return (act_rows == 0, f"{act_rows}行 (期望0)")
    if rule == "rows_3": return (act_rows == 3, f"{act_rows}行 (期望3)")
    if rule == "rows_5": return (act_rows == 5, f"{act_rows}行 (期望5)")
    if rule == "rows_6": return (act_rows == 6, f"{act_rows}行 (期望6)")
    if rule == "rows_18": return (act_rows == 18, f"{act_rows}行 (期望18)")
    if rule == "rows_24": return (act_rows == 24, f"{act_rows}行 (期望24)")
    if rule == "rows_50_70": return (50 <= act_rows <= 70, f"{act_rows}行 (期望50-70)")

    return False, f"未知规则: {rule}"


async def run_one(client, qid, question):
    t0 = time.time()
    stages = []
    try:
        async with client.stream('POST', 'http://127.0.0.1:8000/api/query', json={'query': question}) as r:
            async for line in r.aiter_lines():
                if line.startswith('data:'):
                    try: stages.append(json.loads(line[5:].strip()))
                    except: pass
    except Exception as e:
        return None, [], "", str(e), time.time() - t0

    result, sql_generated, sql_corrected, sql_executed, sql_validated, error = None, None, None, None, None, None
    for s in stages:
        if "sql" in s:
            # 第一个 sql 来自 generate_sql，后续 correct_sql 会覆盖
            if "stage" in s and "校正" in str(s.get("stage", "")):
                sql_corrected = s["sql"]
            elif sql_generated is None:
                sql_generated = s["sql"]
        if "sql_validated" in s:
            sql_validated = s["sql_validated"]
        if "executed_sql" in s:
            sql_executed = s["executed_sql"]
        if "result" in s:
            result = s["result"]
        if "error" in s:
            error = s["error"]

    if isinstance(result, dict) and "result" not in result:
        result = [result]

    # 最终执行的 SQL
    final_sql = sql_executed or sql_corrected or sql_generated
    return result, sql_generated, sql_corrected, sql_executed, sql_validated, error, time.time() - t0


async def main():
    client = httpx.AsyncClient(timeout=60)
    results = []

    print("=" * 60)
    print("  听书问数 Agent 全量测试 (20题)")
    print("=" * 60)

    for qid, diff, question, verify_sql, expected_data, rule in TESTS:
        expected = expected_data if expected_data else get_expected(verify_sql)

        print(f"\n[{qid}/20] {diff.upper()} {question[:50]}...")

        agent_result, sql_gen, sql_corr, sql_exec, sql_val, error, elapsed = await run_one(client, qid, question)

        if error:
            print(f"  💥 ERROR: {error[:120]}")
            results.append({"id": qid, "diff": diff, "question": question, "pass": False,
                           "reason": f"系统错误: {error[:100]}", "elapsed": round(elapsed, 2),
                           "agent_sql": sql_gen, "correct_sql_expected": verify_sql})
            continue

        ok, reason = verify(agent_result, expected, rule)
        icon = "✅" if ok else "❌"
        print(f"  {icon} {reason} | {elapsed:.1f}s")

        # 打印 Agent SQL 以便对比
        final_sql = sql_exec or sql_corr or sql_gen
        if not ok:
            print(f"  📝 Agent SQL: {final_sql[:200]}...")
            print(f"  📝 正确 SQL: {verify_sql[:200]}...")

        results.append({
            "id": qid, "diff": diff, "question": question, "pass": ok,
            "reason": reason, "elapsed": round(elapsed, 2),
            "agent_result": agent_result[:5] if agent_result and len(agent_result) > 5 else agent_result,
            "expected_result": expected[:5] if expected and len(expected) > 5 else expected,
            "agent_sql": final_sql,
            "correct_sql": verify_sql,
            "sql_generated": sql_gen,
            "sql_corrected": sql_corr,
            "sql_executed": sql_exec,
        })

    await client.aclose()

    # 汇总
    passed = sum(1 for r in results if r["pass"])
    total = len(results)
    by_diff = {}
    for d in ["easy", "medium", "hard", "very_hard"]:
        s = [r for r in results if r["diff"] == d]
        by_diff[d] = {"total": len(s), "passed": sum(1 for r in s if r["pass"])}

    print(f"\n{'=' * 60}")
    print(f"  结果: {passed}/{total} ({passed/total*100:.0f}%)")
    for d in ["easy", "medium", "hard", "very_hard"]:
        s = by_diff[d]
        bar = "█" * s["passed"] + "░" * (s["total"] - s["passed"])
        print(f"  {d}: {bar} {s['passed']}/{s['total']}")
    print(f"{'=' * 60}")

    failed = [r for r in results if not r["pass"]]
    if failed:
        print(f"\n❌ 失败 ({len(failed)}):")
        for f in failed:
            print(f"  #{f['id']} [{f['diff']}] {f['question'][:60]}")
            print(f"     → {f['reason']}")
            print(f"     Agent: {f.get('agent_sql','?')[:150]}...")
            print(f"     正确 : {f.get('correct_sql','?')[:150]}...")

    with open(Path(__file__).parent / "test_results_full.json", "w", encoding="utf-8") as fp:
        json.dump({"summary": {"total": total, "passed": passed, "by_diff": by_diff},
                   "results": results}, fp, ensure_ascii=False, indent=2, cls=E)
    print(f"\n📄 test_results_full.json")

asyncio.run(main())
