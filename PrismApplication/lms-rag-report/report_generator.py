"""
report_generator.py
────────────────────
The core AI feature: generates a complete, intelligent establishment report
using RAG (retrieves real data from ChromaDB) + Groq LLM (writes the report).

Supports:
  - Weekly report
  - Monthly report
  - Full establishment overview
  - Department-level report
  - Teacher workload report
  - Student assignment status report
"""

from datetime import datetime, timedelta
from sqlalchemy import create_engine, text
from rag_engine import retrieve, build_context_block
from groq_client import groq
from config import DB_URL

engine = create_engine(DB_URL)


# ────────────────────────────────────────────────────────
# RAW STATS — pulled directly from MySQL for accuracy
# ────────────────────────────────────────────────────────

def _get_establishment_stats(establishment_id: int) -> dict:
    """Fetch precise numbers from MySQL for the report header."""
    with engine.connect() as conn:

        # Basic counts
        counts = conn.execute(text("""
            SELECT
                (SELECT COUNT(*) FROM departments d
                 WHERE d.establishment_id = :eid) AS dept_count,
                (SELECT COUNT(*) FROM rooms r
                 WHERE r.establishment_id = :eid) AS room_count,
                (SELECT COUNT(*) FROM rooms r
                 WHERE r.establishment_id = :eid AND r.is_available = 1) AS avail_rooms,
                (SELECT COUNT(*) FROM classes sc
                 JOIN departments d ON d.id = sc.department_id
                 WHERE d.establishment_id = :eid AND sc.is_active = 1) AS active_classes,
                (SELECT COUNT(*) FROM mock_students ms
                 WHERE ms.establishment_id = :eid) AS total_students,
                (SELECT COUNT(*) FROM mock_students ms
                 WHERE ms.establishment_id = :eid AND ms.class_id IS NULL) AS unassigned_students
        """), {"eid": establishment_id}).fetchone()

        # Timetable stats
        timetable = conn.execute(text("""
            SELECT
                COUNT(DISTINCT ts.id)           AS total_slots,
                COUNT(DISTINCT ts.teacher_id)   AS active_teachers,
                COUNT(DISTINCT ts.course_id)    AS total_courses,
                COUNT(DISTINCT ts.room_id)      AS rooms_used,
                SUM(CASE WHEN ts.session_category = 'RATTRAPAGE' THEN 1 ELSE 0 END) AS rattrapage_count,
                SUM(CASE WHEN ts.session_category = 'EXAM'       THEN 1 ELSE 0 END) AS exam_count
            FROM timetable_slots ts
            JOIN timetables t  ON t.id  = ts.timetable_id
            JOIN classes sc    ON sc.id = t.class_id
            JOIN departments d ON d.id  = sc.department_id
            WHERE d.establishment_id = :eid
        """), {"eid": establishment_id}).fetchone()

        # Top loaded teacher
        top_teacher = conn.execute(text("""
            SELECT ts.teacher_id, COUNT(*) AS session_count
            FROM timetable_slots ts
            JOIN timetables t  ON t.id  = ts.timetable_id
            JOIN classes sc    ON sc.id = t.class_id
            JOIN departments d ON d.id  = sc.department_id
            WHERE d.establishment_id = :eid
            GROUP BY ts.teacher_id
            ORDER BY session_count DESC
            LIMIT 1
        """), {"eid": establishment_id}).fetchone()

        # Classes fill rate
        fill = conn.execute(text("""
            SELECT
                AVG(sc.current_students * 100.0 / NULLIF(sc.max_students, 0)) AS avg_fill,
                MIN(sc.current_students * 100.0 / NULLIF(sc.max_students, 0)) AS min_fill,
                MAX(sc.current_students * 100.0 / NULLIF(sc.max_students, 0)) AS max_fill
            FROM classes sc
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :eid AND sc.is_active = 1
        """), {"eid": establishment_id}).fetchone()

        # Rooms with most bookings
        busy_rooms = conn.execute(text("""
            SELECT r.name, COUNT(*) AS booking_count
            FROM timetable_slots ts
            JOIN rooms r ON r.id = ts.room_id
            JOIN timetables t ON t.id = ts.timetable_id
            JOIN classes sc ON sc.id = t.class_id
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :eid
            GROUP BY r.id, r.name
            ORDER BY booking_count DESC
            LIMIT 3
        """), {"eid": establishment_id}).fetchall()

        # Per-department breakdown
        dept_breakdown = conn.execute(text("""
            SELECT
                d.name AS dept_name,
                COUNT(DISTINCT sc.id)  AS class_count,
                COUNT(DISTINCT ms.id)  AS student_count,
                COUNT(DISTINCT ts.id)  AS slot_count
            FROM departments d
            LEFT JOIN classes sc ON sc.department_id = d.id AND sc.is_active = 1
            LEFT JOIN mock_students ms ON ms.department_id = d.id
            LEFT JOIN timetables tt ON tt.class_id = sc.id
            LEFT JOIN timetable_slots ts ON ts.timetable_id = tt.id
            WHERE d.establishment_id = :eid
            GROUP BY d.id, d.name
        """), {"eid": establishment_id}).fetchall()

    return {
        "counts": counts,
        "timetable": timetable,
        "top_teacher": top_teacher,
        "fill": fill,
        "busy_rooms": busy_rooms,
        "dept_breakdown": dept_breakdown,
    }


def _get_establishment_name(establishment_id: int) -> str:
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT name FROM establishments WHERE id = :eid"),
            {"eid": establishment_id}
        ).fetchone()
    return row.name if row else f"Establishment {establishment_id}"


# ────────────────────────────────────────────────────────
# REPORT BUILDERS
# ────────────────────────────────────────────────────────

def _build_stats_summary(stats: dict, estab_name: str) -> str:
    """Convert raw stats into a clean text block for the LLM context."""
    c  = stats["counts"]
    t  = stats["timetable"]
    f  = stats["fill"]
    tt = stats["top_teacher"]

    rooms_text = ", ".join(
        f"'{r.name}' ({r.booking_count} sessions)"
        for r in stats["busy_rooms"]
    ) or "none"

    dept_text = "\n".join(
        f"  - {d.dept_name}: {d.class_count} classes, "
        f"{d.student_count} students, {d.slot_count} sessions"
        for d in stats["dept_breakdown"]
    ) or "  - No departments found"

    return f"""
ESTABLISHMENT: {estab_name}
Generated on: {datetime.now().strftime('%Y-%m-%d %H:%M')}

── GENERAL METRICS ──────────────────────────────────────
Departments:        {c.dept_count or 0}
Total rooms:        {c.room_count or 0} ({c.avail_rooms or 0} available)
Active classes:     {c.active_classes or 0}
Total students:     {c.total_students or 0}
Unassigned students:{c.unassigned_students or 0}

── TIMETABLE METRICS ────────────────────────────────────
Total sessions scheduled:  {t.total_slots or 0}
Active teachers:           {t.active_teachers or 0}
Courses being taught:      {t.total_courses or 0}
Rooms in use:              {t.rooms_used or 0}
Rattrapage sessions:       {t.rattrapage_count or 0}
Exam sessions:             {t.exam_count or 0}

── CLASS OCCUPANCY ──────────────────────────────────────
Average fill rate: {round(f.avg_fill or 0, 1)}%
Min fill rate:     {round(f.min_fill or 0, 1)}%
Max fill rate:     {round(f.max_fill or 0, 1)}%

── ROOM USAGE ───────────────────────────────────────────
Most booked rooms: {rooms_text}

── MOST LOADED TEACHER ──────────────────────────────────
Teacher ID {tt.teacher_id if tt else 'N/A'} with {tt.session_count if tt else 0} sessions

── DEPARTMENT BREAKDOWN ─────────────────────────────────
{dept_text}
""".strip()


REPORT_SYSTEM_PROMPT = """You are an expert academic analyst and report writer for an LMS (Learning Management System).
You will receive a structured summary of real data from a school/university establishment and you must write a professional, insightful report.

Your report must:
1. Have clear sections with headers
2. Highlight key findings and anomalies
3. Include specific numbers from the data
4. Provide actionable recommendations
5. Be written in a professional but readable tone
6. Flag any concerning metrics (e.g. very low fill rates, overloaded teachers, many unassigned students)
7. Respond in the same language as the request (French or English)

Do NOT invent numbers. Use only the data provided."""


def generate_full_report(
    establishment_id: int,
    language: str = "English",
    report_type: str = "full",
) -> dict:
    """
    Generate a complete AI-written establishment report.

    report_type: 'full' | 'weekly' | 'monthly' | 'timetable' | 'students' | 'rooms'
    """
    estab_name = _get_establishment_name(establishment_id)
    stats      = _get_establishment_stats(establishment_id)
    stats_text = _build_stats_summary(stats, estab_name)

    # Also pull semantic context from ChromaDB for richer insights
    rag_doc_limits = {
        "full": 8,
        "weekly": 6,
        "monthly": 6,
        "timetable": 8,
        "students": 8,
        "rooms": 6,
    }

    rag_docs = retrieve(
        query=f"establishment overview departments classes students rooms timetable {estab_name}",
        n_results=rag_doc_limits.get(report_type, 6),
        where={"establishment_id": str(establishment_id)},
    )
    rag_context = build_context_block(rag_docs, max_chars=6000)

    # Build the specific report prompt based on type
    report_prompts = {
        "full": f"""Write a comprehensive establishment report for '{estab_name}'.
Include: Executive Summary, General Overview, Timetable Analysis, Student Status, Room Utilization, Department Performance, Recommendations.
Language: {language}""",

        "weekly": f"""Write a weekly operational report for '{estab_name}'.
Focus on: this week's scheduled sessions, teacher load, any rattrapage or exam sessions, room usage.
Keep it concise and action-oriented.
Language: {language}""",

        "monthly": f"""Write a monthly performance report for '{estab_name}'.
Include: monthly highlights, class fill rates trend, teacher workload summary, student assignment status, key issues to address.
Language: {language}""",

        "timetable": f"""Write a timetable analysis report for '{estab_name}'.
Focus on: session distribution, teacher load balance, room utilization, scheduling conflicts or gaps, rattrapage sessions.
Language: {language}""",

        "students": f"""Write a student enrollment and assignment report for '{estab_name}'.
Focus on: total students, assignment rates per department, unassigned students, class fill rates, recommendations.
Language: {language}""",

        "rooms": f"""Write a room utilization report for '{estab_name}'.
Focus on: room usage rates, most/least used rooms, availability, capacity vs actual usage, recommendations.
Language: {language}""",
    }

    prompt_instruction = report_prompts.get(report_type, report_prompts["full"])

    user_message = f"""=== REAL-TIME ESTABLISHMENT DATA ===
{stats_text}

=== ADDITIONAL CONTEXT FROM DATABASE ===
{rag_context}
=== END DATA ===

{prompt_instruction}"""

    report_text = groq.generate(
        system_prompt=REPORT_SYSTEM_PROMPT,
        user_message=user_message,
        temperature=0.4,
        max_tokens=1800,
    )

    return {
        "establishment_id": establishment_id,
        "establishment_name": estab_name,
        "report_type": report_type,
        "language": language,
        "generated_at": datetime.now().isoformat(),
        "report": report_text,
        "raw_stats": {
            "departments":         int(stats["counts"].dept_count or 0),
            "rooms":               int(stats["counts"].room_count or 0),
            "active_classes":      int(stats["counts"].active_classes or 0),
            "total_students":      int(stats["counts"].total_students or 0),
            "unassigned_students": int(stats["counts"].unassigned_students or 0),
            "total_sessions":      int(stats["timetable"].total_slots or 0),
            "active_teachers":     int(stats["timetable"].active_teachers or 0),
            "avg_fill_rate":       round(float(stats["fill"].avg_fill or 0), 1),
        }
    }


def generate_department_report(
    establishment_id: int,
    department_name: str,
    language: str = "English",
) -> dict:
    """Generate a focused report for one department."""
    estab_name = _get_establishment_name(establishment_id)

    rag_docs = retrieve(
        query=f"department {department_name} classes students sessions",
        n_results=15,
        where={"establishment_id": str(establishment_id)},
    )
    context = build_context_block(rag_docs, max_chars=5000, max_docs=10)

    user_message = f"""=== DATABASE CONTEXT ===
{context}
=== END CONTEXT ===

Write a detailed report for the '{department_name}' department of '{estab_name}'.
Include: classes list, student counts, fill rates, timetable coverage, any issues.
Language: {language}"""

    report_text = groq.generate(
        system_prompt=REPORT_SYSTEM_PROMPT,
        user_message=user_message,
        temperature=0.4,
        max_tokens=1500,
    )

    return {
        "establishment_id": establishment_id,
        "establishment_name": estab_name,
        "department": department_name,
        "report_type": "department",
        "language": language,
        "generated_at": datetime.now().isoformat(),
        "report": report_text,
    }


def generate_teacher_report(
    teacher_id: int,
    language: str = "English",
) -> dict:
    """Generate a personal workload report for a teacher."""
    rag_docs = retrieve(
        query=f"teacher {teacher_id} sessions cours classes students",
        n_results=12,
        where={"teacher_id": str(teacher_id)},
    )
    context = build_context_block(rag_docs, max_chars=4500, max_docs=8)

    user_message = f"""=== DATABASE CONTEXT ===
{context}
=== END CONTEXT ===

Write a professional workload report for Teacher ID {teacher_id}.
Include: cours taught, classes, total sessions, schedule distribution, student count, any overload indicators.
Language: {language}"""

    report_text = groq.generate(
        system_prompt=REPORT_SYSTEM_PROMPT,
        user_message=user_message,
        temperature=0.4,
        max_tokens=1200,
    )

    return {
        "teacher_id": teacher_id,
        "report_type": "teacher",
        "language": language,
        "generated_at": datetime.now().isoformat(),
        "report": report_text,
    }
