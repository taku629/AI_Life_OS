"""
QuickInvoice JP — Streamlit UI
請求書・見積書をブラウザで作成してPDF出力するアプリ
"""

import base64
import json
import os
from datetime import date, datetime, timedelta

import streamlit as st

import db
from invoice_generator import generate_pdf

# ページ設定
st.set_page_config(
    page_title="QuickInvoice JP",
    page_icon="📄",
    layout="wide",
    initial_sidebar_state="expanded",
)

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

db.init_db()

# ===== ユーティリティ =====

def date_str(d: date) -> str:
    return d.strftime("%Y年%m月%d日")

def format_yen(v: int) -> str:
    return f"¥{int(v):,}"

def compute_totals(items: list) -> tuple[int, int, int]:
    """セッション中の品目リストから合計を計算"""
    subtotal = 0
    tax_groups: dict[float, int] = {}
    for item in items:
        base = int(item["unit_price"]) * item["quantity"]
        subtotal += base
        rate = item.get("tax_rate", 0.10)
        tax_groups[rate] = tax_groups.get(rate, 0) + base
    total_tax = sum(int(base * rate) for rate, base in tax_groups.items())
    return subtotal, total_tax, subtotal + total_tax

def image_to_data_url(file_bytes: bytes, mime: str) -> str:
    b64 = base64.b64encode(file_bytes).decode()
    return f"data:{mime};base64,{b64}"


# ===== セッション初期化 =====

def init_session():
    defaults = {
        "items": [{"name": "", "quantity": 1, "unit": "式", "unit_price": 0, "tax_rate": 0.10}],
        "loaded_sender": None,
        "generated_pdf_path": None,
        "logo_b64": "",
        "logo_mime": "image/png",
        "show_convert_banner": False,
    }
    for k, v in defaults.items():
        if k not in st.session_state:
            st.session_state[k] = v

init_session()


# ===== 見積書→請求書変換: セッション注入（ウィジェット描画前に実行） =====

if "prefill_ready" in st.session_state:
    prefill = st.session_state.pop("prefill_ready")
    client = prefill.get("client", {})
    sender = prefill.get("sender", {})

    st.session_state["doc_type_radio"] = "請求書"
    st.session_state["c_company"]  = client.get("company", "")
    st.session_state["c_dept"]     = client.get("department", "")
    st.session_state["c_name"]     = client.get("name", "")
    st.session_state["c_honor"]    = client.get("honorific", "御中")
    st.session_state["s_biz"]      = sender.get("business_name", "")
    st.session_state["s_postal"]   = sender.get("postal_code", "")
    st.session_state["s_addr"]     = sender.get("address", "")
    st.session_state["s_tel"]      = sender.get("tel", "")
    st.session_state["s_email"]    = sender.get("email", "")
    st.session_state["items"]      = [
        {**item, "tax_rate": item.get("tax_rate", 0.10)}
        for item in prefill.get("items", [])
    ]
    st.session_state["show_convert_banner"] = True
    st.session_state["generated_pdf_path"]  = None


# ===== サイドバー: 自社情報プロファイル =====

with st.sidebar:
    st.header("自社情報プロファイル")

    profiles = db.list_sender_profiles()
    if profiles:
        options = {f"{p['name']} (ID:{p['id']})": p["id"] for p in profiles}
        selected = st.selectbox("保存済みプロファイルを読み込む", ["-- 選択 --"] + list(options.keys()))
        col_load, col_del_p = st.columns(2)
        if col_load.button("読み込む", use_container_width=True):
            pid = options[selected] if selected != "-- 選択 --" else None
            if pid:
                p = db.get_sender_profile(pid)
                if p:
                    st.session_state["s_biz"]    = p.get("business_name", "")
                    st.session_state["s_postal"] = p.get("postal_code", "")
                    st.session_state["s_addr"]   = p.get("address", "")
                    st.session_state["s_tel"]    = p.get("tel", "")
                    st.session_state["s_email"]  = p.get("email", "")
                    if p.get("logo_b64"):
                        st.session_state["logo_b64"]  = p["logo_b64"]
                        st.session_state["logo_mime"] = p.get("logo_mime", "image/png")
                    st.success("読み込みました")
                    st.rerun()
        if col_del_p.button("削除", use_container_width=True):
            pid = options[selected] if selected != "-- 選択 --" else None
            if pid:
                db.delete_sender_profile(pid)
                st.success("削除しました")
                st.rerun()
    else:
        st.info("プロファイルはまだ保存されていません")

    st.divider()
    st.caption("フォームで自社情報を入力後、「プロファイル保存」ボタンで保存できます。ロゴ画像も一緒に保存されます。")


# ===== メインタブ =====

tab_create, tab_history = st.tabs(["📝 新規作成", "📂 作成履歴"])


# ========================================
# タブ1: 新規作成
# ========================================

with tab_create:
    st.title("QuickInvoice JP")
    st.caption("インボイス制度対応の請求書・見積書を作成できます")

    # 見積書変換バナー
    if st.session_state.get("show_convert_banner"):
        st.success("見積書から内容を読み込みました。内容を確認して「PDF を生成する」を押してください。")
        st.session_state["show_convert_banner"] = False

    # ===== 書類設定 =====
    col_type, col_num, col_date = st.columns([2, 2, 2])
    with col_type:
        doc_type_label = st.radio(
            "書類タイプ", ["請求書", "見積書"],
            horizontal=True,
            key="doc_type_radio",
        )
        doc_type = "invoice" if doc_type_label == "請求書" else "estimate"
    with col_num:
        doc_number = st.text_input("書類番号", value=f"{date.today().strftime('%Y')}-001")
    with col_date:
        issue_date = st.date_input("発行日", value=date.today())

    col_due, col_reg = st.columns([2, 3])
    with col_due:
        if doc_type == "invoice":
            due_date    = st.date_input("支払期限", value=date.today() + timedelta(days=30))
            due_date_str    = date_str(due_date)
            valid_until_str = ""
        else:
            valid_until     = st.date_input("見積有効期限", value=date.today() + timedelta(days=30))
            valid_until_str = date_str(valid_until)
            due_date_str    = ""
    with col_reg:
        invoice_reg_number = st.text_input(
            "適格請求書発行事業者番号（任意）",
            placeholder="T1234567890123",
            help="インボイス制度の登録事業者の場合のみ入力してください",
        )

    st.divider()

    # ===== 宛先 & 自社情報 =====
    col_client, col_sender = st.columns(2)

    with col_client:
        st.subheader("宛先情報")
        client_company = st.text_input("会社名・屋号", key="c_company", placeholder="株式会社○○")
        client_dept    = st.text_input("部署名（任意）", key="c_dept")
        col_cn, col_ch = st.columns([3, 1])
        with col_cn:
            client_name = st.text_input("担当者名", key="c_name", placeholder="山田 太郎")
        with col_ch:
            honorific = st.selectbox("敬称", ["御中", "様", ""], key="c_honor")

    with col_sender:
        st.subheader("自社情報（発行者）")
        sender_biz    = st.text_input("屋号・事業者名", key="s_biz")
        sender_postal = st.text_input("郵便番号", key="s_postal", placeholder="〒150-0001")
        sender_addr   = st.text_input("住所",     key="s_addr")
        col_st, col_se = st.columns(2)
        with col_st:
            sender_tel   = st.text_input("電話番号",         key="s_tel")
        with col_se:
            sender_email = st.text_input("メールアドレス",   key="s_email")

        # ロゴアップロード
        st.caption("ロゴ画像（任意）")
        uploaded_logo = st.file_uploader(
            "ロゴ画像をアップロード", type=["png", "jpg", "jpeg"],
            label_visibility="collapsed",
        )
        if uploaded_logo:
            raw = uploaded_logo.read()
            mime = uploaded_logo.type or "image/png"
            st.session_state["logo_b64"]  = image_to_data_url(raw, mime)
            st.session_state["logo_mime"] = mime
        if st.session_state["logo_b64"]:
            st.image(st.session_state["logo_b64"], width=120)
            if st.button("ロゴを削除", key="del_logo"):
                st.session_state["logo_b64"]  = ""
                st.session_state["logo_mime"] = "image/png"
                st.rerun()

        st.divider()
        # プロファイル保存
        save_profile_name = st.text_input("プロファイル名で保存", placeholder="例: メイン事業者情報")
        if st.button("プロファイルを保存", use_container_width=True):
            if save_profile_name and sender_biz:
                profile = {
                    "business_name": sender_biz,
                    "postal_code":   sender_postal,
                    "address":       sender_addr,
                    "tel":           sender_tel,
                    "email":         sender_email,
                    "logo_b64":      st.session_state["logo_b64"],
                    "logo_mime":     st.session_state["logo_mime"],
                }
                db.save_sender_profile(save_profile_name, profile)
                st.success(f"「{save_profile_name}」として保存しました")
            else:
                st.warning("プロファイル名と屋号は必須です")

    st.divider()

    # ===== 品目テーブル =====
    st.subheader("品目")

    TAX_OPTIONS = {0: "0%（非課税）", 8: "8%（軽減税率）", 10: "10%（標準）"}

    # ヘッダー
    h1, h2, h3, h4, h5, h6 = st.columns([4, 1.5, 1.3, 2, 2, 0.8])
    h1.markdown("**品目・内容**")
    h2.markdown("**数量**")
    h3.markdown("**単位**")
    h4.markdown("**税率**")
    h5.markdown("**単価（円）**")
    h6.markdown("**削除**")

    items_to_delete = []
    for i, item in enumerate(st.session_state.items):
        c1, c2, c3, c4, c5, c6 = st.columns([4, 1.5, 1.3, 2, 2, 0.8])
        with c1:
            item["name"] = st.text_input(
                "品目", key=f"item_name_{i}", value=item["name"],
                label_visibility="collapsed", placeholder="品目名を入力",
            )
        with c2:
            item["quantity"] = st.number_input(
                "数量", key=f"item_qty_{i}", value=float(item["quantity"]),
                min_value=0.0, step=1.0, label_visibility="collapsed",
            )
        with c3:
            item["unit"] = st.text_input(
                "単位", key=f"item_unit_{i}", value=item["unit"],
                label_visibility="collapsed", placeholder="式",
            )
        with c4:
            current_pct = int(item.get("tax_rate", 0.10) * 100)
            if current_pct not in TAX_OPTIONS:
                current_pct = 10
            sel_pct = st.selectbox(
                "税率", options=list(TAX_OPTIONS.keys()),
                format_func=lambda x: TAX_OPTIONS[x],
                index=list(TAX_OPTIONS.keys()).index(current_pct),
                key=f"item_tax_{i}",
                label_visibility="collapsed",
            )
            item["tax_rate"] = sel_pct / 100
        with c5:
            item["unit_price"] = st.number_input(
                "単価", key=f"item_price_{i}", value=int(item["unit_price"]),
                min_value=0, step=1000, label_visibility="collapsed",
            )
        with c6:
            if st.button("✕", key=f"del_item_{i}", help="この行を削除"):
                items_to_delete.append(i)

    for idx in reversed(items_to_delete):
        st.session_state.items.pop(idx)
    if items_to_delete:
        st.rerun()

    if st.button("＋ 品目を追加"):
        st.session_state.items.append(
            {"name": "", "quantity": 1, "unit": "式", "unit_price": 0, "tax_rate": 0.10}
        )
        st.rerun()

    # リアルタイム合計表示
    subtotal, total_tax, total = compute_totals(st.session_state.items)

    col_s1, col_s2, col_s3 = st.columns(3)
    col_s1.metric("小計", format_yen(subtotal))
    col_s2.metric("消費税合計", format_yen(total_tax))
    col_s3.metric("合計（税込）", format_yen(total))

    st.divider()

    # ===== 備考・振込先 =====
    col_note, col_bank = st.columns(2)
    with col_note:
        st.subheader("備考（任意）")
        notes = st.text_area(
            "備考", height=120, label_visibility="collapsed",
            placeholder="・お支払いは請求書記載の口座へお振込みください。\n・振込手数料はご負担をお願いいたします。",
        )

    with col_bank:
        st.subheader("振込先（任意）")
        bank_name   = st.text_input("銀行名", placeholder="○○銀行")
        col_b1, col_b2 = st.columns(2)
        with col_b1:
            bank_branch = st.text_input("支店名",   placeholder="渋谷支店")
            bank_type   = st.selectbox("口座種別", ["普通", "当座"])
        with col_b2:
            bank_number = st.text_input("口座番号", placeholder="1234567")
            bank_holder = st.text_input("口座名義", placeholder="タナカ イチロウ")

    st.divider()

    # ===== PDF生成 =====
    if st.button("PDF を生成する", type="primary", use_container_width=True):
        if not client_name and not client_company:
            st.error("宛先の会社名または担当者名を入力してください")
        elif not sender_biz:
            st.error("自社情報の屋号・事業者名を入力してください")
        elif not any(item["name"] for item in st.session_state.items):
            st.error("品目を1件以上入力してください")
        else:
            valid_items = [
                {
                    "name":       item["name"],
                    "quantity":   item["quantity"],
                    "unit":       item["unit"],
                    "unit_price": int(item["unit_price"]),
                    "tax_rate":   item.get("tax_rate", 0.10),
                }
                for item in st.session_state.items if item["name"]
            ]

            data = {
                "doc_number":                  doc_number,
                "issue_date":                  date_str(issue_date),
                "due_date":                    due_date_str,
                "valid_until":                 valid_until_str,
                "tax_rate":                    0.10,   # fallback（品目側の tax_rate が優先される）
                "invoice_registration_number": invoice_reg_number,
                "client": {
                    "company":    client_company,
                    "department": client_dept,
                    "name":       client_name,
                    "honorific":  honorific,
                },
                "sender": {
                    "business_name": sender_biz,
                    "postal_code":   sender_postal,
                    "address":       sender_addr,
                    "tel":           sender_tel,
                    "email":         sender_email,
                },
                "items":     valid_items,
                "notes":     notes,
                "bank_info": {
                    "bank":           bank_name,
                    "branch":         bank_branch,
                    "account_type":   bank_type,
                    "account_number": bank_number,
                    "account_holder": bank_holder,
                } if bank_name else {},
                "logo_data_url": st.session_state["logo_b64"],
            }

            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            prefix    = "invoice" if doc_type == "invoice" else "estimate"
            pdf_path  = os.path.join(OUTPUT_DIR, f"{prefix}_{timestamp}.pdf")

            _, _, gen_total = compute_totals(valid_items)

            with st.spinner("PDFを生成しています..."):
                try:
                    generate_pdf(data, pdf_path, doc_type)
                    db.save_document(doc_type, data, pdf_path, gen_total)
                    st.session_state.generated_pdf_path = pdf_path
                    st.success("PDF の生成が完了しました！")
                except Exception as e:
                    st.error(f"PDF生成に失敗しました: {e}")

    # ダウンロードボタン
    if (
        st.session_state.generated_pdf_path
        and os.path.exists(st.session_state.generated_pdf_path)
    ):
        with open(st.session_state.generated_pdf_path, "rb") as f:
            pdf_bytes = f.read()
        fname = os.path.basename(st.session_state.generated_pdf_path)
        st.download_button(
            label="PDFをダウンロード",
            data=pdf_bytes,
            file_name=fname,
            mime="application/pdf",
            use_container_width=True,
        )


# ========================================
# タブ2: 作成履歴
# ========================================

with tab_history:
    st.title("作成履歴")

    filter_col, refresh_col = st.columns([3, 1])
    with filter_col:
        filter_type = st.radio("表示", ["すべて", "請求書のみ", "見積書のみ"], horizontal=True)
    with refresh_col:
        if st.button("更新", use_container_width=True):
            st.rerun()

    type_map = {"すべて": None, "請求書のみ": "invoice", "見積書のみ": "estimate"}
    docs = db.list_documents(type_map[filter_type])

    if not docs:
        st.info("まだ書類を作成していません。「新規作成」タブで作成してください。")
    else:
        for doc in docs:
            type_label = "請求書" if doc["doc_type"] == "invoice" else "見積書"
            created_at = doc["created_at"][:16].replace("T", " ")
            with st.expander(
                f"[{type_label}] No.{doc['doc_number']} | {doc['client_name']} "
                f"| {format_yen(doc['total'])} | {created_at}"
            ):
                data_dict = json.loads(doc["data_json"])

                # 詳細情報
                st.caption(
                    f"発行日: {doc['issue_date']}　"
                    f"品目数: {len(data_dict.get('items', []))}件"
                )

                col_dl, col_json, col_conv, col_del = st.columns([2, 2, 2, 1])

                # PDF再ダウンロード
                pdf_path = doc.get("pdf_path", "")
                if pdf_path and os.path.exists(pdf_path):
                    with open(pdf_path, "rb") as f:
                        pdf_bytes = f.read()
                    col_dl.download_button(
                        label="PDF ダウンロード",
                        data=pdf_bytes,
                        file_name=os.path.basename(pdf_path),
                        mime="application/pdf",
                        key=f"dl_{doc['id']}",
                        use_container_width=True,
                    )
                else:
                    col_dl.warning("PDFが見つかりません")

                # JSON出力
                col_json.download_button(
                    label="JSON データ",
                    data=json.dumps(data_dict, ensure_ascii=False, indent=2),
                    file_name=f"data_{doc['id']}.json",
                    mime="application/json",
                    key=f"json_{doc['id']}",
                    use_container_width=True,
                )

                # 見積書→請求書変換ボタン
                if doc["doc_type"] == "estimate":
                    if col_conv.button(
                        "請求書に変換",
                        key=f"conv_{doc['id']}",
                        use_container_width=True,
                        help="この見積書の内容を新規作成フォームに読み込みます",
                    ):
                        st.session_state["prefill_ready"] = data_dict
                        st.rerun()
                else:
                    col_conv.empty()

                # 削除
                if col_del.button("削除", key=f"del_doc_{doc['id']}", use_container_width=True):
                    db.delete_document(doc["id"])
                    st.rerun()

        # 変換後バナー（rerun後にhistoryタブが表示されている場合）
        if st.session_state.get("show_convert_banner"):
            st.info("「新規作成」タブに切り替えると、フォームに内容が読み込まれています。")
