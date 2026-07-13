import os
import math
from datetime import date, datetime, timedelta
from database import engine, SessionLocal, Base
import models
import auth

def seed_database():
    # Delete database if exists to ensure clean start
    if os.path.exists("./attendance.db"):
        try:
            os.remove("./attendance.db")
            print("Wiped existing database.")
        except PermissionError:
            print("Database file locked. Cannot overwrite.")
            return
            
    # Re-create tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # 1. Create User with your real credentials
        hashed_password = auth.get_password_hash("demopassword123")
        user = models.User(
            email="demo.student@attendai.edu",
            hashed_password=hashed_password,
            full_name="Sandeep Kumar Bihari",
            department="Computer Science & Engineering",
            semester="V Semester",
            roll_number="24CSE214",
            section="Section-B",
            college="GIET University",
            target_attendance=75.0,
            accent_color="indigo",
            dark_mode=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"Created user profile: {user.full_name} ({user.roll_number})")

        # 2. Create Subjects matching ERP columns
        subjects_data = [
            {"name": "Data Mining and Data Warehousing", "code": "DMDW", "credit_hours": 3, "is_lab": False},
            {"name": "Data Communications and Computer Networks", "code": "DCCN", "credit_hours": 3, "is_lab": False},
            {"name": "Theory of Computation", "code": "TC", "credit_hours": 3, "is_lab": False},
            {"name": "Cloud Computing", "code": "CC", "credit_hours": 3, "is_lab": False},
            {"name": "Engineering Economics and Costing", "code": "EEC", "credit_hours": 3, "is_lab": False},
            {"name": "Data Mining and Data Warehousing Laboratory", "code": "DMDW LAB", "credit_hours": 1, "is_lab": True},
            {"name": "Data Communications and Computer Networks Laboratory", "code": "DCCN[L]", "credit_hours": 1, "is_lab": True},
            {"name": "Extra Class", "code": "EXTRA CLASS", "credit_hours": 1, "is_lab": False}
        ]
        
        subjects = []
        for s in subjects_data:
            subj = models.Subject(**s, user_id=user.id)
            db.add(subj)
            db.commit()
            db.refresh(subj)
            subjects.append(subj)
            print(f"Created subject: {subj.name} ({subj.code})")

        # Map acronyms for easy timetable lookups
        sub_map = {s.code: s.id for s in subjects}

        # 3. Create Timetable Slots (0: Mon, 5: Sat)
        timetable_slots = [
            # Monday
            {"subject_id": sub_map["CC"], "day_of_week": 0, "period_number": 1, "start_time": "13:30", "end_time": "14:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["DMDW"], "day_of_week": 0, "period_number": 2, "start_time": "14:30", "end_time": "15:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["TC"], "day_of_week": 0, "period_number": 3, "start_time": "15:40", "end_time": "16:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["EEC"], "day_of_week": 0, "period_number": 4, "start_time": "16:40", "end_time": "17:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["DCCN"], "day_of_week": 0, "period_number": 5, "start_time": "17:40", "end_time": "18:40", "room_number": "CSB-02"},
            
            # Tuesday
            {"subject_id": sub_map["DCCN"], "day_of_week": 1, "period_number": 1, "start_time": "13:30", "end_time": "14:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["CC"], "day_of_week": 1, "period_number": 2, "start_time": "14:30", "end_time": "15:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["TC"], "day_of_week": 1, "period_number": 3, "start_time": "15:40", "end_time": "16:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["DMDW LAB"], "day_of_week": 1, "period_number": 4, "start_time": "16:40", "end_time": "17:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["DMDW LAB"], "day_of_week": 1, "period_number": 5, "start_time": "17:40", "end_time": "18:40", "room_number": "CSB-02"},
            
            # Thursday
            {"subject_id": sub_map["DMDW"], "day_of_week": 3, "period_number": 1, "start_time": "13:30", "end_time": "14:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["EEC"], "day_of_week": 3, "period_number": 2, "start_time": "14:30", "end_time": "15:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["DCCN"], "day_of_week": 3, "period_number": 3, "start_time": "15:40", "end_time": "16:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["TC"], "day_of_week": 3, "period_number": 4, "start_time": "16:40", "end_time": "17:40", "room_number": "CSB-02"},
            
            # Friday
            {"subject_id": sub_map["DCCN[L]"], "day_of_week": 4, "period_number": 1, "start_time": "13:30", "end_time": "14:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["DCCN[L]"], "day_of_week": 4, "period_number": 2, "start_time": "14:30", "end_time": "15:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["CC"], "day_of_week": 4, "period_number": 3, "start_time": "15:40", "end_time": "16:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["DMDW"], "day_of_week": 4, "period_number": 4, "start_time": "16:40", "end_time": "17:40", "room_number": "CSB-02"},
            
            # Saturday
            {"subject_id": sub_map["DCCN"], "day_of_week": 5, "period_number": 1, "start_time": "13:30", "end_time": "14:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["TC"], "day_of_week": 5, "period_number": 2, "start_time": "14:30", "end_time": "15:30", "room_number": "CSB-02"},
            {"subject_id": sub_map["CC"], "day_of_week": 5, "period_number": 3, "start_time": "15:40", "end_time": "16:40", "room_number": "CSB-02"},
            {"subject_id": sub_map["DMDW"], "day_of_week": 5, "period_number": 4, "start_time": "16:40", "end_time": "17:40", "room_number": "CSB-02"}
        ]
        
        for slot in timetable_slots:
            db_slot = models.TimetableSlot(**slot, user_id=user.id)
            db.add(db_slot)
        db.commit()
        print("Logged weekly V Semester CSE timetable slots.")

        # 4. Create Holidays from "LIST OF HOLIDAYS FOR THE YEAR 2026"
        holidays_data = [
            {"name": "RATHA YATRA", "date": date(2026, 7, 16), "holiday_type": "National"},
            {"name": "INDEPENDENCE DAY", "date": date(2026, 8, 15), "holiday_type": "National"},
            {"name": "GANESH PUJA", "date": date(2026, 9, 14), "holiday_type": "College"},
            {"name": "GANDHI JAYANTI", "date": date(2026, 10, 2), "holiday_type": "National"},
            {"name": "DURGA PUJA BREAK DAY 1", "date": date(2026, 10, 19), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 2", "date": date(2026, 10, 20), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 3", "date": date(2026, 10, 21), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 4", "date": date(2026, 10, 22), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 5", "date": date(2026, 10, 23), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 6", "date": date(2026, 10, 24), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 7", "date": date(2026, 10, 25), "holiday_type": "Semester"},
            {"name": "DURGA PUJA BREAK DAY 8", "date": date(2026, 10, 26), "holiday_type": "Semester"},
            {"name": "X MAS", "date": date(2026, 12, 25), "holiday_type": "National"}
        ]
        
        for h in holidays_data:
            holiday = models.Holiday(**h, user_id=user.id)
            db.add(holiday)
        db.commit()
        print("Logged list of holidays for the year 2026.")

        # 5. Populate exact attendance logs from the real sheet
        # Format: (date, subject_code, status)
        real_logs = [
            # 30-Jun-2026 (all absent)
            (date(2026, 6, 30), "DMDW LAB", "Absent"),
            (date(2026, 6, 30), "DCCN", "Absent"),
            (date(2026, 6, 30), "TC", "Absent"),
            (date(2026, 6, 30), "CC", "Absent"),
            
            # 02-Jul-2026 (all absent)
            (date(2026, 7, 2), "DMDW", "Absent"),
            (date(2026, 7, 2), "DCCN", "Absent"),
            (date(2026, 7, 2), "TC", "Absent"),
            
            # 03-Jul-2026 (all absent)
            (date(2026, 7, 3), "DMDW", "Absent"),
            (date(2026, 7, 3), "DCCN[L]", "Absent"),
            (date(2026, 7, 3), "CC", "Absent"),
            
            # 04-Jul-2026 (all absent)
            (date(2026, 7, 4), "DCCN", "Absent"),
            (date(2026, 7, 4), "TC", "Absent"),
            (date(2026, 7, 4), "CC", "Absent"),
            
            # 06-Jul-2026 (all present)
            (date(2026, 7, 6), "DMDW", "Present"),
            (date(2026, 7, 6), "DCCN", "Present"),
            (date(2026, 7, 6), "TC", "Present"),
            (date(2026, 7, 6), "CC", "Present"),
            (date(2026, 7, 6), "EEC", "Present"),
            
            # 07-Jul-2026 (all present)
            (date(2026, 7, 7), "DMDW LAB", "Present"),
            (date(2026, 7, 7), "DCCN", "Present"),
            (date(2026, 7, 7), "TC", "Present"),
            (date(2026, 7, 7), "CC", "Present"),
            
            # 09-Jul-2026 (all present)
            (date(2026, 7, 9), "DMDW", "Present"),
            (date(2026, 7, 9), "DCCN", "Present"),
            (date(2026, 7, 9), "TC", "Present"),
            (date(2026, 7, 9), "EEC", "Present"),
            
            # 10-Jul-2026 (all present)
            (date(2026, 7, 10), "DMDW", "Present"),
            (date(2026, 7, 10), "DCCN[L]", "Present"),
            (date(2026, 7, 10), "CC", "Present"),
            
            # 11-Jul-2026 (present)
            (date(2026, 7, 11), "DCCN", "Present"),
            
            # 13-Jul-2026 (Today! all present)
            (date(2026, 7, 13), "DMDW", "Present"),
            (date(2026, 7, 13), "DCCN", "Present"),
            (date(2026, 7, 13), "TC", "Present"),
            (date(2026, 7, 13), "CC", "Present"),
            (date(2026, 7, 13), "EEC", "Present")
        ]
        
        # We need to map period numbers realistically to match the timetable
        # Let's map it based on weekday and subject code
        for d, code, status in real_logs:
            weekday = d.weekday()
            # Find the period number from timetable slots for this weekday and subject
            slots = [s for s in timetable_slots if s["day_of_week"] == weekday and s["subject_id"] == sub_map[code]]
            
            period_number = 1
            if slots:
                period_number = slots[0]["period_number"]
            
            is_lab = any(lab_code in code for lab_code in ["LAB", "[L]", "PROJECT"])
            
            rec = models.AttendanceRecord(
                user_id=user.id,
                subject_id=sub_map[code],
                date=d,
                status=status,
                period_number=period_number,
                is_lab=is_lab
            )
            db.add(rec)
            
        db.commit()
        print("Successfully generated exact attendance logs from the real ERP image.")
        print(f"Theory Presents: 20/31 (65%), Lab Presents: 2/4 (50%), Overall: 22/35 (63%).")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {str(e)}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
