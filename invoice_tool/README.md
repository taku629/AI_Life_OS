# QuickInvoice JP

**インボイス制度対応の請求書・見積書をブラウザで作成、即PDF出力**

フリーランス・個人事業主向けの請求書作成ツールです。
ブラウザ上のフォームに情報を入力するだけで、プロ品質のPDFが数秒で完成します。
Python + Streamlit 製、ローカル完結でデータは手元に残ります。

---

## デモ画面

| 新規作成フォーム | 生成されたPDF |
|:---:|:---:|
| ブラウザ上でフォーム入力 | A4・インボイス制度対応のPDF出力 |

> `output/` フォルダに生成されたPDFを開いて確認できます。

---

## 機能一覧

### コア機能
- **請求書・見積書のPDF出力**（A4縦・日本標準フォーマット）
- **インボイス制度対応**（適格請求書発行事業者番号の自動記載）
- **消費税の自動計算**（10%・8%・0% 品目ごとに設定可能）
- **複数税率の混在対応**（8%と10%が混在する場合、税率別に内訳を自動表示）
- **ロゴ画像の貼り付け**（PNG・JPGをアップロードしてPDFに自動挿入）

### UI・管理機能
- **Streamlit WebUI**（ブラウザ操作、コマンド不要）
- **自社情報プロファイル保存**（入力した自社情報・ロゴをワンクリックで保存・再利用）
- **作成履歴の保存**（SQLiteで過去の書類を管理・再ダウンロード）
- **見積書→請求書ワンクリック変換**（作成履歴から見積書を選んで請求書へ変換）
- **PDFブラウザダウンロード**（生成後そのままダウンロード可能）

### CLI（上級者向け）
- `python main.py data.json` でコマンドラインからも実行可能

---

## 技術スタック

| レイヤー | 使用技術 |
|---|---|
| UI | [Streamlit](https://streamlit.io/) |
| PDF生成 | [WeasyPrint](https://weasyprint.org/) + [Jinja2](https://jinja.palletsprojects.com/) |
| データ保存 | SQLite（標準ライブラリ） |
| 言語 | Python 3.9+ |

外部API・クラウドサービスへの依存なし。すべてローカルで動作します。

---

## インストール手順

### 1. リポジトリをクローン

```bash
git clone https://github.com/yourname/quickinvoice-jp.git
cd quickinvoice-jp
```

### 2. 仮想環境を作成・有効化

```bash
python3 -m venv venv

# Mac / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

### 3. 依存ライブラリをインストール

```bash
pip install -r requirements.txt
```

> WeasyPrint はシステムライブラリ（cairo, pango など）に依存します。
> インストールに失敗する場合は [WeasyPrint インストールガイド](https://doc.courtbouillon.org/weasyprint/stable/first_steps.html) を参照してください。

---

## 起動方法

```bash
source venv/bin/activate   # 仮想環境を有効化
streamlit run app.py
```

ブラウザで `http://localhost:8501` が自動的に開きます。

---

## 使い方

### 基本フロー

1. **「新規作成」タブ**を開く
2. 書類タイプ（請求書 / 見積書）を選択
3. 宛先情報・自社情報を入力
4. 品目を追加（品目名・数量・単位・税率・単価）
5. 必要に応じて備考・振込先を入力
6. **「PDF を生成する」**を押す
7. 生成されたPDFをダウンロード

### 自社情報プロファイルの保存

毎回入力する手間を省けます：

1. 自社情報欄に屋号・住所・電話番号・メールを入力
2. 「プロファイル名で保存」に名前を入力して「プロファイルを保存」をクリック
3. 次回以降はサイドバーから保存済みプロファイルを選んで「読み込む」だけ

ロゴ画像も一緒に保存されます。

### 見積書→請求書の変換

1. **「作成履歴」タブ**を開く
2. 変換したい見積書の横にある **「請求書に変換」**ボタンを押す
3. **「新規作成」タブ**に切り替えると、内容がフォームに自動入力されている
4. 書類番号・支払期限を調整して「PDF を生成する」を押す

### 複数税率（8% / 10% 混在）

品目テーブルの「税率」列で品目ごとに税率を選択できます。

- `10%（標準）`: 通常の課税品目
- `8%（軽減税率）`: 食料品など
- `0%（非課税）`: 非課税取引

税率が混在する場合、PDFの合計欄に税率別の内訳が自動表示されます。

---

## ディレクトリ構成

```
quickinvoice-jp/
├── app.py                     # Streamlit UI（メインアプリ）
├── invoice_generator.py       # PDF生成ロジック
├── db.py                      # SQLite管理（履歴・プロファイル）
├── main.py                    # CLIエントリーポイント
├── requirements.txt           # 依存ライブラリ
├── templates/
│   └── invoice.html           # PDF用Jinja2テンプレート
├── sample_data/
│   ├── sample_invoice.json    # 請求書サンプルデータ
│   └── sample_estimate.json   # 見積書サンプルデータ
├── output/                    # 生成PDFの保存先（自動作成）
└── data.db                    # SQLiteデータベース（自動作成）
```

---

## CLIでの使い方（上級者向け）

JSONファイルを直接指定してPDFを生成することもできます。

```bash
# 請求書
python main.py sample_data/sample_invoice.json

# 見積書
python main.py sample_data/sample_estimate.json --type estimate

# 出力先を指定
python main.py data.json --output output/請求書_2026年4月分
```

### 入力JSONの構造

```json
{
  "doc_number": "2026-001",
  "issue_date": "2026年4月11日",
  "due_date": "2026年4月30日",
  "tax_rate": 0.10,
  "invoice_registration_number": "T1234567890123",
  "client": {
    "company": "株式会社サンプル",
    "department": "総務部",
    "name": "山田 太郎",
    "honorific": "御中"
  },
  "sender": {
    "business_name": "フリーランスエンジニア 田中一郎",
    "postal_code": "〒150-0001",
    "address": "東京都渋谷区神宮前1-1-1",
    "tel": "090-1234-5678",
    "email": "ichiro@example.com"
  },
  "items": [
    {
      "name": "Webシステム開発",
      "quantity": 1,
      "unit": "式",
      "unit_price": 150000,
      "tax_rate": 0.10
    },
    {
      "name": "食料品（軽減税率）",
      "quantity": 3,
      "unit": "個",
      "unit_price": 1000,
      "tax_rate": 0.08
    }
  ],
  "notes": "お振込手数料はご負担ください。",
  "bank_info": {
    "bank": "○○銀行",
    "branch": "渋谷支店",
    "account_type": "普通",
    "account_number": "1234567",
    "account_holder": "タナカ イチロウ"
  }
}
```

---

## 動作環境

- Python 3.9 以上
- Windows / macOS / Linux

---

## ライセンス

MIT License

---

## 作者

学生個人開発プロジェクトとして制作。フリーランス・個人事業主向けに販売・提供中。

- 技術スタック: Python / Streamlit / WeasyPrint / SQLite
- お問い合わせ: [your-email@example.com]
