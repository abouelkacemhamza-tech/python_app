import os
import json
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

from app.core.config import settings

class GroqService:
    def __init__(self):
        api_key = settings.GROQ_API_KEY
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in .env file")
        
        self.client = Groq(api_key=api_key)
        
        # Using a powerful model well-suited for instruction following and JSON output.
        # See a full list of models here: https://console.groq.com/docs/models
        self.model = "llama-3.3-70b-versatile"

    def generate_timetable(self, data: dict) -> dict:
        # Your original prompt is excellent and works well with Groq's models.
        # I have kept it exactly as you had it.
        prompt = f"""
        Act as a university timetable scheduler.
        I will provide you with JSON data containing:
        - Professors (with their id, name, weekly hours check 'hours_for_week')
        - Courses (with their id, name, and type constraints if any)
        - Rooms (with their id, capacity, type)
        - Fields (study fields)
        - Types (course types like TP, TD, Cours)
        - Join Tables:
          - course_professors: [{{ "course_id": ..., "professor_id": ... }}, ...] linking courses to eligible professors.
          - course_fields: [{{ "course_id": ..., "field_id": ..., "semester": "S1" }}, ...] linking courses to fields AND semesters.
          - course_types: [{{ "course_id": ..., "type_id": ..., "nbr_hours": ... }}, ...] linking courses to types (TD, TP, Cours) with weekly hours.
        
        Here is the Data:
        {json.dumps(data)}

        YOUR TASK:
        Generate a set of "Seances" (Sessions) that satisfy these constraints:
        1. Professors cannot be in two places at once.
        2. Rooms cannot be used by two classes at once.
        3. MANDATORY WEEKLY LOAD: For each course in a given field and semester, you MUST generate exactly 6 hours of sessions per week, split strictly as:
           - 2 hours "Cours" (Lecture)
           - 2 hours "TD" (Tutorial)
           - 2 hours "TP" (Practical)
           You must identify the correct "type_id" for Cours, TD, and TP from the provided 'types' list.
        4. SATURDAY RULE: Saturday is OPTIONAL. Try to fit all sessions from Monday to Friday. Only use Saturday if it is impossible to fit the schedule otherwise.
        5. Output MUST be a strictly valid JSON object with a single key "seances".
        6. COVERAGE: Generate constraints for EVERY combination of (Field + Semester).
        7. GLOBAL CONFLICTS: No shared resource double-booking.
        8. DISTRIBUTION: Avoid scheduling all sessions of the same course on the same day if possible.
        
        DAY CONSTRAINTS:
        The value of "day" must be one of the following only:
        - Monday
        - Tuesday
        - Wednesday
        - Thursday
        - Friday
        - Saturday

        TIME SLOT CONSTRAINTS:
        The timetable must use ONLY these time slots:
        1) start_time: "08:30" — end_time: "10:15"
        2) start_time: "10:30" — end_time: "12:15"
        3) start_time: "14:30" — end_time: "16:15"
        4) start_time: "16:30" — end_time: "18:15"

        OUTPUT JSON FORMAT:
        {{
          "seances": [
            {{
              "field_id": <valid field_id>,
              "semester": "S1",  <-- MUST be one of S1, S2, S3, S4, S5
              "schedule": [
                {{
                  "day": "Monday",
                  "start_time": "08:30",
                  "end_time": "10:15",
                  "user_id": <the user_id associated with the data>,
                  "professor_id": <valid professor_id>,
                  "course_id": <valid course_id>,
                  "room_id": <valid room_id>,
                  "type_id": <valid type_id>
                }}
              ]
            }}
          ]
        }}
        
        IMPORTANT:
        - Group seances by field_id AND semester.
        - Use the IDs provided in the input data.
        - Ensure you assign a valid "type_id" (e.g. for TP, TD, Cours) based on the course_types association.
        - Ensure user_id matches the one found in the input data (all data belongs to one user_id, you can pick it from any entity).
        - Do not include any explanations, markdown formatting (like ```json), or extra text. JUST the JSON object.
        """

        try:
            # Use Groq's chat completions API
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful assistant that outputs only valid JSON."
                    },
                    {
                        "role": "user",
                        "content": prompt,
                    }
                ],
                model=self.model,
                # Groq supports JSON mode for guaranteed valid JSON output
                response_format={"type": "json_object"},
            )
            
            # The response content is already a JSON string
            content = chat_completion.choices[0].message.content
            
            # The cleaning logic is simpler now, as we enforce JSON mode
            return json.loads(content)
            
        except Exception as e:
            print(f"Error calling Groq API: {e}")
            # Return a default structure on failure
            return {"seances": []}

groq_service = GroqService()