"""
invoice-gen: 請求書・見積書 PDF自動生成ツール

使い方:
  python main.py sample_data/sample_invoice.json
  python main.py sample_data/sample_estimate.json --type estimate
  python main.py sample_data/sample_invoice.json --output output/請求書_202604
"""

import argparse
import json
import sys
import os
from invoice_generator import generate_pdf


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="請求書・見積書 PDF自動生成ツール",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
実行例:
  python main.py sample_data/sample_invoice.json
  python main.py sample_data/sample_estimate.json --type estimate --output output/見積書_001
        """,
    )
    parser.add_argument("input_json", help="入力JSONファイルのパス")
    parser.add_argument(
        "--type",
        "-t",
        choices=["invoice", "estimate"],
        default="invoice",
        help="書類タイプ: invoice=請求書（デフォルト）, estimate=見積書",
    )
    parser.add_argument(
        "--output",
        "-o",
        default=None,
        help="出力ファイルパス（.pdfなし）。省略時は output/invoice_YYYYMMDD_HHMMSS",
    )
    return parser.parse_args()


def load_json(path: str) -> dict:
    if not os.path.exists(path):
        print(f"[エラー] ファイルが見つかりません: {path}", file=sys.stderr)
        sys.exit(1)
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except json.JSONDecodeError as e:
        print(f"[エラー] JSONの形式が正しくありません: {e}", file=sys.stderr)
        sys.exit(1)


def build_output_path(args: argparse.Namespace) -> str:
    if args.output:
        base = args.output
    else:
        from datetime import datetime
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        prefix = "invoice" if args.type == "invoice" else "estimate"
        base = os.path.join("output", f"{prefix}_{timestamp}")

    if not base.endswith(".pdf"):
        base += ".pdf"
    return base


def main():
    args = parse_args()
    data = load_json(args.input_json)
    output_path = build_output_path(args)

    print(f"生成中... ({args.type})")
    try:
        result_path = generate_pdf(data, output_path, args.type)
        print(f"[完了] PDFを生成しました: {result_path}")
    except Exception as e:
        print(f"[エラー] PDF生成に失敗しました: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
