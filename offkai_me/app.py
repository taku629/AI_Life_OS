"""
OffKai.me — オフ会LP自動生成アプリ
"""

import json
import os
from datetime import datetime

import streamlit as st
from dotenv import load_dotenv

import db
from generator import generate_event_content, render_html

load_dotenv()

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

st.set_page_config(
    page_title="OffKai.me",
    page_icon="🎉",
    layout="wide",
    initial_sidebar_state="collapsed",
)

db.init_db()

# ===== カスタムCSS =====
st.markdown("""
<style>
  .stApp { background-color: #0f0f1a; }
  .main-title {
    font-size: 48px; font-weight: 900;
    background: linear-gradient(135deg, #fff, #a5b4fc);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    text-align: center; padding: 16px 0 4px;
  }
  .sub-title {
    text-align: center; color: #64748b; font-size: 16px; margin-bottom: 32px;
  }
  div[data-testid="stMetricValue"] { font-size: 20px !important; }
</style>
""", unsafe_allow_html=True)

# ===== ヘッダー =====
st.markdown('<div class="main-title">OffKai.me 🎉</div>', unsafe_allow_html=True)
st.markdown(
    '<div class="sub-title">コミュニティ情報を入力するだけで、オフ会の募集ページが5分で完成する</div>',
    unsafe_allow_html=True,
)

tab_create, tab_history = st.tabs(["✨ 新規作成", "📂 作成履歴"])


# ========================================
# タブ1: 新規作成
# ========================================

with tab_create:

    # API Key チェック
    if not os.getenv("ANTHROPIC_API_KEY"):
        st.error(
            "ANTHROPIC_API_KEY が設定されていません。"
            "プロジェクトフォルダの `.env` ファイルに APIキーを設定してください。\n\n"
            "例: `ANTHROPIC_API_KEY=sk-ant-xxxxxxxx`"
        )
        st.stop()

    col_form, col_preview = st.columns([1, 1], gap="large")

    with col_form:
        st.subheader("コミュニティ情報を入力")

        community_name = st.text_input(
            "コミュニティ名 *",
            placeholder="例: 個人開発LT会、フォトウォーク同好会",
        )
        theme = st.text_input(
            "テーマ・ジャンル *",
            placeholder="例: 個人開発・副業・カメラ・英語学習",
        )

        col_loc, col_count = st.columns(2)
        with col_loc:
            location = st.text_input("開催地域 *", placeholder="例: 東京・渋谷")
        with col_count:
            participant_count = st.select_slider(
                "定員",
                options=["〜10", "10〜20", "20〜30", "30〜50", "50〜"],
                value="10〜20",
            )

        atmosphere = st.selectbox(
            "オフ会の雰囲気",
            [
                "ゆるく・気軽に話せる感じ",
                "真剣に学び合う・成長重視",
                "わいわい楽しくパーティー感",
                "少人数でじっくり深堀り",
                "LT（ライトニングトーク）・発表メイン",
            ],
        )

        date_hint = st.text_input(
            "開催希望時期（任意）",
            placeholder="例: 5月下旬の土曜日、GW明け",
        )

        form_url = st.text_input(
            "参加申し込みフォームのURL（任意）",
            placeholder="例: https://forms.gle/xxxxxxxx",
            help="Google Forms などのURLを貼ると、LPに申し込みボタンが追加されます",
        )

        st.divider()

        generate_btn = st.button(
            "🎉 オフ会ページを生成する",
            type="primary",
            use_container_width=True,
            disabled=not (community_name and theme and location),
        )

        if not (community_name and theme and location):
            st.caption("※ コミュニティ名・テーマ・開催地域は必須です")

    with col_preview:
        st.subheader("プレビュー & ダウンロード")

        if "generated_html" not in st.session_state:
            st.session_state.generated_html = None
            st.session_state.generated_data = None

        if generate_btn:
            with st.spinner("Claude AIがオフ会を企画中... 少々お待ちください"):
                try:
                    generated = generate_event_content(
                        community_name=community_name,
                        theme=theme,
                        location=location,
                        participant_count=participant_count,
                        atmosphere=atmosphere,
                        date_hint=date_hint,
                    )
                    html = render_html(
                        generated=generated,
                        community_name=community_name,
                        location=location,
                        date_hint=date_hint,
                        participant_count=participant_count,
                        form_url=form_url,
                    )

                    # ファイル保存
                    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                    safe_name = community_name.replace(" ", "_").replace("/", "_")
                    html_path = os.path.join(OUTPUT_DIR, f"{safe_name}_{timestamp}.html")
                    with open(html_path, "w", encoding="utf-8") as f:
                        f.write(html)

                    db.save_event(
                        community_name=community_name,
                        theme=theme,
                        location=location,
                        participant_count=participant_count,
                        generated=generated,
                        html_path=html_path,
                    )

                    st.session_state.generated_html = html
                    st.session_state.generated_data = generated
                    st.success("ページの生成が完了しました！")

                except Exception as e:
                    st.error(f"生成に失敗しました: {e}")

        if st.session_state.generated_html:
            generated = st.session_state.generated_data

            # 生成コンテンツのサマリー表示
            st.markdown(f"### {generated.get('catchcopy', '')}")
            st.markdown(f"_{generated.get('concept', '')}_")

            st.divider()

            col_h1, col_h2 = st.columns(2)
            col_h1.markdown("**参加するとこうなる**")
            for h in generated.get("highlights", []):
                col_h1.markdown(f"- {h}")

            col_h2.markdown("**アイスブレイク企画**")
            for ice in generated.get("icebreakers", []):
                col_h2.markdown(f"{ice['emoji']} **{ice['title']}**")
                col_h2.caption(ice['desc'])

            st.divider()

            st.markdown("**当日のタイムライン**")
            for t in generated.get("timeline", []):
                st.markdown(f"`{t['time']}` **{t['title']}** — {t['desc']}")

            st.divider()

            # ダウンロードボタン
            st.download_button(
                label="📥 HTMLファイルをダウンロード",
                data=st.session_state.generated_html.encode("utf-8"),
                file_name=f"offkai_{community_name}.html",
                mime="text/html",
                use_container_width=True,
                help="ダウンロードしたHTMLをブラウザで開くか、GitHub Pagesなどでホストしてシェアできます",
            )

            st.info(
                "💡 **シェア方法**: ダウンロードしたHTMLを Discord に貼る、"
                "または GitHub Pages / Netlify Drop でホストするとURLでシェアできます。"
            )

            # JSON データも確認できるように
            with st.expander("生成されたデータ（JSON）を確認"):
                st.json(generated)


# ========================================
# タブ2: 作成履歴
# ========================================

with tab_history:
    st.subheader("作成済みオフ会ページ一覧")

    if st.button("更新"):
        st.rerun()

    events = db.list_events()

    if not events:
        st.info("まだオフ会ページを作成していません。「新規作成」タブで作成してください。")
    else:
        for ev in events:
            created_at = ev["created_at"][:16].replace("T", " ")
            with st.expander(
                f"**{ev['community_name']}** | {ev['theme']} | {ev['location']} | {created_at}"
            ):
                generated = json.loads(ev["generated_json"])

                st.markdown(f"**キャッチコピー:** {generated.get('catchcopy', '')}")
                st.markdown(f"**コンセプト:** {generated.get('concept', '')}")

                col_dl, col_json, col_del = st.columns([2, 2, 1])

                html_path = ev.get("html_path", "")
                if html_path and os.path.exists(html_path):
                    with open(html_path, encoding="utf-8") as f:
                        html_bytes = f.read().encode("utf-8")
                    col_dl.download_button(
                        label="📥 HTML ダウンロード",
                        data=html_bytes,
                        file_name=f"offkai_{ev['community_name']}.html",
                        mime="text/html",
                        key=f"dl_{ev['id']}",
                        use_container_width=True,
                    )
                else:
                    col_dl.warning("HTMLが見つかりません")

                col_json.download_button(
                    label="📋 JSON データ",
                    data=json.dumps(generated, ensure_ascii=False, indent=2),
                    file_name=f"event_{ev['id']}.json",
                    mime="application/json",
                    key=f"json_{ev['id']}",
                    use_container_width=True,
                )

                if col_del.button("削除", key=f"del_{ev['id']}", use_container_width=True):
                    db.delete_event(ev["id"])
                    st.rerun()
