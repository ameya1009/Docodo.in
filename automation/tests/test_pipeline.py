from pathlib import Path
from openpyxl import load_workbook

from automation.scraper_pipeline import (
    build_wa_me_link,
    classify_lead_one_by_one,
    extract_contact_and_social_links,
    run_pipeline,
)
from automation.excel_exporter import export_leads_to_excel


def test_extract_contact_and_social_links():
    raw = (
        "Call us at +91 98220 11223 or email dr.patil@puneclinic.in. "
        "Follow https://instagram.com/puneclinic and https://linkedin.com/in/drpatil"
    )
    info = extract_contact_and_social_links(raw, website_url="https://puneclinic.in")
    assert info["phone"] == "+91 98220 11223"
    assert info["email"] == "dr.patil@puneclinic.in"
    assert info["website"] == "https://puneclinic.in"
    assert info["social_links"]["instagram"] == "https://instagram.com/puneclinic"
    assert info["social_links"]["linkedin"] == "https://linkedin.com/in/drpatil"


def test_classify_solvable_vs_out_of_scope():
    solvable_clinic = {
        "clinic_name": "Shivaji Nagar Dental",
        "doctor_name": "Dr. A. Kale",
        "phone": "9822011223",
        "email": "kale@dental.in",
        "city": "Pune",
        "website": "",
        "reviews_1_to_3_star": ["Nobody picks up the phone and 2 hour wait time."],
    }
    res_solvable = classify_lead_one_by_one(solvable_clinic, use_llm=False)
    assert res_solvable["is_docodo_solvable"] is True
    assert "24x7 AI WhatsApp Receptionist" in res_solvable["matched_docodo_features"]
    assert res_solvable["whatsapp_link"].startswith("https://wa.me/919822011223?text=")
    assert "Docodo.in" in res_solvable["personalized_email"]

    oos_clinic = {
        "clinic_name": "Mega Hospital IPD",
        "doctor_name": "Dr. B. Rao",
        "phone": "9822099887",
        "email": "admin@megahospital.org",
        "city": "Pune",
        "website": "https://megahospital.org",
        "reviews_1_to_3_star": ["Need full ICU bed management and pathology lab LIS EHR."],
    }
    res_oos = classify_lead_one_by_one(oos_clinic, use_llm=False)
    assert res_oos["is_docodo_solvable"] is False
    assert res_oos["out_of_scope_reason"] != ""


def test_build_wa_me_link_formats_10_digit_indian_number():
    link = build_wa_me_link("98220 11223", "Hello Doctor")
    assert link == "https://wa.me/919822011223?text=Hello%20Doctor"
    assert build_wa_me_link("", "Hello") == ""


def test_excel_exporter_creates_three_tabs(tmp_path: Path):
    out_file = tmp_path / "test_leads.xlsx"
    leads = [
        classify_lead_one_by_one(
            {
                "clinic_name": "Test Clinic",
                "doctor_name": "Dr. Test",
                "phone": "+91 98220 11223",
                "email": "test@clinic.in",
                "address": "FC Road, Pune",
                "city": "Pune",
                "website": "",
                "social_links": {"instagram": "https://instagram.com/testclinic"},
                "rating": 3.5,
                "reviews_1_to_3_star": ["Nobody picks up the phone"],
            },
            use_llm=False,
        ),
        classify_lead_one_by_one(
            {
                "clinic_name": "IPD Lab Center",
                "doctor_name": "Dr. Lab",
                "phone": "+91 98220 00000",
                "email": "lab@ipd.in",
                "address": "Camp, Pune",
                "city": "Pune",
                "website": "https://ipd.in",
                "social_links": {},
                "rating": 3.0,
                "reviews_1_to_3_star": ["Need pathology lab LIS and IPD bed management"],
            },
            use_llm=False,
        ),
    ]

    saved = export_leads_to_excel(leads, output_path=out_file)
    assert saved.exists()

    wb = load_workbook(saved)
    assert wb.sheetnames == ["Docodo_Solvable", "Out_Of_Scope", "Outreach_Queue"]
    assert wb["Docodo_Solvable"].max_row == 2
    assert wb["Out_Of_Scope"].max_row == 2
    assert wb["Outreach_Queue"].max_row == 2
    assert wb["Docodo_Solvable"].cell(row=2, column=1).value == "Test Clinic"
    assert wb["Out_Of_Scope"].cell(row=2, column=1).value == "IPD Lab Center"


def test_dry_run_pipeline_end_to_end(tmp_path: Path):
    out_file = tmp_path / "dry_run_leads.xlsx"
    summary = run_pipeline(city="Pune", specialty="clinics", limit=5, dry_run=True, output_path=out_file)

    assert summary["total_clinics"] == 5
    assert summary["docodo_solvable"] == 4
    assert summary["out_of_scope"] == 1
    assert summary["pain_points_mined"] >= 3
    assert Path(summary["excel_path"]).exists()
