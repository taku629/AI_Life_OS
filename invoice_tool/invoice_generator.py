"""
請求書・見積書のPDF生成ロジック
Jinja2でHTMLをレンダリングし、WeasyPrintでPDFに変換する
"""

import os
from datetime import datetime
from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML


TEMPLATE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "templates")


def calculate_totals(items: list, default_tax_rate: float) -> tuple:
    """
    品目リストから小計・税額・合計・税率別内訳を計算して返す。
    品目ごとに tax_rate が指定されていればそれを使い、なければ default_tax_rate を使う。

    Returns:
        (subtotal, total_tax, total, tax_breakdown, is_mixed_tax)
        tax_breakdown: [{"rate_pct": 10, "base": 230000, "tax": 23000}, ...]
        is_mixed_tax: True if more than one tax rate exists
    """
    tax_groups: dict[float, int] = {}

    for item in items:
        rate = float(item.get("tax_rate", default_tax_rate))
        item["tax_rate"] = rate
        item["tax_rate_pct"] = int(rate * 100)
        qty = item.get("quantity", 0)
        price = item.get("unit_price", 0)
        item["subtotal"] = qty * price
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


def build_context(data: dict, doc_type: str) -> dict:
    """テンプレートに渡すコンテキスト辞書を組み立てる"""
    items = data.get("items", [])
    default_tax_rate = data.get("tax_rate", 0.10)
    subtotal, tax_amount, total, tax_breakdown, is_mixed_tax = calculate_totals(items, default_tax_rate)

    is_invoice = doc_type == "invoice"

    return {
        "doc_type_label": "請　求　書" if is_invoice else "見　積　書",
        "doc_number": data.get("doc_number", datetime.now().strftime("%Y%m%d-001")),
        "issue_date": data.get("issue_date", datetime.now().strftime("%Y年%m月%d日")),
        "due_date": data.get("due_date", "") if is_invoice else "",
        "valid_until": data.get("valid_until", "") if not is_invoice else "",
        "invoice_registration_number": data.get("invoice_registration_number", ""),
        "client": data.get("client", {}),
        "sender": data.get("sender", {}),
        "items": items,
        "subtotal": subtotal,
        "tax_breakdown": tax_breakdown,
        "is_mixed_tax": is_mixed_tax,
        "tax_amount": tax_amount,
        "total": total,
        "notes": data.get("notes", ""),
        "bank_info": data.get("bank_info", {}),
        "is_invoice": is_invoice,
        "logo_data_url": data.get("logo_data_url", ""),
    }


def render_html(context: dict) -> str:
    """Jinja2テンプレートをレンダリングしてHTML文字列を返す"""
    env = Environment(loader=FileSystemLoader(TEMPLATE_DIR))
    env.filters["number_format"] = lambda v: f"{int(v):,}"
    template = env.get_template("invoice.html")
    return template.render(**context)


def generate_pdf(data: dict, output_path: str, doc_type: str = "invoice") -> str:
    """
    メイン生成関数。dataからPDFを生成してoutput_pathに保存する。

    Args:
        data: JSONファイルから読み込んだ辞書
        output_path: 出力ファイルパス（.pdf拡張子付き）
        doc_type: "invoice"（請求書）または "estimate"（見積書）

    Returns:
        生成したPDFのファイルパス
    """
    if doc_type not in ("invoice", "estimate"):
        raise ValueError(f"doc_type は 'invoice' または 'estimate' を指定してください。received: {doc_type}")

    context = build_context(data, doc_type)
    html_content = render_html(context)

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    HTML(string=html_content).write_pdf(output_path)
    return output_path
