import math
from datetime import date, datetime, timedelta
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_

import models
import schemas
import auth

# User operations
def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        department=user.department,
        semester=user.semester,
        roll_number=user.roll_number,
        section=user.section,
        college=user.college,
        target_attendance=user.target_attendance,
        accent_color=user.accent_color,
        dark_mode=user.dark_mode
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, user_id: int, user_update: schemas.UserUpdate):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        return None
    
    update_data = user_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_user, key, value)
    
    db.commit()
    db.refresh(db_user)
    return db_user

# Subject operations
def get_subjects(db: Session, user_id: int):
    return db.query(models.Subject).filter(models.Subject.user_id == user_id).all()

def create_subject(db: Session, subject: schemas.SubjectCreate, user_id: int):
    db_subject = models.Subject(**subject.model_dump(), user_id=user_id)
    db.add(db_subject)
    db.commit()
    db.refresh(db_subject)
    return db_subject

def delete_subject(db: Session, subject_id: int, user_id: int):
    db_subject = db.query(models.Subject).filter(
        models.Subject.id == subject_id, models.Subject.user_id == user_id
    ).first()
    if db_subject:
        db.delete(db_subject)
        db.commit()
        return True
    return False

# Timetable operations
def get_timetable_slots(db: Session, user_id: int):
    slots = db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == user_id).all()
    # Populate subject details
    for slot in slots:
        subj = db.query(models.Subject).filter(models.Subject.id == slot.subject_id).first()
        if subj:
            slot.subject_name = subj.name
            slot.subject_code = subj.code
    return slots

def create_timetable_slot(db: Session, slot: schemas.TimetableSlotCreate, user_id: int):
    db_slot = models.TimetableSlot(**slot.model_dump(), user_id=user_id)
    db.add(db_slot)
    db.commit()
    db.refresh(db_slot)
    return db_slot

def delete_timetable_slot(db: Session, slot_id: int, user_id: int):
    db_slot = db.query(models.TimetableSlot).filter(
        models.TimetableSlot.id == slot_id, models.TimetableSlot.user_id == user_id
    ).first()
    if db_slot:
        db.delete(db_slot)
        db.commit()
        return True
    return False

# Holiday operations
def get_holidays(db: Session, user_id: int):
    return db.query(models.Holiday).filter(models.Holiday.user_id == user_id).order_by(models.Holiday.date.asc()).all()

def create_holiday(db: Session, holiday: schemas.HolidayCreate, user_id: int):
    db_holiday = models.Holiday(**holiday.model_dump(), user_id=user_id)
    db.add(db_holiday)
    db.commit()
    db.refresh(db_holiday)
    return db_holiday

def delete_holiday(db: Session, holiday_id: int, user_id: int):
    db_holiday = db.query(models.Holiday).filter(
        models.Holiday.id == holiday_id, models.Holiday.user_id == user_id
    ).first()
    if db_holiday:
        db.delete(db_holiday)
        db.commit()
        return True
    return False

# Attendance operations
def get_attendance_records(db: Session, user_id: int, start_date: Optional[date] = None, end_date: Optional[date] = None):
    query = db.query(models.AttendanceRecord).filter(models.AttendanceRecord.user_id == user_id)
    if start_date:
        query = query.filter(models.AttendanceRecord.date >= start_date)
    if end_date:
        query = query.filter(models.AttendanceRecord.date <= end_date)
    records = query.order_by(models.AttendanceRecord.date.desc()).all()
    
    # Populate subject names
    for rec in records:
        subj = db.query(models.Subject).filter(models.Subject.id == rec.subject_id).first()
        if subj:
            rec.subject_name = subj.name
    return records

def log_attendance(db: Session, record: schemas.AttendanceRecordCreate, user_id: int):
    # Check if a record already exists for the same subject, date, and period_number
    db_record = db.query(models.AttendanceRecord).filter(
        models.AttendanceRecord.user_id == user_id,
        models.AttendanceRecord.subject_id == record.subject_id,
        models.AttendanceRecord.date == record.date,
        models.AttendanceRecord.period_number == record.period_number
    ).first()
    
    if db_record:
        db_record.status = record.status
        db_record.is_lab = record.is_lab
    else:
        db_record = models.AttendanceRecord(**record.model_dump(), user_id=user_id)
        db.add(db_record)
    
    db.commit()
    db.refresh(db_record)
    return db_record

# Statistical Calculations
def calculate_subject_stats(db: Session, user_id: int, subject_id: int, target: float) -> schemas.SubjectStats:
    subject = db.query(models.Subject).filter(models.Subject.id == subject_id).first()
    records = db.query(models.AttendanceRecord).filter(
        models.AttendanceRecord.user_id == user_id,
        models.AttendanceRecord.subject_id == subject_id
    ).all()
    
    present = sum(1 for r in records if r.status == "Present")
    absent = sum(1 for r in records if r.status == "Absent")
    cancelled = sum(1 for r in records if r.status == "Cancelled")
    holidays = sum(1 for r in records if r.status == "Holiday")
    
    total_classes = present + absent
    percentage = 100.0
    if total_classes > 0:
        percentage = (present / total_classes) * 100.0
    
    # Safe Bunks: floor((P - (T/100)*Total) / (T/100))
    t_val = target / 100.0
    safe_bunks = 0
    if percentage >= target and total_classes > 0:
        safe_bunks = int(math.floor((present - t_val * total_classes) / t_val))
        if safe_bunks < 0:
            safe_bunks = 0
    elif total_classes == 0:
        safe_bunks = 0  # No classes scheduled yet
        
    # Required classes to reach target
    classes_needed = 0
    if percentage < target:
        classes_needed = int(math.ceil((t_val * total_classes - present) / (1 - t_val)))
        if classes_needed < 0:
            classes_needed = 0

    # Risk status
    if percentage < target:
        status_label = "Danger"
    elif percentage < target + 5.0:
        status_label = "Warning"
    else:
        status_label = "Safe"
        
    return schemas.SubjectStats(
        subject_id=subject.id,
        name=subject.name,
        code=subject.code,
        is_lab=subject.is_lab,
        total_classes=total_classes,
        present=present,
        absent=absent,
        cancelled=cancelled,
        holidays=holidays,
        percentage=round(percentage, 2),
        safe_bunks=safe_bunks,
        classes_needed=classes_needed,
        status_label=status_label
    )

def calculate_streak(db: Session, user_id: int) -> int:
    # Sort all non-cancelled, non-holiday attendance records by date desc, period desc
    records = db.query(models.AttendanceRecord).filter(
        models.AttendanceRecord.user_id == user_id,
        models.AttendanceRecord.status.in_(["Present", "Absent"])
    ).order_by(models.AttendanceRecord.date.desc(), models.AttendanceRecord.period_number.desc()).all()
    
    streak = 0
    for rec in records:
        if rec.status == "Present":
            streak += 1
        else:
            break
    return streak

def get_dashboard_summary(db: Session, user_id: int) -> schemas.DashboardSummary:
    user = db.query(models.User).filter(models.User.id == user_id).first()
    subjects = get_subjects(db, user_id)
    
    subject_stats_list = []
    overall_present = 0
    overall_absent = 0
    overall_cancelled = 0
    overall_holidays = 0
    
    for sub in subjects:
        stats = calculate_subject_stats(db, user_id, sub.id, user.target_attendance)
        subject_stats_list.append(stats)
        overall_present += stats.present
        overall_absent += stats.absent
        overall_cancelled += stats.cancelled
        overall_holidays += stats.holidays
        
    overall_total = overall_present + overall_absent
    overall_percentage = 100.0
    if overall_total > 0:
        overall_percentage = (overall_present / overall_total) * 100.0
        
    # Safe Bunks Overall
    t_val = user.target_attendance / 100.0
    overall_safe_bunks = 0
    if overall_percentage >= user.target_attendance and overall_total > 0:
        overall_safe_bunks = int(math.floor((overall_present - t_val * overall_total) / t_val))
        if overall_safe_bunks < 0:
            overall_safe_bunks = 0
            
    # Classes Needed Overall
    overall_classes_needed = 0
    if overall_percentage < user.target_attendance:
        overall_classes_needed = int(math.ceil((t_val * overall_total - overall_present) / (1 - t_val)))
        if overall_classes_needed < 0:
            overall_classes_needed = 0
            
    streak = calculate_streak(db, user_id)
    
    # Get Today's classes from timetable and map attendance records if present
    today_date = date.today()
    weekday = today_date.weekday()  # 0: Mon, 6: Sun.
    # Convert weekday to Mon-Sat: Mon: 0, Sat: 5, Sun: 6 (ignore)
    today_slots_data = []
    if weekday <= 5:
        slots = db.query(models.TimetableSlot).filter(
            models.TimetableSlot.user_id == user_id,
            models.TimetableSlot.day_of_week == weekday
        ).order_by(models.TimetableSlot.period_number.asc()).all()
        
        for slot in slots:
            subj = db.query(models.Subject).filter(models.Subject.id == slot.subject_id).first()
            # Check if there is an attendance record logged for today and this slot
            rec = db.query(models.AttendanceRecord).filter(
                models.AttendanceRecord.user_id == user_id,
                models.AttendanceRecord.subject_id == slot.subject_id,
                models.AttendanceRecord.date == today_date,
                models.AttendanceRecord.period_number == slot.period_number
            ).first()
            
            today_slots_data.append({
                "slot_id": slot.id,
                "subject_id": slot.subject_id,
                "subject_name": subj.name if subj else "Unknown",
                "subject_code": subj.code if subj else "",
                "period_number": slot.period_number,
                "start_time": slot.start_time,
                "end_time": slot.end_time,
                "room_number": slot.room_number,
                "status": rec.status if rec else "Unmarked",
                "is_lab": slot.subject.is_lab if subj else False
            })
            
    # Find next class based on time/period
    now = datetime.now()
    current_time_str = now.strftime("%H:%M")
    next_class = None
    if weekday <= 5 and today_slots_data:
        # Filter for slots that start after current time or have higher period
        for slot in today_slots_data:
            if slot["status"] == "Unmarked":
                if not slot["start_time"] or slot["start_time"] >= current_time_str:
                    next_class = slot
                    break
        if not next_class and today_slots_data:
            # If all are marked or past, fallback to first unmarked or none
            for slot in today_slots_data:
                if slot["status"] == "Unmarked":
                    next_class = slot
                    break

    # Get recent attendance trend (past 7 days)
    recent_trend = []
    for i in range(6, -1, -1):
        d = today_date - timedelta(days=i)
        recs_d = db.query(models.AttendanceRecord).filter(
            models.AttendanceRecord.user_id == user_id,
            models.AttendanceRecord.date == d,
            models.AttendanceRecord.status.in_(["Present", "Absent"])
        ).all()
        p = sum(1 for r in recs_d if r.status == "Present")
        tot = len(recs_d)
        pct = 100.0
        if tot > 0:
            pct = (p / tot) * 100.0
            
        recent_trend.append({
            "date": d.strftime("%Y-%m-%d"),
            "display_date": d.strftime("%a"),
            "percentage": round(pct, 2) if tot > 0 else None,
            "classes_held": tot,
            "present": p
        })

    return schemas.DashboardSummary(
        overall_percentage=round(overall_percentage, 2),
        total_classes=overall_total,
        present=overall_present,
        absent=overall_absent,
        cancelled=overall_cancelled,
        holidays=overall_holidays,
        safe_bunks=overall_safe_bunks,
        classes_needed=overall_classes_needed,
        target_attendance=user.target_attendance,
        streak=streak,
        subjects_stats=subject_stats_list,
        next_class=next_class,
        today_attendance=today_slots_data,
        recent_trend=recent_trend
    )
