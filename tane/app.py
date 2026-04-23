"""
Tane — 質問ベースのサークル形成アプリ
「同じ問いを抱えた人と、3週間だけ深く話す」
"""

import streamlit as st
import db
import circle_manager
import scheduler as sched_module

# DB・スケジューラー初期化
db.init_db()

# スケジューラーはセッションごとに1回だけ起動
if "scheduler_started" not in st.session_state:
    sched_module.start_scheduler()
    st.session_state["scheduler_started"] = True

# ===== ページ設定 =====
st.set_page_config(
    page_title="Tane — 同じ問いを持つ人と、3週間だけ",
    page_icon="🌱",
    layout="centered",
)

st.markdown("""
<style>
    .main-title {font-size:2.2rem; font-weight:800; color:#2E7D32; margin-bottom:0.2rem;}
    .subtitle   {font-size:1.1rem; color:#555; margin-bottom:2rem;}
    .card       {background:#f9f9f9; border-radius:12px; padding:1.2rem 1.5rem; margin-bottom:1rem;
                 border-left:4px solid #66BB6A;}
    .card-closed{border-left:4px solid #aaa;}
    .tag        {display:inline-block; background:#E8F5E9; color:#2E7D32; border-radius:20px;
                 padding:2px 10px; font-size:0.8rem; margin-right:4px;}
    .badge-week {background:#FFF9C4; color:#F57F17; border-radius:8px; padding:2px 8px; font-size:0.8rem;}
</style>
""", unsafe_allow_html=True)

# ===== ヘッダー =====
st.markdown('<div class="main-title">🌱 Tane</div>', unsafe_allow_html=True)
st.markdown('<div class="subtitle">同じ問いを持つ5人と、3週間だけ深く話す</div>', unsafe_allow_html=True)

# ===== タブ =====
tab_submit, tab_circles, tab_admin = st.tabs(["質問を投げる", "サークルを見る", "管理（Admin）"])


# ─────────────────────────────────────────
# タブ①：質問投稿フォーム
# ─────────────────────────────────────────
with tab_submit:
    st.subheader("今、あなたの中にある問いは？")
    st.caption("答えを求めなくていい。ただ、同じことを考えている人と話してみませんか。")

    with st.form("question_form", clear_on_submit=True):
        name = st.text_input(
            "ニックネーム（匿名OK）",
            placeholder="例: りんご / 26歳会社員",
            max_chars=30,
        )
        contact = st.text_input(
            "連絡先（メール or Discord ID）",
            placeholder="例: taro@example.com / taro#1234",
            help="サークルが組まれたときにお知らせします。外部には公開されません。",
        )
        question = st.text_area(
            "あなたの問い・悩み",
            placeholder=(
                "例: 「やりたいことが多すぎて、何も決められない」\n"
                "例: 「がんばっているのに、なぜか空虚な感じがする」\n"
                "例: 「お金と好きなことを両立できるのか不安」"
            ),
            height=130,
            max_chars=300,
        )
        submitted = st.form_submit_button("🌱 問いを投げる", use_container_width=True)

    if submitted:
        if not name.strip():
            st.error("ニックネームを入力してください。")
        elif not contact.strip():
            st.error("連絡先を入力してください。")
        elif not question.strip():
            st.error("問いを入力してください。")
        else:
            # カテゴリを自動分類
            with st.spinner("カテゴリを分析中..."):
                category = circle_manager.categorize_question(question)
            q_id = db.save_question(name.strip(), contact.strip(), question.strip(), category)
            st.success(f"受け付けました！ カテゴリ: **{category}**")
            st.info(
                "毎週月曜に近い悩みを持つ人たちとサークルを組みます。\n"
                "マッチングされたらご連絡先にお知らせします。🌱"
            )

    # 統計
    stats = db.get_stats()
    st.divider()
    col1, col2, col3 = st.columns(3)
    col1.metric("投稿された問い", stats["total_questions"])
    col2.metric("形成されたサークル", stats["total_circles"])
    col3.metric("待機中の問い", stats["waiting_questions"])


# ─────────────────────────────────────────
# タブ②：サークル一覧
# ─────────────────────────────────────────
with tab_circles:
    st.subheader("現在のサークル")

    active = db.get_active_circles()
    if not active:
        st.info("まだサークルはありません。質問が集まると自動で編成されます。")
    else:
        for c in active:
            members = db.get_circle_members(c["id"])
            sessions = db.get_circle_sessions(c["id"])

            with st.expander(
                f"🌿 {c['theme']}  "
                f"{'✅ 完了' if c['status']=='closed' else f'第{c[\"session_count\"]+1}回まで'}",
                expanded=c["status"] == "active",
            ):
                col_l, col_r = st.columns([3, 1])
                col_l.markdown(f"**テーマ**: {c['theme']}")
                col_r.markdown(f'<span class="badge-week">{c["week_label"]}</span>', unsafe_allow_html=True)

                # メンバー名（ニックネームのみ）
                member_names = [m["name"] for m in members]
                st.markdown("**メンバー**: " + " / ".join(member_names))
                st.caption(f"終了予定: {c['ends_at']}")

                # セッション
                if sessions:
                    st.markdown("---")
                    for s in sessions:
                        st.markdown(f"**第{s['session_number']}回の問いかけ**")
                        st.markdown(s["prompt"])
                        st.caption(f"配信: {s['held_at'][:10] if s['held_at'] else '未配信'}")
                        st.markdown("")

                # 終了サマリー
                if c["status"] == "closed" and c.get("summary"):
                    st.success(f"💬 {c['summary']}")


# ─────────────────────────────────────────
# タブ③：管理（手動マッチング等）
# ─────────────────────────────────────────
with tab_admin:
    st.subheader("管理ツール")
    st.caption("開発・デモ用。本番では認証を追加してください。")

    # 未マッチ質問一覧
    unmatched = db.get_unmatched_questions()
    st.markdown(f"**未マッチ質問: {len(unmatched)} 件**")
    if unmatched:
        for q in unmatched:
            st.markdown(
                f'<div class="card">'
                f'<strong>{q["name"]}</strong> '
                f'<span class="tag">{q.get("category") or "未分類"}</span><br>'
                f'{q["question"]}'
                f'</div>',
                unsafe_allow_html=True,
            )

    st.divider()

    # 手動マッチング実行
    col_btn, col_info = st.columns([2, 3])
    with col_btn:
        if st.button("🔄 今すぐマッチングを実行", use_container_width=True):
            if len(unmatched) < 2:
                st.warning("2件以上の質問が必要です。")
            else:
                with st.spinner("Claude がサークルを編成中..."):
                    # カテゴリ付与
                    for q in unmatched:
                        if not q.get("category"):
                            cat = circle_manager.categorize_question(q["question"])
                            with db.get_conn() as conn:
                                conn.execute(
                                    "UPDATE questions SET category = ? WHERE id = ?",
                                    (cat, q["id"])
                                )
                            q["category"] = cat

                    circles = circle_manager.match_circles(unmatched)

                if not circles:
                    st.warning("サークルを編成できませんでした。")
                else:
                    week_label = db.current_week_label()
                    for cd in circles:
                        circle_id = db.create_circle(cd["theme"], week_label, cd["member_ids"])
                        member_qs = [q["question"] for q in unmatched if q["id"] in cd["member_ids"]]
                        prompt = circle_manager.generate_session_prompt(cd["theme"], 1, member_qs)
                        db.save_session_prompt(circle_id, 1, prompt)
                    st.success(f"{len(circles)} 件のサークルを作成しました！")
                    st.rerun()

    st.divider()

    # 全質問一覧
    st.markdown("**全質問ログ**")
    all_q = db.get_all_questions()
    for q in all_q:
        status = f"サークル#{q['circle_id']}" if q["circle_id"] else "待機中"
        st.markdown(
            f'<div class="card {"card-closed" if q["circle_id"] else ""}">'
            f'[{q["submitted_at"][:10]}] <strong>{q["name"]}</strong> '
            f'<span class="tag">{q.get("category") or "未分類"}</span> '
            f'<em style="color:#999;">{status}</em><br>'
            f'{q["question"]}'
            f'</div>',
            unsafe_allow_html=True,
        )
