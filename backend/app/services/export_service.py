import csv
import io
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from reportlab.lib.pagesizes import letter, landscape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from app.models import Timetable

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
SLOTS = [
    "P1 (08:45-09:40)",
    "P2 (09:40-10:35)",
    "P3 (10:35-11:30)",
    "P4 (11:30-12:25)",
    "LUNCH (12:25-13:20)",
    "P6 (13:20-14:15)",
    "P7 (14:15-15:10)",
    "P8 (15:10-16:05)",
    "P9 (16:05-17:00)"
]

def _get_gname(slot) -> str:
    if hasattr(slot, "student_group_name") and slot.student_group_name:
        return slot.student_group_name
    if hasattr(slot, "student_group") and slot.student_group:
        return slot.student_group.name
    return "Unassigned"

def _get_ccode(slot) -> str:
    if hasattr(slot, "course_code") and slot.course_code:
        return slot.course_code
    if hasattr(slot, "course") and slot.course:
        return slot.course.code
    return ""

def _get_cname(slot) -> str:
    if hasattr(slot, "course_name") and slot.course_name:
        return slot.course_name
    if hasattr(slot, "course") and slot.course:
        return slot.course.name
    return ""

def _get_fname(slot) -> str:
    if hasattr(slot, "faculty_name") and slot.faculty_name:
        return slot.faculty_name
    if hasattr(slot, "faculty") and slot.faculty:
        return slot.faculty.name
    return ""

def _get_rname(slot) -> str:
    if hasattr(slot, "room_name") and slot.room_name:
        return slot.room_name
    if hasattr(slot, "room") and slot.room:
        return slot.room.name
    return ""

def export_timetable_csv(timetable: Timetable) -> str:
    """Generates CSV string of the timetable slots."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Timetable Name", "Day", "Time Slot", "Course Code", "Course Name", "Faculty", "Room", "Student Group"])

    for slot in sorted(timetable.slots, key=lambda s: (s.day_of_week, s.slot_index)):
        day_str = DAYS[slot.day_of_week] if slot.day_of_week < len(DAYS) else f"Day {slot.day_of_week+1}"
        slot_str = SLOTS[slot.slot_index] if slot.slot_index < len(SLOTS) else f"Slot {slot.slot_index+1}"
        
        writer.writerow([
            timetable.name,
            day_str,
            slot_str,
            _get_ccode(slot) or "N/A",
            _get_cname(slot) or "N/A",
            _get_fname(slot) or "N/A",
            _get_rname(slot) or "N/A",
            _get_gname(slot) or "N/A"
        ])
    return output.getvalue()

def export_timetable_excel(timetable: Timetable) -> bytes:
    """Generates styled multi-tab Excel workbook of section weekly timetables."""
    wb = openpyxl.Workbook()
    wb.remove(wb.active)

    thin_border = Border(
        left=Side(style="thin", color="CBD5E1"),
        right=Side(style="thin", color="CBD5E1"),
        top=Side(style="thin", color="CBD5E1"),
        bottom=Side(style="thin", color="CBD5E1")
    )
    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    lunch_fill = PatternFill(start_color="FEF2F2", end_color="FEF2F2", fill_type="solid")
    lunch_font = Font(name="Calibri", size=10, bold=True, color="DC2626")

    # Group slots by Student Group
    slots_by_group = {}
    for slot in timetable.slots:
        g_name = _get_gname(slot)
        main_g = g_name.replace(" (G1)", "").replace(" (G2)", "").strip()
        if main_g not in slots_by_group:
            slots_by_group[main_g] = []
        slots_by_group[main_g].append(slot)

    sorted_groups = sorted(slots_by_group.keys())

    for grp_name in sorted_groups:
        sheet_title = grp_name.replace(":", "-").replace("/", "-")[:30]
        ws = wb.create_sheet(title=sheet_title)

        ws.merge_cells("A1:F1")
        title_cell = ws["A1"]
        title_cell.value = f"SHARDA UNIVERSITY — SECTION TIMETABLE: {grp_name.upper()}"
        title_cell.font = Font(name="Calibri", size=14, bold=True, color="1E3A8A")
        title_cell.alignment = Alignment(horizontal="center", vertical="center")

        ws.append([])
        headers = ["Time Slot"] + DAYS
        ws.append(headers)

        for col_idx in range(1, 7):
            cell = ws.cell(row=3, column=col_idx)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center")

        grid = {}
        for slot in slots_by_group[grp_name]:
            key = (slot.day_of_week, slot.slot_index)
            if key not in grid:
                grid[key] = []
            c_code = _get_ccode(slot)
            f_name = _get_fname(slot)
            r_name = _get_rname(slot)
            g_name = _get_gname(slot)
            sub_tag = ""
            if "(G1)" in g_name:
                sub_tag = " [G1]"
            elif "(G2)" in g_name:
                sub_tag = " [G2]"
            grid[key].append(f"{c_code}{sub_tag}\n{f_name}\n({r_name})")

        for s_idx, s_name in enumerate(SLOTS):
            row_data = [s_name]
            is_lunch = (s_idx == 4)
            for day_idx in range(5):
                if is_lunch:
                    row_data.append("LUNCH BREAK")
                else:
                    items = grid.get((day_idx, s_idx), [])
                    row_data.append("\n---\n".join(items) if items else "-")

            ws.append(row_data)
            current_row = 4 + s_idx
            ws.row_dimensions[current_row].height = 24 if is_lunch else 42

            for col_idx in range(1, 7):
                cell = ws.cell(row=current_row, column=col_idx)
                cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
                cell.border = thin_border
                if is_lunch:
                    cell.fill = lunch_fill
                    cell.font = lunch_font
                elif col_idx == 1:
                    cell.font = Font(bold=True)

        ws.column_dimensions['A'].width = 20
        for col_letter in ['B', 'C', 'D', 'E', 'F']:
            ws.column_dimensions[col_letter].width = 25

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()

def export_timetable_pdf(timetable: Timetable) -> bytes:
    """Generates printable section-wise PDF of the timetable."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(letter), rightMargin=20, leftMargin=20, topMargin=20, bottomMargin=20)
    story = []

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle('DocTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=14, leading=16, textColor=colors.HexColor('#1E3A8A'), alignment=1)
    subtitle_style = ParagraphStyle('SubTitle', parent=styles['Normal'], fontName='Helvetica', fontSize=9, leading=11, textColor=colors.HexColor('#4B5563'), alignment=1)
    cell_style = ParagraphStyle('Cell', parent=styles['Normal'], fontSize=7, leading=8.5, alignment=1)
    header_style = ParagraphStyle('Header', parent=styles['Normal'], fontSize=8, leading=10, fontName='Helvetica-Bold', textColor=colors.white, alignment=1)

    slots_by_group = {}
    for slot in timetable.slots:
        g_name = _get_gname(slot)
        main_g = g_name.replace(" (G1)", "").replace(" (G2)", "").strip()
        if main_g not in slots_by_group:
            slots_by_group[main_g] = []
        slots_by_group[main_g].append(slot)

    sorted_groups = sorted(slots_by_group.keys())
    score_pct = getattr(timetable, "constraint_satisfaction_pct", 100.0)

    for idx, grp_name in enumerate(sorted_groups):
        if idx > 0:
            story.append(PageBreak())

        story.append(Paragraph("<b>SHARDA UNIVERSITY — SCHOOL OF COMPUTING SCIENCE & ENGINEERING</b>", title_style))
        story.append(Spacer(1, 2))
        story.append(Paragraph(f"Official Schedule: <b>{timetable.name}</b> | Section: <b>{grp_name}</b> | Score: <b>{score_pct}%</b>", subtitle_style))
        story.append(Spacer(1, 8))

        grid = {}
        for slot in slots_by_group[grp_name]:
            key = (slot.day_of_week, slot.slot_index)
            if key not in grid:
                grid[key] = []
            c_code = _get_ccode(slot)
            f_name = _get_fname(slot)
            r_name = _get_rname(slot)
            g_name = _get_gname(slot)
            sub_tag = ""
            if "(G1)" in g_name:
                sub_tag = " [G1]"
            elif "(G2)" in g_name:
                sub_tag = " [G2]"

            grid[key].append(f"<b>{c_code}{sub_tag}</b><br/>{f_name}<br/><font color='#4B5563'>{r_name}</font>")

        table_data = [[Paragraph(h, header_style) for h in ["Time Slot"] + DAYS]]

        for s_idx, s_name in enumerate(SLOTS):
            row = [Paragraph(f"<b>{s_name}</b>", cell_style)]
            if s_idx == 4:
                for day_idx in range(5):
                    row.append(Paragraph("<font color='#DC2626'><b>LUNCH BREAK</b></font>", cell_style))
            else:
                for day_idx in range(5):
                    items = grid.get((day_idx, s_idx), [])
                    cell_text = "<br/>---\n<br/>".join(items) if items else "-"
                    row.append(Paragraph(cell_text, cell_style))
            table_data.append(row)

        col_widths = [95, 125, 125, 125, 125, 125]
        t = Table(table_data, colWidths=col_widths, repeatRows=1)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ('BACKGROUND', (1, 5), (5, 5), colors.HexColor("#FEF2F2")),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
        ]))

        story.append(t)

    doc.build(story)
    return buffer.getvalue()
