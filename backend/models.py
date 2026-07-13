from sqlalchemy import Column, Integer, String, Float, Boolean, Date, DateTime, ForeignKey, Time
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    department = Column(String, nullable=True)
    semester = Column(String, nullable=True)
    roll_number = Column(String, nullable=True)
    section = Column(String, nullable=True)
    college = Column(String, nullable=True)
    target_attendance = Column(Float, default=75.0)
    accent_color = Column(String, default="indigo")
    dark_mode = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    subjects = relationship("Subject", back_populates="user", cascade="all, delete-orphan")
    timetable_slots = relationship("TimetableSlot", back_populates="user", cascade="all, delete-orphan")
    holidays = relationship("Holiday", back_populates="user", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="user", cascade="all, delete-orphan")


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    code = Column(String, nullable=True)
    credit_hours = Column(Integer, default=3)
    is_lab = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="subjects")
    timetable_slots = relationship("TimetableSlot", back_populates="subject", cascade="all, delete-orphan")
    attendance_records = relationship("AttendanceRecord", back_populates="subject", cascade="all, delete-orphan")


class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0 = Monday, 5 = Saturday
    period_number = Column(Integer, nullable=False)
    start_time = Column(String, nullable=True)  # HH:MM format
    end_time = Column(String, nullable=True)    # HH:MM format
    room_number = Column(String, nullable=True)

    user = relationship("User", back_populates="timetable_slots")
    subject = relationship("Subject", back_populates="timetable_slots")


class Holiday(Base):
    __tablename__ = "holidays"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    date = Column(Date, nullable=False)
    holiday_type = Column(String, nullable=False)  # National, College, Personal, Exam, Semester

    user = relationship("User", back_populates="holidays")


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String, nullable=False)  # Present, Absent, Cancelled, Holiday
    period_number = Column(Integer, nullable=True)
    is_lab = Column(Boolean, default=False)

    user = relationship("User", back_populates="attendance_records")
    subject = relationship("Subject", back_populates="attendance_records")
