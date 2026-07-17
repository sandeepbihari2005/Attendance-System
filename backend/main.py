import io
import math
import pandas as pd
from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

import models
import schemas
import crud
import auth
import ai_advisor
from database import engine, Base, get_db

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="AttendAI API", version="1.0.0")

# Setup CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- AUTH ENDPOINTS ---

@app.post("/api/auth/signup", response_model=schemas.UserResponse)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_email(db, user.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    return crud.create_user(db, user)

@app.post("/api/auth/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/auth/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, credentials.email)
    if not user or not auth.verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@app.put("/api/auth/update", response_model=schemas.UserResponse)
def update_profile(user_update: schemas.UserUpdate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    updated_user = crud.update_user(db, current_user.id, user_update)
    return updated_user

@app.post("/api/auth/password")
def change_password(passwords: schemas.PasswordUpdate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    if not auth.verify_password(passwords.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password"
        )
    current_user.hashed_password = auth.get_password_hash(passwords.new_password)
    db.commit()
    return {"detail": "Password updated successfully"}

@app.delete("/api/auth/delete")
def delete_account(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    db.delete(current_user)
    db.commit()
    return {"detail": "Account deleted successfully"}

# --- SUBJECTS ENDPOINTS ---

@app.get("/api/subjects", response_model=List[schemas.SubjectResponse])
def read_subjects(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.get_subjects(db, current_user.id)

@app.post("/api/subjects", response_model=schemas.SubjectResponse)
def create_subject(subject: schemas.SubjectCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.create_subject(db, subject, current_user.id)

@app.delete("/api/subjects/{subject_id}")
def delete_subject(subject_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    success = crud.delete_subject(db, subject_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"detail": "Subject deleted successfully"}

# --- TIMETABLE ENDPOINTS ---

@app.get("/api/timetable", response_model=List[schemas.TimetableSlotResponse])
def read_timetable(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.get_timetable_slots(db, current_user.id)

@app.post("/api/timetable", response_model=schemas.TimetableSlotResponse)
def create_timetable_slot(slot: schemas.TimetableSlotCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    # Verify subject belongs to user
    subject = db.query(models.Subject).filter(
        models.Subject.id == slot.subject_id, models.Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=400, detail="Invalid subject ID")
    return crud.create_timetable_slot(db, slot, current_user.id)

@app.delete("/api/timetable/{slot_id}")
def delete_timetable_slot(slot_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    success = crud.delete_timetable_slot(db, slot_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Timetable slot not found")
    return {"detail": "Timetable slot deleted successfully"}

# --- TIMETABLE IMPORT & EXPORT ---

@app.post("/api/timetable/import")
async def import_timetable(file: UploadFile = File(...), current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    contents = await file.read()
    filename = file.filename.lower()
    
    try:
        if filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        elif filename.endswith(('.xls', '.xlsx')):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Only Excel (.xlsx) and CSV files are supported")
            
        required_cols = ['day_of_week', 'subject_name', 'period_number']
        for col in required_cols:
            if col not in df.columns:
                raise HTTPException(status_code=400, detail=f"Missing required column: {col}")

        # Map weekday names to integers (Monday=0, Saturday=5)
        day_mapping = {
            'monday': 0, 'mon': 0, '0': 0,
            'tuesday': 1, 'tue': 1, '1': 1,
            'wednesday': 2, 'wed': 2, '2': 2,
            'thursday': 3, 'thu': 3, '3': 3,
            'friday': 4, 'fri': 4, '4': 4,
            'saturday': 5, 'sat': 5, '5': 5
        }
        
        imported_count = 0
        for _, row in df.iterrows():
            day_str = str(row['day_of_week']).lower().strip()
            day_val = day_mapping.get(day_str)
            if day_val is None:
                continue # Skip invalid day
                
            subj_name = str(row['subject_name']).strip()
            # Find or create subject
            subject = db.query(models.Subject).filter(
                models.Subject.name == subj_name, models.Subject.user_id == current_user.id
            ).first()
            
            if not subject:
                code = str(row.get('subject_code', '')).strip() if 'subject_code' in df.columns else None
                is_lab = bool(row.get('is_lab', False)) if 'is_lab' in df.columns else False
                subject = models.Subject(user_id=current_user.id, name=subj_name, code=code, is_lab=is_lab)
                db.add(subject)
                db.commit()
                db.refresh(subject)
                
            # Create timetable slot
            period = int(row['period_number'])
            start = str(row.get('start_time', '')) if 'start_time' in df.columns and pd.notna(row['start_time']) else None
            end = str(row.get('end_time', '')) if 'end_time' in df.columns and pd.notna(row['end_time']) else None
            room = str(row.get('room_number', '')) if 'room_number' in df.columns and pd.notna(row['room_number']) else None
            
            slot = models.TimetableSlot(
                user_id=current_user.id,
                subject_id=subject.id,
                day_of_week=day_val,
                period_number=period,
                start_time=start,
                end_time=end,
                room_number=room
            )
            db.add(slot)
            imported_count += 1
            
        db.commit()
        return {"detail": f"Successfully imported {imported_count} timetable slots"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Error importing timetable: {str(e)}")

# --- HOLIDAY ENDPOINTS ---

@app.get("/api/holidays", response_model=List[schemas.HolidayResponse])
def read_holidays(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.get_holidays(db, current_user.id)

@app.post("/api/holidays", response_model=schemas.HolidayResponse)
def create_holiday(holiday: schemas.HolidayCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.create_holiday(db, holiday, current_user.id)

@app.delete("/api/holidays/{holiday_id}")
def delete_holiday(holiday_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    success = crud.delete_holiday(db, holiday_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Holiday not found")
    return {"detail": "Holiday deleted successfully"}

@app.post("/api/holidays/import")
async def import_holidays(file: UploadFile = File(...), current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    contents = await file.read()
    filename = file.filename.lower()
    
    try:
        if filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        elif filename.endswith(('.xls', '.xlsx')):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Only Excel (.xlsx) and CSV files are supported")
            
        required_cols = ['name', 'date', 'holiday_type']
        for col in required_cols:
            if col not in df.columns:
                raise HTTPException(status_code=400, detail=f"Missing required column: {col}")

        imported_count = 0
        for _, row in df.iterrows():
            name = str(row['name']).strip()
            date_str = str(row['date']).strip()
            h_type = str(row['holiday_type']).strip()
            
            # Parse date in multiple formats
            parsed_date = None
            for fmt in ('%Y-%m-%d', '%d-%m-%Y', '%m/%d/%Y', '%Y/%m/%d'):
                try:
                    parsed_date = datetime.strptime(date_str, fmt).date()
                    break
                except ValueError:
                    continue
            
            if not parsed_date:
                # pandas datetime fallback
                try:
                    parsed_date = pd.to_datetime(date_str).date()
                except Exception:
                    continue # Skip invalid date rows
            
            # Check for duplicate holiday on same date
            exists = db.query(models.Holiday).filter(
                models.Holiday.user_id == current_user.id,
                models.Holiday.date == parsed_date
            ).first()
            
            if not exists:
                holiday = models.Holiday(
                    user_id=current_user.id,
                    name=name,
                    date=parsed_date,
                    holiday_type=h_type
                )
                db.add(holiday)
                imported_count += 1
                
        db.commit()
        return {"detail": f"Successfully imported {imported_count} holidays"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Error importing holidays: {str(e)}")

# --- ATTENDANCE ENDPOINTS ---

@app.get("/api/attendance", response_model=List[schemas.AttendanceRecordResponse])
def read_attendance_records(
    start_date: Optional[date] = None, 
    end_date: Optional[date] = None, 
    current_user: models.User = Depends(auth.get_current_user), 
    db: Session = Depends(get_db)
):
    return crud.get_attendance_records(db, current_user.id, start_date, end_date)

@app.post("/api/attendance", response_model=schemas.AttendanceRecordResponse)
def log_single_attendance(record: schemas.AttendanceRecordCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    subject = db.query(models.Subject).filter(
        models.Subject.id == record.subject_id, models.Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=400, detail="Invalid subject ID")
    return crud.log_attendance(db, record, current_user.id)

@app.post("/api/attendance/bulk")
def log_bulk_attendance(records: List[schemas.AttendanceRecordCreate], current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    logged_records = []
    for rec in records:
        subject = db.query(models.Subject).filter(
            models.Subject.id == rec.subject_id, models.Subject.user_id == current_user.id
        ).first()
        if subject:
            res = crud.log_attendance(db, rec, current_user.id)
            logged_records.append(res)
    return {"detail": f"Logged {len(logged_records)} attendance status(es) successfully"}

# --- DASHBOARD SUMMARY ---

@app.get("/api/dashboard/summary", response_model=schemas.DashboardSummary)
def get_dashboard(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return crud.get_dashboard_summary(db, current_user.id)

# --- SMART SIMULATIONS & PREDICTIONS ---

@app.post("/api/simulate/what-if")
def simulate_what_if(query: schemas.WhatIfQuery, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    summary = crud.get_dashboard_summary(db, current_user.id)
    
    current_overall = summary.overall_percentage
    simulated_overall = current_overall
    
    subject_simulations = []
    
    # Timetable counts (per week)
    slots = db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == current_user.id).all()
    slots_by_subj = {}
    for slot in slots:
        slots_by_subj[slot.subject_id] = slots_by_subj.get(slot.subject_id, 0) + 1
        
    for sub in summary.subjects_stats:
        sim_present = sub.present
        sim_total = sub.total_classes
        
        classes_in_timetable = slots_by_subj.get(sub.subject_id, 0)
        
        # 1. Bunk Tomorrow Simulation
        if query.bunk_tomorrow:
            # Check if subject is scheduled tomorrow
            tomorrow_day = (date.today() + timedelta(days=1)).weekday()
            is_scheduled_tomorrow = any(
                s.subject_id == sub.subject_id and s.day_of_week == tomorrow_day 
                for s in slots
            )
            if is_scheduled_tomorrow:
                sim_total += 1 # Bunk means total increments, present stays same
                
        # 2. Bunk Next Week Simulation
        elif query.bunk_next_week:
            # Add all scheduled slots for next 7 days, present stays same
            sim_total += classes_in_timetable
            
        # 3. Attend Every Class Next Week Simulation
        elif query.attend_every_class_next_week:
            # Add all scheduled slots for next 7 days to both present and total
            sim_total += classes_in_timetable
            sim_present += classes_in_timetable
            
        pct = 100.0
        if sim_total > 0:
            pct = (sim_present / sim_total) * 100.0
            
        # Safe Bunks simulated
        t_val = current_user.target_attendance / 100.0
        safe_b = 0
        if pct >= current_user.target_attendance and sim_total > 0:
            safe_b = int(math.floor((sim_present - t_val * sim_total) / t_val))
            if safe_b < 0: safe_b = 0
            
        classes_n = 0
        if pct < current_user.target_attendance:
            classes_n = int(math.ceil((t_val * sim_total - sim_present) / (1 - t_val)))
            
        subject_simulations.append({
            "subject_id": sub.subject_id,
            "name": sub.name,
            "current_percentage": sub.percentage,
            "simulated_percentage": round(pct, 2),
            "simulated_safe_bunks": safe_b,
            "simulated_classes_needed": classes_n,
            "status_label": "Danger" if pct < current_user.target_attendance else ("Warning" if pct < current_user.target_attendance + 5.0 else "Safe")
        })
        
    # Recalculate Simulated Overall
    total_sim_present = sum(s["simulated_percentage"] * (sub_stat.total_classes + (slots_by_subj.get(sub_stat.subject_id, 0) if query.bunk_next_week or query.attend_every_class_next_week else 0)) / 100.0 for s, sub_stat in zip(subject_simulations, summary.subjects_stats))
    # Simplify overall calculation
    tot_p = sum(s["simulated_percentage"] for s in subject_simulations) / len(subject_simulations) if subject_simulations else 100.0
    
    # Proper weighted overall simulation
    sum_pres = sum(s.present for s in summary.subjects_stats)
    sum_tot = sum(s.total_classes for s in summary.subjects_stats)
    
    if query.bunk_tomorrow:
        # Increment total by number of tomorrow's slots
        tomorrow_day = (date.today() + timedelta(days=1)).weekday()
        tomorrow_slots_count = len([s for s in slots if s.day_of_week == tomorrow_day])
        sum_tot += tomorrow_slots_count
    elif query.bunk_next_week:
        sum_tot += len(slots) # 1 week has exactly len(slots) lectures
    elif query.attend_every_class_next_week:
        sum_tot += len(slots)
        sum_pres += len(slots)
        
    simulated_overall = (sum_pres / sum_tot) * 100.0 if sum_tot > 0 else 100.0
    
    return {
        "current_overall_percentage": summary.overall_percentage,
        "simulated_overall_percentage": round(simulated_overall, 2),
        "subjects": subject_simulations
    }

@app.post("/api/simulate/predict", response_model=schemas.FuturePredictionResponse)
def predict_future_attendance(query: schemas.FuturePredictionQuery, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    summary = crud.get_dashboard_summary(db, current_user.id)
    target_date = query.target_date
    today = date.today()
    
    if target_date <= today:
        raise HTTPException(status_code=400, detail="Target date must be in the future")
        
    # Get holidays registered
    holidays = db.query(models.Holiday).filter(
        models.Holiday.user_id == current_user.id,
        models.Holiday.date >= today,
        models.Holiday.date <= target_date
    ).all()
    holiday_dates = {h.date for h in holidays}
    
    # Get timetable slots
    slots = db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == current_user.id).all()
    slots_by_weekday = {}
    for slot in slots:
        slots_by_weekday[slot.day_of_week] = slots_by_weekday.get(slot.day_of_week, 0) + 1
        
    # Traverse days from tomorrow to target_date
    total_future_slots = 0
    delta_days = (target_date - today).days
    
    for i in range(1, delta_days + 1):
        d = today + timedelta(days=i)
        if d in holiday_dates:
            continue # Skip holidays
            
        w = d.weekday()
        if w <= 5: # Monday-Saturday
            total_future_slots += slots_by_weekday.get(w, 0)
            
    # Base Stats
    base_present = sum(s.present for s in summary.subjects_stats)
    base_total = sum(s.total_classes for s in summary.subjects_stats)
    
    # SCENARIOS:
    # 1. Best Case (Attends all future classes)
    best_total = base_total + total_future_slots
    best_present = base_present + total_future_slots
    best_pct = (best_present / best_total) * 100.0 if best_total > 0 else 100.0
    
    # 2. Worst Case (Bunks all future classes)
    worst_total = base_total + total_future_slots
    worst_present = base_present
    worst_pct = (worst_present / worst_total) * 100.0 if worst_total > 0 else 100.0
    
    # 3. Average Case (Attends at current average rate)
    avg_total = base_total + total_future_slots
    current_avg_rate = (base_present / base_total) if base_total > 0 else (current_user.target_attendance / 100.0)
    avg_present = base_present + round(total_future_slots * current_avg_rate)
    avg_pct = (avg_present / avg_total) * 100.0 if avg_total > 0 else 100.0
    
    # Safe bunks at target_date based on average case
    t_val = current_user.target_attendance / 100.0
    predicted_safe_bunks = 0
    if avg_pct >= current_user.target_attendance and avg_total > 0:
        predicted_safe_bunks = int(math.floor((avg_present - t_val * avg_total) / t_val))
        if predicted_safe_bunks < 0: predicted_safe_bunks = 0
        
    # Generate weekly trend data points for graph
    predicted_trend = []
    days_step = max(1, delta_days // 6)
    
    for step in range(0, delta_days + 1, days_step):
        temp_date = today + timedelta(days=step)
        
        # Calculate slots up to temp_date
        temp_slots = 0
        for i in range(1, step + 1):
            d = today + timedelta(days=i)
            if d in holiday_dates: continue
            w = d.weekday()
            if w <= 5:
                temp_slots += slots_by_weekday.get(w, 0)
                
        temp_tot = base_total + temp_slots
        temp_pres = base_present + round(temp_slots * current_avg_rate)
        temp_pct = (temp_pres / temp_tot) * 100.0 if temp_tot > 0 else 100.0
        
        predicted_trend.append({
            "date": temp_date.strftime("%Y-%m-%d"),
            "display_date": temp_date.strftime("%b %d"),
            "percentage": round(temp_pct, 2)
        })

    return schemas.FuturePredictionResponse(
        target_date=target_date,
        total_classes=avg_total,
        present=avg_present,
        absent=avg_total - avg_present,
        predicted_percentage=round(avg_pct, 2),
        safe_bunks=predicted_safe_bunks,
        scenario_best={
            "percentage": round(best_pct, 2),
            "present": best_present,
            "total": best_total
        },
        scenario_worst={
            "percentage": round(worst_pct, 2),
            "present": worst_present,
            "total": worst_total
        },
        scenario_average={
            "percentage": round(avg_pct, 2),
            "present": avg_present,
            "total": avg_total
        },
        predicted_trend=predicted_trend
    )

# --- AI ADVISOR ENDPOINT ---

@app.post("/api/ai/query", response_model=schemas.AIResponse)
def query_ai_advisor(query: schemas.AIQuery, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    result = ai_advisor.generate_ai_response(db, current_user.id, query.message)
    return result

# --- BACKUP & RESTORE ---

@app.get("/api/settings/backup")
def backup_data(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    subjects = db.query(models.Subject).filter(models.Subject.user_id == current_user.id).all()
    timetable = db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == current_user.id).all()
    holidays = db.query(models.Holiday).filter(models.Holiday.user_id == current_user.id).all()
    attendance = db.query(models.AttendanceRecord).filter(models.AttendanceRecord.user_id == current_user.id).all()
    
    return {
        "user": {
            "full_name": current_user.full_name,
            "department": current_user.department,
            "semester": current_user.semester,
            "roll_number": current_user.roll_number,
            "section": current_user.section,
            "college": current_user.college,
            "target_attendance": current_user.target_attendance,
            "accent_color": current_user.accent_color,
            "dark_mode": current_user.dark_mode
        },
        "subjects": [{"id": s.id, "name": s.name, "code": s.code, "credit_hours": s.credit_hours, "is_lab": s.is_lab} for s in subjects],
        "timetable_slots": [{
            "subject_id": t.subject_id, "day_of_week": t.day_of_week, "period_number": t.period_number,
            "start_time": t.start_time, "end_time": t.end_time, "room_number": t.room_number
        } for t in timetable],
        "holidays": [{"name": h.name, "date": h.date.isoformat(), "holiday_type": h.holiday_type} for h in holidays],
        "attendance_records": [{
            "subject_id": a.subject_id, "date": a.date.isoformat(), "status": a.status,
            "period_number": a.period_number, "is_lab": a.is_lab
        } for a in attendance]
    }

@app.post("/api/settings/restore")
def restore_data(data: dict, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    try:
        # Restore user settings
        user_data = data.get("user", {})
        for k, v in user_data.items():
            setattr(current_user, k, v)
        
        # Clear existing entries
        db.query(models.AttendanceRecord).filter(models.AttendanceRecord.user_id == current_user.id).delete()
        db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == current_user.id).delete()
        db.query(models.Holiday).filter(models.Holiday.user_id == current_user.id).delete()
        db.query(models.Subject).filter(models.Subject.user_id == current_user.id).delete()
        db.commit()
        
        # Map old subject IDs to new subject IDs
        subj_mapping = {}
        for s in data.get("subjects", []):
            old_id = s.pop("id")
            db_sub = models.Subject(**s, user_id=current_user.id)
            db.add(db_sub)
            db.commit()
            db.refresh(db_sub)
            subj_mapping[old_id] = db_sub.id
            
        # Restore timetable
        for t in data.get("timetable_slots", []):
            mapped_subj_id = subj_mapping.get(t["subject_id"])
            if mapped_subj_id:
                t["subject_id"] = mapped_subj_id
                db.add(models.TimetableSlot(**t, user_id=current_user.id))
                
        # Restore holidays
        for h in data.get("holidays", []):
            h["date"] = date.fromisoformat(h["date"])
            db.add(models.Holiday(**h, user_id=current_user.id))
            
        # Restore attendance
        for a in data.get("attendance_records", []):
            mapped_subj_id = subj_mapping.get(a["subject_id"])
            if mapped_subj_id:
                a["subject_id"] = mapped_subj_id
                a["date"] = date.fromisoformat(a["date"])
                db.add(models.AttendanceRecord(**a, user_id=current_user.id))
                
        db.commit()
        return {"detail": "Database restored successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to restore: {str(e)}")

# --- SERVE FRONTEND STATIC FILES ---
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Serve built frontend files from the 'frontend/dist' folder if it exists
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")

if os.path.exists(frontend_dist):
    # Mount the assets directory (contains css, js, icons, etc.)
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")
    
    @app.get("/{catchall:path}")
    def read_index(catchall: str):
        # Prevent intercepting API routes
        if catchall.startswith("api"):
            raise HTTPException(status_code=404, detail="API route not found")
        
        # If the requested path is a file in the root dist directory (e.g. favicon.svg, icons.svg)
        file_path = os.path.join(frontend_dist, catchall)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
            
        # Fallback to index.html for client-side routing (React Router)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
