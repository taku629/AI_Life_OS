"""
Kanata — 10年後の自分からの手紙
"""

import os

import streamlit as st
from dotenv import load_dotenv

import db
from generator import generate_letter

load_dotenv()

st.set_page_config(
    page_title="Kanata — 10年後の自分からの手紙",
    page_icon="✉️",
    layout="centered",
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
  .letter-box {
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(165,180,252,0.25);
    border-radius: 16px;
    padding: 28px 32px;
    font-size: 15px;
    line-height: 2.0;
    color: #e2e8f0;
    white-space: pre-wrap;
    margin-top: 16px;
  }
</style>
""", unsafe_allow_html=True)

# ===== ヘッダー =====
st.markdown('<div class="main-title">Kanata ✉️</div>', unsafe_allow_html=True)
st.markdown(
    '<div class="sub-title">10年後の自分から、手紙が届く</div>',
    unsafe_allow_html=True,
)

tab_create, tab_history = st.tabs(["✉️ 手紙を生成", "📂 保存した手紙"])


# ========================================
# タブ1: 手紙を生成
# ========================================

with tab_create:

    if not os.getenv("ANTHROPIC_API_KEY"):
        st.error(
            "ANTHROPIC_API_KEY が設定されていません。"
            "プロジェクトフォルダの `.env` ファイルに APIキーを設定してください。\n\n"
            "例: `ANTHROPIC_API_KEY=sk-ant-xxxxxxxx`"
        )
        st.stop()

    age = st.number_input("現在の年齢", min_value=15, max_value=70, value=25, step=1)

    job = st.text_input(
        "現在の仕事・状況 *",
        placeholder="例: 都内のSIerで働くSE、フリーター中、大学3年生",
    )

    worries = st.text_area(
        "今の悩み・不安 *",
        height=100,
        placeholder="例: 仕事が向いていない気がする、将来が見えない、このままでいいのか不安",
    )

    dreams = st.text_area(
        "本当はやりたいこと・夢 *",
        height=90,
        placeholder="例: 独立して自分のプロダクトを作りたい、海外に住んでみたい",
    )

    excuses = st.text_area(
        "行動できていない理由・言い訳",
        height=90,
        placeholder="例: 時間がない、スキルが足りない、リスクが怖い、まだ準備中",
    )

    tone = st.radio(
        "手紙のトーン",
        options=["hopeful", "strict", "gentle"],
        format_func=lambda x: {
            "hopeful": "🌅 希望的（背中を押してくれる）",
            "strict": "⚡ 厳しめ（正直に現実を話してくれる）",
            "gentle": "🍃 優しい（静かに寄り添ってくれる）",
        }[x],
        horizontal=True,
    )

    st.divider()

    can_generate = bool(job and worries and dreams)
    generate_btn = st.button(
        "✉️ 手紙を受け取る",
        type="primary",
        use_container_width=True,
        disabled=not can_generate,
    )

    if not can_generate:
        st.caption("※ 仕事・状況、悩み・不安、やりたいことは必須です")

    if "generated_letter" not in st.session_state:
        st.session_state.generated_letter = None

    if generate_btn:
        with st.spinner("10年後の自分が、手紙を書いています..."):
            try:
                letter = generate_letter(
                    age=age,
                    job=job,
                    worries=worries,
                    dreams=dreams,
                    excuses=excuses if excuses else "（特になし）",
                    tone=tone,
                )
                db.save_letter(
                    age=age,
                    job=job,
                    worries=worries,
                    dreams=dreams,
                    excuses=excuses if excuses else "（特になし）",
                    tone=tone,
                    letter_text=letter,
                )
                st.session_state.generated_letter = letter
                st.success("手紙が届きました。")
            except Exception as e:
                st.error(f"生成に失敗しました: {e}")

    if st.session_state.generated_letter:
        st.markdown(
            f'<div class="letter-box">{st.session_state.generated_letter}</div>',
            unsafe_allow_html=True,
        )
        st.download_button(
            label="📥 手紙をテキストで保存",
            data=st.session_state.generated_letter.encode("utf-8"),
            file_name=f"kanata_{age}歳.txt",
            mime="text/plain",
            use_container_width=True,
        )


# ========================================
# タブ2: 保存した手紙
# ========================================

with tab_history:
    st.subheader("これまでに受け取った手紙")

    if st.button("更新"):
        st.rerun()

    letters = db.list_letters()

    if not letters:
        st.info("まだ手紙を受け取っていません。「手紙を生成」タブで生成してください。")
    else:
        tone_label = {
            "hopeful": "🌅 希望的",
            "strict": "⚡ 厳しめ",
            "gentle": "🍃 優しい",
        }
        for ltr in letters:
            created_at = ltr["created_at"][:16].replace("T", " ")
            label = tone_label.get(ltr["tone"], ltr["tone"])
            with st.expander(
                f"**{ltr['age']}歳** | {ltr['job'][:20]} | {label} | {created_at}"
            ):
                st.markdown(
                    f'<div class="letter-box">{ltr["letter_text"]}</div>',
                    unsafe_allow_html=True,
                )
                col_dl, col_del = st.columns([3, 1])
                col_dl.download_button(
                    label="📥 テキストで保存",
                    data=ltr["letter_text"].encode("utf-8"),
                    file_name=f"kanata_{ltr['age']}歳_{ltr['created_at'][:10]}.txt",
                    mime="text/plain",
                    key=f"dl_{ltr['id']}",
                    use_container_width=True,
                )
                if col_del.button("削除", key=f"del_{ltr['id']}", use_container_width=True):
                    db.delete_letter(ltr["id"])
                    st.rerun()
