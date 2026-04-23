# invoice-gen 導入マニュアル

このマニュアルでは、invoice-gen の初回セットアップから請求書生成までの手順を、初心者の方でも迷わないよう丁寧に説明しています。

---

## 目次

1. [事前確認（Pythonのインストール）](#1-事前確認)
2. [ファイルの展開](#2-ファイルの展開)
3. [仮想環境の作成とライブラリのインストール](#3-ライブラリのインストール)
4. [サンプルで動作確認する](#4-サンプルで動作確認)
5. [自分用のJSONファイルを作る](#5-自分用のjsonを作る)
6. [請求書・見積書を生成する](#6-pdf生成)
7. [よくある質問（Q&A）](#7-qa)

---

## 1. 事前確認

### Pythonがインストールされているか確認する

ターミナル（Windowsはコマンドプロンプト / PowerShell、Macはターミナル）を開いて、以下を実行します。

```
python3 --version
```

`Python 3.9.x` のように表示されれば OK です。

`command not found` と表示された場合は、[Python公式サイト](https://www.python.org/downloads/) からPythonをインストールしてください。

---

## 2. ファイルの展開

配布されたZIPファイルをダウンロードして解凍してください。

解凍後、フォルダの中身は以下のようになっています。

```
invoice_tool/
├── main.py
├── invoice_generator.py
├── requirements.txt
├── templates/
├── sample_data/
└── output/
```

---

## 3. ライブラリのインストール

### 手順①：ターミナルで `invoice_tool` フォルダに移動する

```bash
cd invoice_tool
```

> **補足**: `cd` はフォルダを移動するコマンドです。`invoice_tool` フォルダをドラッグ＆ドロップしてパスをコピーするか、ターミナルで直接入力してください。

### 手順②：仮想環境を作る（推奨）

```bash
python3 -m venv venv
```

### 手順③：仮想環境を有効にする

**Macの場合：**
```bash
source venv/bin/activate
```

**Windowsの場合：**
```
venv\Scripts\activate
```

画面の左端に `(venv)` と表示されれば有効化完了です。

### 手順④：ライブラリをインストールする

```bash
pip install -r requirements.txt
```

インストールに数分かかる場合があります。エラーが出た場合は後述のQ&Aをご確認ください。

---

## 4. サンプルで動作確認

インストールが完了したら、まずサンプルデータで動作確認しましょう。

```bash
python3 main.py sample_data/sample_invoice.json
```

以下のように表示されれば成功です。

```
生成中... (invoice)
[完了] PDFを生成しました: output/invoice_20260411_120000.pdf
```

`output/` フォルダの中にPDFファイルが生成されています。ダブルクリックして内容を確認してください。

---

## 5. 自分用のJSONを作る

`sample_data/sample_invoice.json` をコピーして、自分の情報に書き換えます。

### 書き換えが必要な主な項目

| フィールド | 説明 | 例 |
|---|---|---|
| `doc_number` | 請求書番号 | `"2026-001"` |
| `issue_date` | 発行日 | `"2026年4月11日"` |
| `due_date` | 支払期限（請求書のみ） | `"2026年4月30日"` |
| `client.company` | 請求先の会社名 | `"株式会社○○"` |
| `client.name` | 請求先の担当者名 | `"山田 太郎"` |
| `sender.business_name` | 自分の屋号または氏名 | `"フリーランス 鈴木一郎"` |
| `sender.address` | 自分の住所 | `"東京都新宿区..."` |
| `items` | 品目リスト（複数追加可） | 下記参照 |
| `bank_info` | 振込先口座情報 | `"○○銀行 ○○支店"` |

### 品目の追加方法

`items` の `[ ]` 内に以下の形式で追加します（カンマ区切り）。

```json
"items": [
  {
    "name": "Webデザイン制作",
    "quantity": 1,
    "unit": "式",
    "unit_price": 80000
  },
  {
    "name": "修正対応（1時間あたり）",
    "quantity": 3,
    "unit": "時間",
    "unit_price": 5000
  }
]
```

---

## 6. PDF生成

JSONファイルを用意したら、以下のコマンドで生成します。

### 請求書を生成する

```bash
python3 main.py 自分の請求書データ.json
```

### 見積書を生成する

```bash
python3 main.py 自分の見積書データ.json --type estimate
```

### ファイル名を指定して生成する

```bash
python3 main.py 自分の請求書データ.json --output output/株式会社〇〇_2026年4月請求書
```

---

## 7. Q&A

### Q. `pip install -r requirements.txt` でエラーが出る

**A（Mac）：** 以下を実行してからもう一度お試しください。

```bash
brew install pango
```

**A（Windows）：** GTK3が必要です。[GTK3公式ページ](https://github.com/tschoonj/GTK-for-Windows-Runtime-Environment-Installer/releases) から `gtk3-runtime-*.exe` をインストールしてください。

---

### Q. 日本語フォントが文字化けする / 表示されない

**A：** WeasyPrint がシステムのフォントを参照しています。お使いのOSに「Noto Sans JP」または「游ゴシック」「ヒラギノ角ゴ」などの日本語フォントがインストールされているか確認してください。

---

### Q. `python3: command not found` と表示される（Windows）

**A：** Windowsでは `python3` の代わりに `python` コマンドを使用してください。

```
python main.py sample_data/sample_invoice.json
```

---

### Q. 消費税率を8%にしたい（軽減税率対応）

**A：** JSONファイルの `tax_rate` を `0.08` に変更してください。

```json
"tax_rate": 0.08
```

---

### Q. PDFのデザインを変えたい

**A：** `templates/invoice.html` のCSSを編集することで、フォントや色などを自由にカスタマイズできます。HTML/CSSの基本知識が必要です。

---

### Q. 生成したPDFはどこに保存される？

**A：** デフォルトでは `output/` フォルダ内に保存されます。`--output` オプションでパスを指定することもできます。

---

サポートや質問は、購入ページのコメント欄またはメールにてお気軽にどうぞ。
