# PythonとStreamlitでインボイス制度対応の請求書PDF自動生成ツールを作った

## はじめに

フリーランスや個人事業主が毎月繰り返す「請求書作業」。Excelテンプレートをコピーして、金額を手打ちして、PDF化して送る——この流れが地味に時間を食います。

2023年のインボイス制度施行以降、「適格請求書発行事業者番号（T番号）を正確に記載しなければならない」「税率別に内訳を表示しなければならない」という要件が追加され、既存のExcelテンプレートをそのまま使い続けるのが難しくなってきました。

そこで、Python + Streamlit + WeasyPrint を使って**ブラウザで操作できる請求書・見積書PDF生成ツール「QuickInvoice JP」**を作りました。この記事では、設計から実装まで解説します。

---

## 作ったもの

- **請求書・見積書のPDF出力**（A4縦・日本標準フォーマット）
- **インボイス制度対応**（T番号の自動記載）
- **複数税率の混在対応**（8%と10%が混在する場合に税率別内訳を自動表示）
- **ロゴ画像のPDF挿入**（PNG/JPGをアップロードするだけ）
- **自社情報プロファイルの保存・再利用**（SQLite）
- **見積書→請求書ワンクリック変換**
- **作成履歴の管理・再ダウンロード**

**技術スタック：**

| 用途 | 技術 |
|---|---|
| UI | Streamlit |
| PDF生成 | WeasyPrint + Jinja2 |
| データ永続化 | SQLite（標準ライブラリ） |
| 言語 | Python 3.12 |

---

## ディレクトリ構成

```
quickinvoice-jp/
├── app.py                 # Streamlit UI
├── invoice_generator.py   # PDF生成ロジック
├── db.py                  # SQLite管理
├── main.py                # CLIエントリーポイント
├── requirements.txt
├── templates/
│   └── invoice.html       # Jinja2テンプレート
├── sample_data/
│   ├── sample_invoice.json
│   └── sample_estimate.json
└── output/                # 生成PDFの保存先
```

---

## 1. PDF生成エンジンの選定

PythonでPDFを生成するライブラリはいくつかあります：

| ライブラリ | 特徴 | 日本語対応 |
|---|---|---|
| ReportLab | 低レベルAPI。自由度は高いが複雑 | 要フォント設定 |
| fpdf2 | シンプルだが日本語が弱い | 要フォント埋め込み |
| **WeasyPrint** | **HTML/CSSをPDFに変換。日本語◎** | **Googleフォント対応** |
| xhtml2pdf | WeasyPrintより古め | 対応 |

**WeasyPrint** を選んだ理由：

- HTML + CSS で書いたデザインをそのままPDFに変換できる
- Jinja2テンプレートと組み合わせることでデータの差し込みが簡単
- Googleフォント（Noto Sans JP）が使えるので日本語が綺麗に出る
- `@page` ルールでA4用紙サイズを指定できる

```bash
pip install weasyprint jinja2 streamlit
```

> **Note**: WeasyPrintはcairo、pango などのシステムライブラリに依存します。
> インストールは [公式ドキュメント](https://doc.courtbouillon.org/weasyprint/stable/first_steps.html) を参照してください。

---

## 2. PDF生成ロジック（invoice_generator.py）

### 複数税率への対応

インボイス制度では「税率ごとの対象金額と税額の内訳」が必要です。品目ごとに税率を持たせて、グルーピングして集計します。

```python
def calculate_totals(items: list, default_tax_rate: float) -> tuple:
    """
    品目ごとの tax_rate を使って税率別に集計する。
    Returns: (subtotal, total_tax, total, tax_breakdown, is_mixed_tax)
    """
    tax_groups: dict[float, int] = {}

    for item in items:
        rate = float(item.get("tax_rate", default_tax_rate))
        item["tax_rate"] = rate
        item["tax_rate_pct"] = int(rate * 100)
        item["subtotal"] = item["unit_price"] * item["quantity"]
        tax_groups[rate] = tax_groups.get(rate, 0) + item["subtotal"]

    subtotal = sum(item["subtotal"] for item in items)

    tax_breakdown = []
    total_tax = 0
    for rate in sorted(tax_groups.keys()):
        base = tax_groups[rate]
        tax = int(base * rate)
        total_tax += tax
        tax_breakdown.append({
            "rate_pct": int(rate * 100),
            "base": base,
            "tax": tax,
        })

    total = subtotal + total_tax
    is_mixed_tax = len(tax_groups) > 1

    return subtotal, total_tax, total, tax_breakdown, is_mixed_tax
```

**ポイント：**
- 品目に `tax_rate` がなければドキュメント全体のデフォルト税率を使う
- 税率ごとに辞書でグルーピング → `tax_breakdown` リストとして返す
- `is_mixed_tax` フラグをテンプレート側に渡して表示を切り替える

### WeasyPrintでPDF生成

```python
def generate_pdf(data: dict, output_path: str, doc_type: str = "invoice") -> str:
    context = build_context(data, doc_type)
    html_content = render_html(context)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    HTML(string=html_content).write_pdf(output_path)
    return output_path
```

`HTML(string=html_content)` にHTML文字列を渡すだけでPDFに変換してくれます。ファイルパスを渡す方法もありますが、Jinja2でレンダリング済みの文字列を直接渡す方が扱いやすいです。

---

## 3. Jinja2テンプレートの設計

### カスタムフィルター

金額を3桁カンマ区切りにするフィルターを登録します。

```python
env = Environment(loader=FileSystemLoader(TEMPLATE_DIR))
env.filters["number_format"] = lambda v: f"{int(v):,}"
template = env.get_template("invoice.html")
html = template.render(**context)
```

テンプレート側では `{{ item.unit_price | number_format }}` のように使えます。

### 税率別内訳の出し分け

```html
<!-- 品目テーブル: 混合税率の場合だけ税率列を表示 -->
<table class="items-table {% if is_mixed_tax %}mixed-tax{% else %}single-tax{% endif %}">
  <thead>
    <tr>
      <th>品目・内容</th>
      <th>数量</th>
      <th>単位</th>
      {% if is_mixed_tax %}
      <th>税率</th>
      {% endif %}
      <th>単価</th>
      <th>小計</th>
    </tr>
  </thead>
  <tbody>
    {% for item in items %}
    <tr>
      <td>{{ item.name }}</td>
      <td>{{ item.quantity }}</td>
      <td>{{ item.unit }}</td>
      {% if is_mixed_tax %}
      <td><span class="tax-rate-badge">{{ item.tax_rate_pct }}%</span></td>
      {% endif %}
      <td>¥ {{ item.unit_price | number_format }}</td>
      <td>¥ {{ item.subtotal | number_format }}</td>
    </tr>
    {% endfor %}
  </tbody>
</table>

<!-- 税率別内訳 -->
{% for t in tax_breakdown %}
<tr class="tax-row">
  {% if is_mixed_tax %}
  <td>消費税（{{ t.rate_pct }}%）対象: ¥{{ t.base | number_format }}</td>
  {% else %}
  <td>消費税（{{ t.rate_pct }}%）</td>
  {% endif %}
  <td>¥ {{ t.tax | number_format }}</td>
</tr>
{% endfor %}
```

### ロゴ画像の埋め込み

WeasyPrint は base64 エンコードされたデータURLを画像として解釈できます。

```html
{% if logo_data_url %}
<img class="sender-logo" src="{{ logo_data_url }}" alt="ロゴ">
{% endif %}
```

Streamlit側でアップロードされた画像をbase64に変換して渡します：

```python
def image_to_data_url(file_bytes: bytes, mime: str) -> str:
    b64 = base64.b64encode(file_bytes).decode()
    return f"data:{mime};base64,{b64}"

uploaded_logo = st.file_uploader("ロゴ画像", type=["png", "jpg", "jpeg"])
if uploaded_logo:
    raw = uploaded_logo.read()
    st.session_state["logo_b64"] = image_to_data_url(raw, uploaded_logo.type)
```

---

## 4. SQLiteによる履歴・プロファイル管理（db.py）

外部DBサービスに依存しないよう、標準ライブラリのSQLiteを使います。

```python
import sqlite3, json, os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data.db")

def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # dict-like なアクセスを可能にする
    return conn

def init_db():
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sender_profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                profile_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                doc_type TEXT NOT NULL,
                doc_number TEXT NOT NULL,
                client_name TEXT NOT NULL,
                total INTEGER NOT NULL,
                issue_date TEXT NOT NULL,
                data_json TEXT NOT NULL,
                pdf_path TEXT,
                created_at TEXT NOT NULL
            )
        """)
```

**設計のポイント：**
- 自社情報（sender_profiles）は JSON丸ごとシリアライズして保存。カラム数を増やさずに項目を柔軟に追加できる
- documents も同様に `data_json` で全データを持ち、検索用に一部のフィールド（client_name, total, issue_date）だけをカラムとして持つ
- `conn.row_factory = sqlite3.Row` で `row["column_name"]` でアクセスできるようにしている

---

## 5. StreamlitのUIで工夫した点

### 動的な品目行の追加・削除

Streamlitでは `st.session_state` でリストを管理し、ボタンで追加・削除します。

```python
if "items" not in st.session_state:
    st.session_state.items = [
        {"name": "", "quantity": 1, "unit": "式", "unit_price": 0, "tax_rate": 0.10}
    ]

items_to_delete = []
for i, item in enumerate(st.session_state.items):
    c1, c2, c3, c4, c5, c6 = st.columns([4, 1.5, 1.3, 2, 2, 0.8])
    with c1:
        item["name"] = st.text_input("品目", key=f"item_name_{i}", ...)
    # ... 他の列 ...
    with c6:
        if st.button("✕", key=f"del_item_{i}"):
            items_to_delete.append(i)

# 削除は逆順で（インデックスがずれないように）
for idx in reversed(items_to_delete):
    st.session_state.items.pop(idx)

if st.button("＋ 品目を追加"):
    st.session_state.items.append(
        {"name": "", "quantity": 1, "unit": "式", "unit_price": 0, "tax_rate": 0.10}
    )
    st.rerun()
```

**注意点：**
- 各ウィジェットには一意の `key` が必要。ループ内では `key=f"item_name_{i}"` のようにインデックスを使う
- 削除後に `st.rerun()` を呼ぶと画面が再描画される

### 見積書→請求書の変換（セッション注入パターン）

「変換」ボタンを押したとき、別タブのフォームにデータを注入する方法として、Streamlitの `session_state` をウィジェット描画前に書き込むパターンを使います。

```python
# ウィジェット描画よりも前（スクリプトの最上部近く）で処理
if "prefill_ready" in st.session_state:
    prefill = st.session_state.pop("prefill_ready")  # popで一度だけ処理
    client = prefill.get("client", {})

    # ウィジェットのkeyに直接書き込む
    st.session_state["doc_type_radio"] = "請求書"
    st.session_state["c_company"]  = client.get("company", "")
    st.session_state["c_name"]     = client.get("name", "")
    st.session_state["items"]      = prefill.get("items", [])
    st.session_state["show_convert_banner"] = True
```

**なぜこれで動くのか：**
Streamlitのウィジェットは、対応するkeyが `session_state` に存在する場合、その値をデフォルト値として使用します。スクリプト最上部でキーを書き込んでおけば、直後に描画されるウィジェットがその値で初期化されます。

---

## 6. リアルタイム合計計算

PDF生成ボタンを押す前に、現在の入力内容から合計金額をリアルタイムで表示します。

```python
def compute_totals(items: list) -> tuple[int, int, int]:
    subtotal = 0
    tax_groups: dict[float, int] = {}
    for item in items:
        base = int(item["unit_price"]) * item["quantity"]
        subtotal += base
        rate = item.get("tax_rate", 0.10)
        tax_groups[rate] = tax_groups.get(rate, 0) + base
    total_tax = sum(int(base * rate) for rate, base in tax_groups.items())
    return subtotal, total_tax, subtotal + total_tax

subtotal, total_tax, total = compute_totals(st.session_state.items)

col_s1, col_s2, col_s3 = st.columns(3)
col_s1.metric("小計",       f"¥{subtotal:,}")
col_s2.metric("消費税合計", f"¥{total_tax:,}")
col_s3.metric("合計（税込）", f"¥{total:,}")
```

`st.metric` はStreamlitの組み込みコンポーネントで、数値を大きくカード表示してくれます。

---

## 7. ハマりポイントと解決策

### WeasyPrintのインストール（Linux/WSL）

WeasyPrintはcairo、pango、libffiなどのシステムライブラリが必要です。

```bash
# Ubuntu / WSL
sudo apt-get install -y python3-pip libpango-1.0-0 libpangoft2-1.0-0 libffi-dev
pip install weasyprint
```

### Googleフォントが本番で読み込まれない問題

`@import url('https://fonts.googleapis.com/...')` はネットワークアクセスが必要です。ローカル環境では問題ないことが多いですが、オフライン環境では失敗します。

対策：Noto Sans JP フォントファイルをローカルに置いて `@font-face` で参照するか、フォールバックフォントを確認する：

```css
body {
  font-family: 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', 'Meiryo', sans-serif;
}
```

### Streamlitのセッション状態とウィジェットの競合

`st.text_input(key="foo")` が描画された後に `st.session_state["foo"] = "bar"` を書き込んでも、そのレンダリングサイクルでは反映されません。必ずウィジェット描画より**前**で書き込んでから `st.rerun()` する必要があります。

---

## まとめ

| 課題 | 採用した解決策 |
|---|---|
| 日本語PDFの生成 | WeasyPrint + Noto Sans JP |
| 複数税率の集計 | 品目ごとに `tax_rate` を持たせて辞書でグルーピング |
| ロゴ画像の埋め込み | base64データURLとしてHTMLに挿入 |
| データ永続化 | SQLite（外部依存ゼロ） |
| 動的フォーム | session_state でリスト管理 + rerun |
| タブ間データ転送 | ウィジェット描画前にsession_stateに書き込む |

Python + Streamlit の組み合わせは「数日で動くものを作る」という用途に非常に向いています。バックエンド・フロントエンドを分離する必要がなく、Pythonだけで完結するのが学習コスト的にも低いです。

---

## リポジトリ

> GitHub URL（公開後に追記）

フィードバックやPRお待ちしています。

---

## 参考

- [WeasyPrint 公式ドキュメント](https://doc.courtbouillon.org/weasyprint/stable/)
- [Streamlit Docs](https://docs.streamlit.io/)
- [国税庁：インボイス制度について](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/invoice.htm)
- [Jinja2 テンプレートデザイナーズドキュメント](https://jinja.palletsprojects.com/en/3.1.x/templates/)
