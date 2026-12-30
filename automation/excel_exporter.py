"""
Multi-tab Excel (.xlsx) Exporter & Docodo Founder API Sync for Doctor Leads.

Generates a formatted workbook at `automation/output/docodo_doctor_leads.xlsx` with 3 tabs:
  1. Docodo_Solvable  - Clinics & doctors whose problems Docodo.in directly solves
  2. Out_Of_Scope     - Clinics/problems outside Docodo's scope (e.g., clinical EHR, IPD, lab inventory)
  3. Outreach_Queue   - Pre-written Email, WhatsApp wa.me 1-click link, and IG/LinkedIn DM drafts
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


SOLVABLE_HEADERS = [
    "Clinic Name",
    "Doctor Name",
    "Phone",
    "Email",
    "Address",
    "City",
    "Website",
    "Social Links",
    "Rating",
    "Review Evidence (1-3★)",
    "Detected Problem",
    "Matched Docodo Features",
    "Recommended Plan",
    "Source",
    "Status",
]

OUT_OF_SCOPE_HEADERS = [
    "Clinic Name",
    "Doctor Name",
    "Phone",
    "Email",
    "Address",
    "City",
    "Rating",
    "Detected Problem",
    "Out-Of-Scope Reason",
    "Source",
    "Status",
]

OUTREACH_HEADERS = [
    "Clinic Name",
    "Doctor Name",
    "Phone",
    "Email",
    "Social Links",
    "Recommended Plan",
    "Email Subject",
    "Personalized Email",
    "WhatsApp 1-Click Link",
    "WhatsApp Draft",
    "Instagram / LinkedIn DM Draft",
    "Status",
]


def _style_header_row(ws, headers: List[str], fill_hex: str) -> None:
    ws.append(headers)
    header_fill = PatternFill(start_color=fill_hex, end_color=fill_hex, fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    ws.freeze_panes = "A2"


def _auto_fit_columns(ws, max_width: int = 50) -> None:
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        longest = 12
        for cell in col:
            val = str(cell.value or "")
            longest = max(longest, min(len(val) + 3, max_width))
            if cell.row > 1:
                cell.alignment = Alignment(vertical="top", wrap_text=True)
        ws.column_dimensions[col_letter].width = longest


def _format_social_links(social_links: Any) -> str:
    if isinstance(social_links, dict):
        parts = [f"{k}: {v}" for k, v in social_links.items() if v]
        return " | ".join(parts)
    if isinstance(social_links, list):
        return " | ".join(str(x) for x in social_links if x)
    return str(social_links or "")


def export_leads_to_excel(
    classified_leads: List[Dict[str, Any]],
    output_path: str | Path = "automation/output/docodo_doctor_leads.xlsx",
) -> Path:
    """
    Exports classified doctor/clinic leads into a 3-tab formatted .xlsx workbook.
    Returns the Path to the saved workbook.
    """
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    wb = Workbook()

    # Tab 1: Docodo_Solvable
    ws_solvable = wb.active
    ws_solvable.title = "Docodo_Solvable"
    _style_header_row(ws_solvable, SOLVABLE_HEADERS, "0F766E")

    # Tab 2: Out_Of_Scope
    ws_oos = wb.create_sheet(title="Out_Of_Scope")
    _style_header_row(ws_oos, OUT_OF_SCOPE_HEADERS, "991B1B")

    # Tab 3: Outreach_Queue
    ws_outreach = wb.create_sheet(title="Outreach_Queue")
    _style_header_row(ws_outreach, OUTREACH_HEADERS, "1E3A8A")

    for item in classified_leads:
        is_solvable = bool(item.get("is_docodo_solvable", False))
        social_str = _format_social_links(item.get("social_links"))
        features = item.get("matched_docodo_features") or []
        features_str = ", ".join(features) if isinstance(features, list) else str(features)

        if is_solvable:
            ws_solvable.append([
                item.get("clinic_name", ""),
                item.get("doctor_name", ""),
                item.get("phone", ""),
                item.get("email", ""),
                item.get("address", ""),
                item.get("city", ""),
                item.get("website", ""),
                social_str,
                item.get("rating", ""),
                item.get("review_evidence", ""),
                item.get("detected_problem", ""),
                features_str,
                item.get("recommended_plan", "Starter ₹1,499/mo"),
                item.get("source", "google_maps"),
                item.get("status", "QUALIFIED"),
            ])

            ws_outreach.append([
                item.get("clinic_name", ""),
                item.get("doctor_name", ""),
                item.get("phone", ""),
                item.get("email", ""),
                social_str,
                item.get("recommended_plan", "Starter ₹1,499/mo"),
                item.get("email_subject", ""),
                item.get("personalized_email", ""),
                item.get("whatsapp_link", ""),
                item.get("personalized_whatsapp_draft", ""),
                item.get("personalized_social_draft", ""),
                "READY_FOR_OUTREACH",
            ])
        else:
            ws_oos.append([
                item.get("clinic_name", ""),
                item.get("doctor_name", ""),
                item.get("phone", ""),
                item.get("email", ""),
                item.get("address", ""),
                item.get("city", ""),
                item.get("rating", ""),
                item.get("detected_problem", ""),
                item.get("out_of_scope_reason", "Requires clinical EHR / IPD / lab inventory outside Docodo scope"),
                item.get("source", "google_maps"),
                "OUT_OF_SCOPE",
            ])

    _auto_fit_columns(ws_solvable)
    _auto_fit_columns(ws_oos)
    _auto_fit_columns(ws_outreach)

    wb.save(out_file)
    return out_file


def sync_leads_to_docodo_api(
    classified_leads: List[Dict[str, Any]],
    api_url: str = "http://localhost:3000/api/founder/leads/import",
    founder_token: Optional[str] = None,
) -> Dict[str, Any]:
    """
    POSTs Docodo_Solvable leads to Docodo's Founder Import API (`POST /api/founder/leads/import`).
    """
    solvable = [lead for lead in classified_leads if lead.get("is_docodo_solvable")]
    if not solvable:
        return {"success": True, "imported": 0, "skipped": len(classified_leads)}

    payload = json.dumps({"leads": solvable}).encode("utf-8")
    headers = {
        "Content-Type": "application/json",
    }
    token = founder_token or os.environ.get("DOCODO_FOUNDER_TOKEN")
    if token:
        headers["Cookie"] = f"docodo_founder_session={token}"
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(api_url, data=payload, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = resp.read().decode("utf-8")
            return json.loads(body)
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        return {"success": False, "status": exc.code, "error": err_body}
    except Exception as exc:
        return {"success": False, "error": str(exc)}
