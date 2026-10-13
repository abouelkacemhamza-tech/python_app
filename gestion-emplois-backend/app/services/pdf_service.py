from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import os
from datetime import datetime

class PDFService:
    def generate_timetable_pdf(self, field_name: str, semester: str, schedule_data: list, base_path: str) -> str:
        """
        Generates a PDF for the given schedule and returns the relative URL/path.
        """
        
        # Ensure directory exists
        output_dir = os.path.join(base_path, "timetables")
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
            
        filename = f"timetable_{field_name.replace(' ', '_')}_{semester}_{datetime.now().strftime('%Y%m%d%H%M%S')}.pdf"
        filepath = os.path.join(output_dir, filename)
        
        doc = SimpleDocTemplate(filepath, pagesize=landscape(letter))
        elements = []
        styles = getSampleStyleSheet()
            
        # School Name and Logo Placeholder (Text for now)
        # Using a style for the school name
        school_style = ParagraphStyle(
            'SchoolName',
            parent=styles['Heading2'],
            alignment=1, # Center
            fontSize=12,
            spaceAfter=6,
            textColor=colors.HexColor("#2c3e50")
        )
        
        elements.append(Paragraph("École Nationale Supérieure de l'Intelligence Artificielle<br/>et Sciences des Données - Taroudant", school_style))
        elements.append(Spacer(1, 12))
        
        # Calculate Academic Year and Session
        now = datetime.now()
        current_month = now.month
        current_year = now.year
        
        # Academic Year Logic
        if current_month >= 9:
            acad_start = current_year
            acad_end = current_year + 1
        else:
            acad_start = current_year - 1
            acad_end = current_year
            
        academic_year = f"{acad_start}-{acad_end}"
        
        # Session Logic (Automne: S1, S3, S5... usually Sept-Feb)
        # Assuming semester is passed as "S1", "1", etc.
        # If strict month needed: Sept-Jan = Automne, Feb-July = Printemps
        # Let's rely on semester number if possible, or default to Automne for odd, Printemps for even?
        # User request screenshot shows "Semestre 1 - Session d'Automne".
        # Let's try to parse semester number.
        sem_num = 1
        str_sem = str(semester).upper()
        if str_sem.startswith("S"):
            try:
                 sem_num = int(str_sem.replace("S", ""))
            except:
                pass
        else:
             # Try parsing directly if it's just "1"
             try:
                 sem_num = int(str_sem)
             except:
                 pass
            
        session = "Automne" if sem_num % 2 != 0 else "Printemps"
        
        # Title
        title_style = ParagraphStyle(
            'TitleClone',
            parent=styles['Heading1'],
            alignment=1,
            fontSize=16,
            spaceAfter=6
        )
        
        elements.append(Paragraph(f"{field_name}", title_style))
        
        sub_title_style = ParagraphStyle(
            'SubTitle',
            parent=styles['Heading2'],
            alignment=1,
            fontSize=14,
            spaceAfter=4,
            textColor=colors.black
        )
        elements.append(Paragraph(f"Emploi du temps du Semestre {sem_num} - Session d'{session}", sub_title_style))
        
        year_style = ParagraphStyle(
            'Year',
            parent=styles['Normal'],
            alignment=1,
            fontSize=12,
            textColor=colors.black
        )
        elements.append(Paragraph(f"Année Universitaire {academic_year}", year_style))
        elements.append(Spacer(1, 20))
        
        # Prepare Data for Table
        # Rows: Time Slots
        # Cols: Days
        # Internal keys (Standard English)
        days_keys = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        # Display headers (French)
        days_display = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM"] # Shortened to match screenshot if needed, or keeping full LUNDI
        
        # Screenshot has vertical text for LUN, MAR etc. 
        # ReportLab doesn't easily support vertical text in cells without custom Flowables.
        # For now, let's stick to horizontal text in the header to ensure readability, 
        # or we update `days_display` to match screenshot specifically? 
        # Screenshot shows: "LUN", "MAR" in a narrow column? No, actually screenshot has "8H30 - 10H15" as COLUMNS and Days as ROWS?
        # WAIT. Let me re-examine the screenshot.
        # Screenshot: Columns = Time Slots (8h30 - 10h15, etc.)
        # Rows = Days (LUN, MAR...)
        # MY PREVIOUS IMPLEMENTATION WAS: Rows = Time, Cols = Days.
        # The USER MIGHT WANT THE FORMAT IN THE SCREENSHOT.
        # The screenshot shows:
        # Header Row: Empty, 8H30-10H15, 10H30-12H15, ...
        # Row 1: LUN, [Cour], [Cour], [Cour]...
        # THIS IS TRANSPOSED COMPARED TO MY CODE.
        # I MUST TRANSPOSE THE PDF GENERATION TO MATCH THE SCREENSHOT.
        
        # Transposed Structure:
        # Columns: DayName (Narrow), Slot1, Slot2, Slot3, Slot4
        
        time_slots_display = ["8H30 - 10H15", "10H30 - 12H15", "14H30 - 16H15", "16H30 - 18H15"]
        time_slots_keys = ["08:30 - 10:15", "10:30 - 12:15", "14:30 - 16:15", "16:30 - 18:15"]
        
        # Data Matrix
        # Header Row
        header_row = [''] + time_slots_display
        data = [header_row]
        
        # Normalization Helpers (Same as before)
        def normalize_day(d: str) -> str:
            d_lower = d.lower().strip()
            mapping = {
                "lundi": "Monday", "mon": "Monday", "monday": "Monday",
                "mardi": "Tuesday", "tue": "Tuesday", "tuesday": "Tuesday",
                "mercredi": "Wednesday", "wed": "Wednesday", "wednesday": "Wednesday",
                "jeudi": "Thursday", "thu": "Thursday", "thursday": "Thursday",
                "vendredi": "Friday", "fri": "Friday", "friday": "Friday",
                "samedi": "Saturday", "sat": "Saturday", "saturday": "Saturday",
                "dimanche": "Sunday", "sun": "Sunday", "sunday": "Sunday"
            }
            return mapping.get(d_lower, d)

        def normalize_time(t: str) -> str:
            t = t.strip()
            if len(t) == 4 and t[1] == ':': t = "0" + t
            slot_map = {
                "08:30": "08:30 - 10:15",
                "10:30": "10:30 - 12:15",
                "14:30": "14:30 - 16:15",
                "16:30": "16:30 - 18:15"
            }
            return slot_map.get(t, t)

        # Map Data
        schedule_map = {} 
        for item in schedule_data:
            key = (normalize_day(item.get('day', '')), normalize_time(item.get('start_time', '')))
            content = f"{item['course']}\n{item['professor']}\n{item['room']} ({item.get('type', '')})"
            if key in schedule_map:
                schedule_map[key] += f"\n\n{content}"
            else:
                schedule_map[key] = content
            
        # Build Rows (Days)
        for idx, day_key in enumerate(days_keys):
            row = [days_display[idx]] # Day Name (LUN, MAR...)
            for slot_key in time_slots_keys:
                cell = schedule_map.get((day_key, slot_key), "")
                row.append(cell)
            data.append(row)

        # Style matches screenshot
        # Blue Header (#0070c0)
        # White Text in Header
        # Days Column: Vertical text (Simulated or just short text?) 
        # Screenshot has 'LUN' rotated 90 degrees.
        # ReportLab Table doesn't do rotation easily.
        # We will just put "LUN" horizontally for now to ensure we ship. 
        # Or we can maintain standard orientation but matched colors.
        
        t = Table(data, colWidths=[30] + [160] * 4) # Adjust widths for landscape
        
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0070c0")), # Blue Header
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
            ('TOPPADDING', (0, 0), (-1, 0), 10),
            
            # Day Column (First Col)
            ('BACKGROUND', (0, 1), (0, -1), colors.white), # Or light blue? Screenshot shows white with borders
            ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
            
            # Grid
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            
            # Content Cells
            ('FONTSIZE', (1, 1), (-1, -1), 9),
            ('LEFTPADDING', (0, 0), (-1, -1), 6),
            ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ]))
        
        elements.append(t)
        doc.build(elements)
        
        # Return relative path for URL
        return f"/static/timetables/{filename}"

pdf_service = PDFService()
