"""PDF export of a generated timetable (one PDF per cohort).

Grid matches the timetablegen week: Monday-Friday rows, four 2h slot columns
(S1 08:00-10:00, S2 10:00-12:00, S3 14:00-16:00, S4 16:00-18:00). A 4h block
spans two consecutive columns; parallel TP groups share a cell.
"""
import os
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

DAYS = [("MON", "LUN"), ("TUE", "MAR"), ("WED", "MER"), ("THU", "JEU"), ("FRI", "VEN")]
SLOTS = [("S1", "08:00 - 10:00"), ("S2", "10:00 - 12:00"),
         ("S3", "14:00 - 16:00"), ("S4", "16:00 - 18:00")]
TYPE_LABELS = {"COURSE": "Cours", "TD": "TD", "TP": "TP", "COURSE_TD": "Cours+TD"}


class PDFService:
    def generate_cohort_pdf(self, cohort_label: str, run_meta: dict,
                            placements: list, base_path: str) -> str:
        """Build the PDF for one cohort; returns the file name (served by the API)."""
        output_dir = os.path.join(base_path, "timetables")
        os.makedirs(output_dir, exist_ok=True)

        run_id = run_meta.get("run_id")
        cohort_id = run_meta.get("cohort_id", "cohort")
        filename = (f"timetable_run{run_id}_{cohort_id}_"
                    f"{datetime.now().strftime('%Y%m%d%H%M%S')}.pdf")
        filepath = os.path.join(output_dir, filename)

        doc = SimpleDocTemplate(filepath, pagesize=landscape(A4),
                                leftMargin=24, rightMargin=24, topMargin=24, bottomMargin=24)
        styles = getSampleStyleSheet()
        elements = []

        school_style = ParagraphStyle("SchoolName", parent=styles["Heading2"], alignment=1,
                                      fontSize=12, spaceAfter=6,
                                      textColor=colors.HexColor("#2c3e50"))
        elements.append(Paragraph(
            "École Nationale Supérieure de l'Intelligence Artificielle<br/>"
            "et Sciences des Données - Taroudant", school_style))
        elements.append(Spacer(1, 10))

        title_style = ParagraphStyle("TTTitle", parent=styles["Heading1"], alignment=1,
                                     fontSize=16, spaceAfter=4)
        elements.append(Paragraph(cohort_label, title_style))

        now = datetime.now()
        acad_start = now.year if now.month >= 9 else now.year - 1
        sub_style = ParagraphStyle("TTSub", parent=styles["Normal"], alignment=1,
                                   fontSize=11, textColor=colors.HexColor("#444444"))
        method = run_meta.get("method", "")
        score = run_meta.get("soft_score")
        n_sessions = run_meta.get("n_sessions")
        parts = [f"Année Universitaire {acad_start}-{acad_start + 1}", f"run #{run_id}", method]
        if isinstance(n_sessions, int):
            parts.append(f"{n_sessions} sessions")
        if isinstance(score, (int, float)):
            parts.append(f"quality {score:.2f}")
        elements.append(Paragraph("  ·  ".join(parts), sub_style))
        elements.append(Spacer(1, 14))

        # cell lookup: (day, start_slot) -> list of session descriptions
        cells: dict[tuple[str, str], list[str]] = {}
        spans: list[tuple[int, int]] = []  # (col, row) of 4h block starts
        for p in placements:
            key = (p["day"], p["start_slot"])
            label = TYPE_LABELS.get(p["activity_type"], p["activity_type"])
            if p.get("group_id"):
                label += f" {p['group_id'].rsplit('_', 1)[-1]}"
            content = (f"<b>{p['module_name']}</b> ({label})<br/>"
                       f"{p['teacher_name']}<br/>{p['room_name']}")
            cells.setdefault(key, []).append(content)
            if p["duration_hours"] == 4:
                col = 1 + [s for s, _ in SLOTS].index(p["start_slot"])
                row = 1 + [d for d, _ in DAYS].index(p["day"])
                spans.append((col, row))

        cell_style = ParagraphStyle("TTCell", parent=styles["Normal"], fontSize=8,
                                    leading=10, alignment=1)
        header = [""] + [label for _, label in SLOTS]
        data = [header]
        for day_code, day_label in DAYS:
            row = [day_label]
            covered = False
            for slot_code, _ in SLOTS:
                if covered:
                    row.append("")
                    covered = False
                    continue
                items = cells.get((day_code, slot_code), [])
                row.append(Paragraph("<br/><br/>".join(items), cell_style) if items else "")
                if any(p["day"] == day_code and p["start_slot"] == slot_code
                       and p["duration_hours"] == 4 for p in placements):
                    covered = True
            data.append(row)

        table = Table(data, colWidths=[34] + [185] * 4, repeatRows=1)
        style = [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0070c0")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BACKGROUND", (0, 1), (0, -1), colors.HexColor("#e8f0f8")),
            ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("GRID", (0, 0), (-1, -1), 1, colors.black),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]
        for col, row in spans:
            style.append(("SPAN", (col, row), (col + 1, row)))
        table.setStyle(TableStyle(style))
        elements.append(table)
        doc.build(elements)
        return filename


pdf_service = PDFService()