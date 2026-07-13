import re
import math
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
import crud
import models

def generate_ai_response(db: Session, user_id: int, query: str) -> dict:
    query_lower = query.lower().strip()
    user = db.query(models.User).filter(models.User.id == user_id).first()
    summary = crud.get_dashboard_summary(db, user_id)
    
    response_text = ""
    suggested_actions = []
    
    # 1. Today's Summary
    if any(k in query_lower for k in ["today", "summary", "status"]):
        present_today = sum(1 for c in summary.today_attendance if c["status"] == "Present")
        absent_today = sum(1 for c in summary.today_attendance if c["status"] == "Absent")
        unmarked = sum(1 for c in summary.today_attendance if c["status"] == "Unmarked")
        total_today = len(summary.today_attendance)
        
        response_text = f"### 📊 Today's Attendance Summary ({date.today().strftime('%A, %b %d')})\n\n"
        if total_today == 0:
            response_text += "No classes are scheduled in your timetable for today. It's a free day! 🎉\n"
        else:
            response_text += f"You have **{total_today}** scheduled classes today.\n"
            response_text += f"- **Present**: {present_today}\n"
            response_text += f"- **Absent**: {absent_today}\n"
            response_text += f"- **Unmarked**: {unmarked}\n\n"
            
            if unmarked > 0:
                response_text += f"⚠️ You have **{unmarked}** unmarked classes. Make sure to log them to keep your dashboard updated!\n"
            else:
                response_text += "Great job! All of today's classes have been tracked.\n"
        
        response_text += f"\n**Overall Attendance**: `{summary.overall_percentage}%` (Target: `{summary.target_attendance}%`)\n"
        response_text += f"**Current Streak**: `{summary.streak} classes` 🔥\n"
        
        suggested_actions = ["Can I bunk tomorrow?", "Which subject is risky?", "Suggest a study plan"]
        
    # 2. Risk Query
    elif any(k in query_lower for k in ["risky", "risk", "danger", "low", "fail"]):
        risky_subjects = [s for s in summary.subjects_stats if s.percentage < summary.target_attendance]
        warning_subjects = [s for s in summary.subjects_stats if summary.target_attendance <= s.percentage < (summary.target_attendance + 5.0)]
        
        response_text = "### 🚨 Risk Assessment Report\n\n"
        if not risky_subjects and not warning_subjects:
            response_text += "🎉 **Excellent news!** All your subjects are well above your target attendance goal. You are completely safe!\n"
        else:
            if risky_subjects:
                response_text += "#### ❌ High Risk (Below Target)\n"
                response_text += "These subjects require immediate attendance to avoid penalties or falling below requirements:\n"
                for sub in risky_subjects:
                    response_text += f"- **{sub.name}** ({sub.code or 'No Code'}): `{sub.percentage}%` (Needs **{sub.classes_needed}** consecutive classes to recover)\n"
                response_text += "\n"
                
            if warning_subjects:
                response_text += "#### ⚠️ Warning Zone (Near Target)\n"
                response_text += "These subjects are barely holding on. Bunking these will push them into the danger zone:\n"
                for sub in warning_subjects:
                    response_text += f"- **{sub.name}** ({sub.code or 'No Code'}): `{sub.percentage}%` (Only **{sub.safe_bunks}** safe bunks remaining)\n"
                response_text += "\n"
                
            response_text += "💡 *Recommendation*: Prioritize attending the next lectures in high-risk subjects. Do not bunk any classes in the warning zone."
            
        suggested_actions = ["Suggest a study plan", "How many classes should I attend this week?"]

    # 3. Bunk Tomorrow Query
    elif "bunk" in query_lower and "tomorrow" in query_lower:
        tomorrow_date = date.today() + timedelta(days=1)
        tomorrow_weekday = tomorrow_date.weekday()
        
        response_text = f"### 🔮 Bunk Simulation: Tomorrow ({tomorrow_date.strftime('%A, %b %d')})\n\n"
        
        if tomorrow_weekday > 5:
            response_text += "Tomorrow is Sunday! You have no classes scheduled. Bunking is naturally 100% safe! Enjoy your weekend! 🛌"
        else:
            # Get timetable slots for tomorrow
            slots = db.query(models.TimetableSlot).filter(
                models.TimetableSlot.user_id == user_id,
                models.TimetableSlot.day_of_week == tomorrow_weekday
            ).all()
            
            if not slots:
                response_text += "You have no scheduled classes in your timetable for tomorrow. Bunking is safe! 🎉"
            else:
                response_text += f"You have **{len(slots)}** classes scheduled tomorrow. Here is what happens if you bunk all of them:\n\n"
                
                # Subject-wise simulation
                can_bunk_all = True
                danger_subjects = []
                
                for slot in slots:
                    subj = db.query(models.Subject).filter(models.Subject.id == slot.subject_id).first()
                    if not subj:
                        continue
                    stats = crud.calculate_subject_stats(db, user_id, subj.id, user.target_attendance)
                    
                    # Simulation: Add 1 class holding present constant (meaning bunked)
                    sim_total = stats.total_classes + 1
                    sim_pct = (stats.present / sim_total) * 100.0 if sim_total > 0 else 100.0
                    
                    if sim_pct < user.target_attendance:
                        can_bunk_all = False
                        danger_subjects.append(f"**{subj.name}** (drops from `{stats.percentage}%` to `{sim_pct:.1f}%`) ❌")
                    else:
                        danger_subjects.append(f"**{subj.name}** (drops from `{stats.percentage}%` to `{sim_pct:.1f}%`) ✅")
                
                response_text += "#### Tomorrow's Subject Simulation:\n"
                for item in danger_subjects:
                    response_text += f"- {item}\n"
                
                response_text += "\n"
                if can_bunk_all:
                    response_text += "🟢 **Verdict**: Yes, you can safely bunk tomorrow! None of your subjects will fall below your target attendance limit.\n"
                else:
                    response_text += "🔴 **Verdict**: **Do not bunk tomorrow!** Bunking will push one or more subjects below your target attendance limit.\n"
                    
        suggested_actions = ["Which subject is risky?", "How many classes should I attend this week?"]

    # 4. General Bunk Subject Query
    elif "bunk" in query_lower:
        # Check if user mentioned a specific subject name
        found_sub = None
        for sub in summary.subjects_stats:
            if sub.name.lower() in query_lower or (sub.code and sub.code.lower() in query_lower):
                found_sub = sub
                break
                
        if found_sub:
            response_text = f"### 🧮 Bunk Analysis for **{found_sub.name}**\n\n"
            response_text += f"- **Current Attendance**: `{found_sub.percentage}%` ({found_sub.present}/{found_sub.total_classes} classes)\n"
            response_text += f"- **Target**: `{summary.target_attendance}%`\n"
            
            if found_sub.percentage >= user.target_attendance:
                response_text += f"- **Safe Bunks Remaining**: `{found_sub.safe_bunks}` classes ✅\n\n"
                if found_sub.safe_bunks > 0:
                    response_text += f"You can safely skip the next **{found_sub.safe_bunks}** classes of {found_sub.name}. Doing so will keep your attendance exactly at or above {user.target_attendance}%.\n"
                else:
                    response_text += "You are currently above your target, but you have **0 safe bunks**. Bunking even a single class will drop you into the warning or danger zone!\n"
            else:
                response_text += f"- **Safe Bunks Remaining**: `0` classes ❌\n"
                response_text += f"- **Recovery Needed**: You must attend **{found_sub.classes_needed}** consecutive classes to bring your attendance back to `{user.target_attendance}%`.\n\n"
                response_text += "🚫 **Bunking is strictly discouraged!** You are already in the danger zone for this subject."
        else:
            response_text = "### 🧮 Smart Bunk Calculator Summary\n\n"
            response_text += f"Your overall target is **{user.target_attendance}%**. Here is your current status:\n\n"
            for sub in summary.subjects_stats:
                if sub.percentage >= user.target_attendance:
                    status_text = f"✅ `{sub.safe_bunks}` safe bunks"
                else:
                    status_text = f"❌ Needs `{sub.classes_needed}` classes"
                response_text += f"- **{sub.name}**: `{sub.percentage}%` | {status_text}\n"
                
            response_text += f"\n**Overall Safe Bunks**: You can bunk `{summary.safe_bunks}` classes overall across your entire schedule.\n"
            
        suggested_actions = ["Can I bunk tomorrow?", "Which subject is risky?"]

    # 5. Goal Achievement Target Query
    elif any(k in query_lower for k in ["reach", "goal", "target", "get to", "achieve"]):
        # Try to parse a percentage number from query
        match = re.search(r"(\d+)(?:\s*%?)", query_lower)
        target_pct = float(match.group(1)) if match else user.target_attendance
        
        if target_pct > 100 or target_pct <= 0:
            target_pct = user.target_attendance
            
        t_val = target_pct / 100.0
        response_text = f"### 🎯 Attendance Goal Analysis: Reach **{target_pct}%**\n\n"
        
        if summary.total_classes == 0:
            response_text += "You haven't logged any classes yet! If you start attending, your attendance will immediately be 100%."
        else:
            overall_percentage = summary.overall_percentage
            
            if overall_percentage >= target_pct:
                # Calculate safe bunks for this target
                safe_b = int(math.floor((summary.present - t_val * summary.total_classes) / t_val))
                if safe_b < 0: safe_b = 0
                response_text += f"You are already at **{overall_percentage}%**, which is above your goal of **{target_pct}%**! 🎉\n\n"
                response_text += f"You can safely bunk up to **{safe_b}** classes overall before dropping below {target_pct}%.\n"
            else:
                # Calculate required classes
                req_classes = int(math.ceil((t_val * summary.total_classes - summary.present) / (1 - t_val)))
                response_text += f"Your current attendance is **{overall_percentage}%** ({summary.present}/{summary.total_classes}).\n"
                response_text += f"To reach your goal of **{target_pct}%**, you need to attend:\n\n"
                response_text += f"🔥 **{req_classes}** consecutive classes without bunking!\n\n"
                
                # Estimate date
                # Count scheduled classes per week
                weekly_slots = len(db.query(models.TimetableSlot).filter(models.TimetableSlot.user_id == user_id).all())
                if weekly_slots > 0:
                    weeks_needed = req_classes / weekly_slots
                    days_needed = math.ceil(weeks_needed * 7)
                    completion_date = date.today() + timedelta(days=days_needed)
                    response_text += f"📅 *Estimated Completion Date*: **{completion_date.strftime('%B %d, %Y')}** (assuming you attend all classes according to your timetable).\n"
                else:
                    response_text += "⚠️ *Note*: Define a timetable first to calculate your expected completion date."
                    
        suggested_actions = ["How many classes should I attend this week?", "Which subject is risky?"]

    # 6. Study Plan Suggestion
    elif any(k in query_lower for k in ["study", "plan", "advice", "suggest"]):
        risky_subjects = [s for s in summary.subjects_stats if s.percentage < summary.target_attendance]
        
        response_text = "### 📚 AI Personalized Study & Attendance Plan\n\n"
        response_text += "Based on your current attendance metrics, we have designed a weekly optimization routine:\n\n"
        
        if risky_subjects:
            response_text += "#### 🔴 Phase 1: Recovery Mode (Priority 1)\n"
            response_text += "Your primary goal is to stabilize your attendance in low-percentage subjects. Allocate extra study time for self-study in these courses, as missing classes might cause you to fall behind academically:\n"
            for sub in risky_subjects:
                response_text += f"- **{sub.name}** (Current: `{sub.percentage}%`): Allocate **3-4 hours of self-study** and **DO NOT** skip any lectures. You need `{sub.classes_needed}` consecutive classes.\n"
            response_text += "\n"
            
        response_text += "#### 🟢 Phase 2: Maintenance Mode (Priority 2)\n"
        safe_subjects = [s for s in summary.subjects_stats if s.percentage >= summary.target_attendance]
        if safe_subjects:
            response_text += "For subjects in the safe zone, you can maintain your current routine. If you need to make compromises to cover other subjects, these are your buffers:\n"
            for sub in safe_subjects:
                response_text += f"- **{sub.name}** (Current: `{sub.percentage}%`): You have `{sub.safe_bunks}` safe bunks. Use them only when absolutely necessary (exams preparation, illness).\n"
            response_text += "\n"
        else:
            response_text += "No subjects are currently in the safe zone. Focus entirely on attendance recovery.\n\n"
            
        response_text += "#### 📝 Academic Tips:\n"
        response_text += "1. **Sync Study with Logs**: Check your dashboard daily before logging off. Plan study sessions around subjects you have recently bunked to ensure you do not miss core curriculum items.\n"
        response_text += "2. **Preventive Study**: Attend theory classes and review the material *prior* to labs. Labs are heavily weighted and harder to recover attendance for.\n"
        
        suggested_actions = ["Give me today's attendance summary.", "Which subject is risky?"]
        
    # 7. Default fallback
    else:
        response_text = f"### 🤖 AttendAI Assistant\n\n"
        response_text += f"Hello! I am your AI Attendance Advisor. I can analyze your records, predict future outcomes, and guide you on attendance strategy.\n\n"
        response_text += "Here are some questions you can ask me:\n"
        response_text += "- **'Give me today's summary.'** - View timetable logs and status for today.\n"
        response_text += "- **'Can I bunk tomorrow?'** - Runs a simulation of tomorrow's schedule.\n"
        response_text += "- **'Which subject is risky?'** - Identifies subjects below or near your target.\n"
        response_text += "- **'Can I reach 80%?'** - Calculates classes needed to reach a custom goal.\n"
        response_text += "- **'Suggest a study plan'** - Tailors an academic/attendance study routine.\n\n"
        response_text += f"Current status: Overall **{summary.overall_percentage}%** vs. Target **{summary.target_attendance}%**."
        
        suggested_actions = ["Give me today's attendance summary.", "Can I bunk tomorrow?", "Which subject is risky?"]

    return {
        "response": response_text,
        "suggested_actions": suggested_actions
    }
