import sys
import os

# Add app to path
sys.path.append(os.getcwd())

from app.services.pdf_service import pdf_service
from reportlab.lib import colors

# Mock Data
schedule_data = [
    {
        "day": "Monday",
        "start_time": "08:30",
        "course": "Math",
        "professor": "Dr. X",
        "room": "Room 1",
        "type": "Cours"
    },
    {
        "day": "MARDI", 
        "start_time": "10:30",
        "course": "Physics",
        "professor": "Dr. Y",
        "room": "Room 2",
        "type": "TP"
    }
]

print("Starting PDF Generation Test...")
try:
    # Ensure static/timetables exists for test
    if not os.path.exists("static/timetables"):
        os.makedirs("static/timetables")
        
    url = pdf_service.generate_timetable_pdf(
        field_name="Genie Logiciel",
        semester="S1",
        schedule_data=schedule_data,
        base_path=os.path.join(os.getcwd(), "app", "static") # Mocking base path structure to some extent
    )
    print(f"Success! URL: {url}")
except Exception as e:
    import traceback
    traceback.print_exc()
    print(f"Failed: {e}")
