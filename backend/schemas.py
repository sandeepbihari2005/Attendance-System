from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import date, datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    department: Optional[str] = None
    semester: Optional[str] = None
    roll_number: Optional[str] = None
    section: Optional[str] = None
    college: Optional[str] = None
    target_attendance: float = 75.0
    accent_color: str = "indigo"
    dark_mode: bool = True

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    department: Optional[str] = None
    semester: Optional[str] = None
    roll_number: Optional[str] = None
    section: Optional[str] = None
    college: Optional[str] = None
    target_attendance: Optional[float] = None
    accent_color: Optional[str] = None
    dark_mode: Optional[bool] = None

class PasswordUpdate(BaseModel):
    old_password: str
    new_password: str

# Subject Schemas
class SubjectBase(BaseModel):
    name: str
    code: Optional[str] = None
    credit_hours: int = 3
    is_lab: bool = False

class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Timetable Schemas
class TimetableSlotBase(BaseModel):
    subject_id: int
    day_of_week: int = Field(..., ge=0, le=5)  # 0: Mon, 5: Sat
    period_number: int = Field(..., ge=1)
    start_time: Optional[str] = None  # HH:MM
    end_time: Optional[str] = None    # HH:MM
    room_number: Optional[str] = None

class TimetableSlotCreate(TimetableSlotBase):
    pass

class TimetableSlotResponse(TimetableSlotBase):
    id: int
    user_id: int
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None

    class Config:
        from_attributes = True

# Holiday Schemas
class HolidayBase(BaseModel):
    name: str
    date: date
    holiday_type: str  # National, College, Personal, Exam, Semester

class HolidayCreate(HolidayBase):
    pass

class HolidayResponse(HolidayBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    subject_id: int
    date: date
    status: str  # Present, Absent, Cancelled, Holiday
    period_number: Optional[int] = None
    is_lab: bool = False

class AttendanceRecordCreate(AttendanceRecordBase):
    pass

class AttendanceRecordResponse(AttendanceRecordBase):
    id: int
    user_id: int
    subject_name: Optional[str] = None

    class Config:
        from_attributes = True

class AttendanceLogRequest(BaseModel):
    date: date
    subject_id: int
    status: str  # Present, Absent, Cancelled, Holiday
    period_number: Optional[int] = None
    is_lab: bool = False

# Summary and Simulation Schemas
class SubjectStats(BaseModel):
    subject_id: int
    name: str
    code: Optional[str] = None
    is_lab: bool
    total_classes: int
    present: int
    absent: int
    cancelled: int
    holidays: int
    percentage: float
    safe_bunks: int
    classes_needed: int
    status_label: str  # Safe, Warning, Danger

class DashboardSummary(BaseModel):
    overall_percentage: float
    total_classes: int
    present: int
    absent: int
    cancelled: int
    holidays: int
    safe_bunks: int
    classes_needed: int
    target_attendance: float
    streak: int
    subjects_stats: List[SubjectStats]
    next_class: Optional[Dict[str, Any]] = None
    today_attendance: List[Dict[str, Any]] = None
    recent_trend: List[Dict[str, Any]] = None

class WhatIfQuery(BaseModel):
    bunk_tomorrow: bool = False
    bunk_next_week: bool = False
    attend_every_class_next_week: bool = False

class FuturePredictionQuery(BaseModel):
    target_date: date

class FuturePredictionResponse(BaseModel):
    target_date: date
    total_classes: int
    present: int
    absent: int
    predicted_percentage: float
    safe_bunks: int
    scenario_best: Dict[str, Any]
    scenario_worst: Dict[str, Any]
    scenario_average: Dict[str, Any]
    predicted_trend: List[Dict[str, Any]]

# AI Advisor Schemas
class AIQuery(BaseModel):
    message: str

class AIResponse(BaseModel):
    response: str
    suggested_actions: List[str]
