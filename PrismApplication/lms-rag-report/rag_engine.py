"""
rag_engine.py
-------------
Core RAG retrieval engine.
1. Embed the user question locally (sentence-transformers, free, offline)
2. Query ChromaDB for the most relevant documents
3. Build a rich prompt with the context
4. Call Groq for the final answer
"""

import re
from datetime import date, timedelta
from sqlalchemy import create_engine, text
from sentence_transformers import SentenceTransformer

from config import EMBEDDING_MODEL, DB_URL
from groq_client import groq
import vector_store

embedder = SentenceTransformer(EMBEDDING_MODEL)
engine = create_engine(DB_URL)

SYSTEM_PROMPT = """You are an intelligent AI assistant for an LMS (Learning Management System) called LMS Etablissement.
You have access to real-time data about timetable sessions, teachers, students, rooms, classes, departments, establishments, and academic calendar periods.

Rules:
- Answer ONLY based on the context provided. Never invent data.
- Be concise, clear, and helpful.
- If the context is insufficient, say: "I don't have enough data to answer this precisely."
- Respond in the same language as the question (French or English).
- When numbers are mentioned, be precise. Do not round unless asked.
- For report generation, structure the response with clear sections."""

STUDENT_ADVISOR_PROMPT = """You are the personal AI advisor for one LMS student.
You must answer using only the retrieved data for that student's class and student profile.

Rules:
- Treat the student as asking about their own timetable, teachers, class sessions, and academic schedule.
- If the data only contains courseModel IDs or teacher IDs, say so clearly instead of inventing names.
- Be concise, practical, and student-friendly.
- If the context is insufficient, say: "I don't have enough data to answer this precisely."
- Respond in the same language as the question (French or English)."""

ESTABLISHMENT_ADVISOR_PROMPT = """You are the AI advisor for one LMS establishment.
You must answer using only the structured SQL context and retrieved documents provided for that establishment.

Rules:
- Answer only from the provided establishment context. Never invent data.
- Prefer exact names, counts, dates, and IDs when present.
- If data is partial, say clearly what is known and what is missing.
- For timetable questions, pay attention to exact dates and date ranges in the context.
- Be concise, practical, and helpful.
- If the context is insufficient, say: "I don't have enough data to answer this precisely."
- Respond in the same language as the question (French or English)."""

TEACHER_ADVISOR_PROMPT = """You are the personal AI advisor for one LMS teacher.
You must answer using only the structured SQL context and retrieved documents provided for that teacher.

Rules:
- Treat the teacher as asking about their own sessions, classes, rooms, cours, and workload.
- Prefer exact names, dates, times, rooms, and class names when present.
- If data is partial, clearly say what is known and what is missing.
- Be concise, practical, and helpful.
- If the context is insufficient, say: "I don't have enough data to answer this precisely."
- Respond in the same language as the question (French or English)."""


def retrieve(
    query: str,
    n_results: int = 10,
    where: dict = None,
) -> list[dict]:
    """
    Retrieve the most relevant documents from the local vector store.
    Optionally filter by metadata.
    """
    total = vector_store.count()
    if total == 0:
        return []

    query_vec = embedder.encode([query]).tolist()[0]
    return vector_store.query(
        query_vec,
        n_results=min(n_results, total),
        where=_normalize_where(where) if where else None,
    )


def _normalize_where(where: dict) -> dict:
    if len(where) <= 1:
        return where
    return {
        "$and": [{key: value} for key, value in where.items()]
    }


def build_context_block(
    docs: list[dict],
    max_chars: int | None = None,
    max_docs: int | None = None,
) -> str:
    if not docs:
        return "No relevant data found in the database."

    lines = []
    for i, doc in enumerate(docs[:max_docs] if max_docs else docs, 1):
        lines.append(f"[{i}] {doc['text']}")

    context = "\n\n".join(lines)
    if max_chars and len(context) > max_chars:
        return context[: max_chars - 16].rstrip() + "\n\n[truncated]"
    return context


def ask(
    question: str,
    where: dict = None,
    n_results: int = 10,
    temperature: float = 0.3,
    system_prompt: str = SYSTEM_PROMPT,
) -> dict:
    """
    Full RAG pipeline:
      question -> embed -> ChromaDB retrieval -> prompt -> Groq -> answer
    """
    docs = retrieve(question, n_results=n_results, where=where)
    context = build_context_block(docs)

    user_message = f"""=== LMS DATABASE CONTEXT ===
{context}
=== END CONTEXT ===

{question}"""

    answer = groq.generate(
        system_prompt=system_prompt,
        user_message=user_message,
        temperature=temperature,
        max_tokens=2048,
    )

    return {
        "answer": answer,
        "sources_count": len(docs),
        "top_sources": [
            {
                "text": doc["text"][:150] + "...",
                "type": doc["metadata"].get("type", "unknown"),
                "score": doc["relevance_score"],
            }
            for doc in docs[:3]
        ],
    }


def ask_for_establishment(question: str, establishment_id: int) -> dict:
    structured_answer = _answer_establishment_structured_question(
        question, establishment_id
    )
    if structured_answer is not None:
        return {
            "establishment_id": establishment_id,
            "advisor_scope": "establishment_structured_sql",
            "answer": structured_answer,
            "sources_count": 0,
            "top_sources": [],
        }

    docs = retrieve(
        question,
        where={"establishment_id": str(establishment_id)},
        n_results=18,
    )
    context = build_context_block(docs, max_chars=7000)
    snapshot = _build_establishment_snapshot(establishment_id)

    user_message = f"""=== LMS ESTABLISHMENT SQL SNAPSHOT ===
{snapshot}
=== END SQL SNAPSHOT ===

=== LMS ESTABLISHMENT RAG CONTEXT ===
{context}
=== END RAG CONTEXT ===

Establishment question: {question}"""

    answer = groq.generate(
        system_prompt=ESTABLISHMENT_ADVISOR_PROMPT,
        user_message=user_message,
        temperature=0.2,
        max_tokens=1400,
    )

    return {
        "establishment_id": establishment_id,
        "advisor_scope": "establishment_hybrid_sql_rag",
        "answer": answer,
        "sources_count": len(docs),
        "top_sources": [
            {
                "text": doc["text"][:150] + "...",
                "type": doc["metadata"].get("type", "unknown"),
                "score": doc["relevance_score"],
            }
            for doc in docs[:3]
        ],
    }


def ask_for_teacher(question: str, teacher_id: int) -> dict:
    teacher = _get_teacher_profile(teacher_id)
    structured_answer = _answer_teacher_structured_question(teacher, question)
    if structured_answer is not None:
        return {
            "teacher_id": teacher["teacher_id"],
            "teacher_name": teacher["full_name"],
            "establishment_id": teacher["establishment_id"],
            "establishment_name": teacher["establishment_name"],
            "advisor_scope": "teacher_structured_sql",
            "answer": structured_answer,
            "sources_count": 0,
            "top_sources": [],
        }

    docs = retrieve(
        question,
        where={
            "teacher_id": str(teacher_id),
            "establishment_id": str(teacher["establishment_id"]),
        },
        n_results=16,
    )
    context = build_context_block(docs, max_chars=6000)
    snapshot = _build_teacher_snapshot(teacher)

    user_message = f"""=== LMS TEACHER SQL SNAPSHOT ===
{snapshot}
=== END SQL SNAPSHOT ===

=== LMS TEACHER RAG CONTEXT ===
{context}
=== END RAG CONTEXT ===

Teacher question: {question}"""

    answer = groq.generate(
        system_prompt=TEACHER_ADVISOR_PROMPT,
        user_message=user_message,
        temperature=0.2,
        max_tokens=1400,
    )

    return {
        "teacher_id": teacher["teacher_id"],
        "teacher_name": teacher["full_name"],
        "establishment_id": teacher["establishment_id"],
        "establishment_name": teacher["establishment_name"],
        "advisor_scope": "teacher_hybrid_sql_rag",
        "answer": answer,
        "sources_count": len(docs),
        "top_sources": [
            {
                "text": doc["text"][:150] + "...",
                "type": doc["metadata"].get("type", "unknown"),
                "score": doc["relevance_score"],
            }
            for doc in docs[:3]
        ],
    }


def ask_for_class(question: str, class_name: str) -> dict:
    return ask(
        question,
        where={"class_name": class_name},
        n_results=10,
    )


def ask_for_level(question: str, level: str) -> dict:
    return ask(
        question,
        where={"level": level},
        n_results=10,
    )


def _get_student_profile(student_id: int) -> dict:
    with engine.connect() as conn:
        row = conn.execute(text("""
            SELECT
                u.id,
                u.prenom,
                u.nom,
                u.email,
                u.level,
                u.class_id,
                sc.name AS class_name,
                e.id AS establishment_id,
                e.name AS establishment_name
            FROM utilisateur u
            LEFT JOIN classes sc ON sc.id = u.class_id
            LEFT JOIN establishments e ON e.id = u.establishment_id
            WHERE u.id = :student_id
              AND u.role = 'ETUDIANT'
        """), {"student_id": student_id}).fetchone()

    if not row:
        raise ValueError(f"Student {student_id} was not found.")

    if not row.class_name:
        raise ValueError(f"Student {student_id} is not assigned to a class.")

    return {
        "student_id": row.id,
        "full_name": f"{row.prenom} {row.nom}".strip(),
        "email": row.email,
        "level": row.level,
        "class_id": row.class_id,
        "class_name": row.class_name,
        "establishment_id": row.establishment_id,
        "establishment_name": row.establishment_name,
    }


def _get_teacher_profile(teacher_id: int) -> dict:
    with engine.connect() as conn:
        row = conn.execute(text("""
            SELECT
                u.id,
                u.prenom,
                u.nom,
                u.email,
                u.level,
                e.id AS establishment_id,
                e.name AS establishment_name,
                d.name AS department_name
            FROM utilisateur u
            LEFT JOIN establishments e ON e.id = u.establishment_id
            LEFT JOIN departments d ON d.id = u.department_id
            WHERE u.id = :teacher_id
              AND u.role = 'ENSEIGNANT'
        """), {"teacher_id": teacher_id}).fetchone()

    if not row:
        raise ValueError(f"Teacher {teacher_id} was not found.")

    return {
        "teacher_id": row.id,
        "full_name": f"{row.prenom} {row.nom}".strip(),
        "email": row.email,
        "level": row.level,
        "department_name": row.department_name,
        "establishment_id": row.establishment_id,
        "establishment_name": row.establishment_name,
    }


def _get_teacher_sessions_between(
    teacher_id: int,
    start_date: date,
    end_date: date,
) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT
                ts.slot_date,
                ts.day_of_week,
                ts.start_time,
                ts.end_time,
                ts.course_id,
                c.name AS course_name,
                ts.teacher_id,
                CONCAT(u.prenom, ' ', u.nom) AS teacher_name,
                ts.session_category,
                r.name AS room_name,
                sc.name AS class_name
            FROM timetable_slots ts
            JOIN timetables t ON t.id = ts.timetable_id
            JOIN classes sc ON sc.id = t.class_id
            JOIN rooms r ON r.id = ts.room_id
            LEFT JOIN courses c ON c.id = ts.course_id
            LEFT JOIN utilisateur u ON u.id = ts.teacher_id
            WHERE ts.teacher_id = :teacher_id
              AND ts.slot_date BETWEEN :start_date AND :end_date
            ORDER BY ts.slot_date, ts.start_time
        """), {
            "teacher_id": teacher_id,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        }).fetchall()


def _get_teacher_courses(teacher_id: int) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT DISTINCT c.id, c.name
            FROM teacher_courses tc
            JOIN courses c ON c.id = tc.course_id
            WHERE tc.teacher_id = :teacher_id
            ORDER BY c.name
        """), {"teacher_id": teacher_id}).fetchall()


def _build_teacher_snapshot(teacher: dict) -> str:
    today = date.today()
    next_monday, next_sunday = _next_week_range(today)
    sessions = _get_teacher_sessions_between(
        teacher["teacher_id"],
        next_monday,
        next_sunday,
    )
    cours = _get_teacher_courses(teacher["teacher_id"])

    class_names = sorted({row.class_name for row in sessions if getattr(row, "class_name", None)})
    room_names = sorted({row.room_name for row in sessions if getattr(row, "room_name", None)})

    course_lines = "\n".join(f"- {row.name} [courseModel ID {row.id}]" for row in cours) or "- none"
    class_lines = "\n".join(f"- {name}" for name in class_names) or "- none"
    room_lines = "\n".join(f"- {name}" for name in room_names) or "- none"

    return f"""Teacher: {teacher['full_name']} (ID {teacher['teacher_id']})
Email: {teacher['email']}
Department: {teacher['department_name'] or '-'}
Establishment: {teacher['establishment_name']} (ID {teacher['establishment_id']})
Today: {today.isoformat()}
Next week range: {next_monday.isoformat()} to {next_sunday.isoformat()}

Weekly metrics:
- Sessions next week: {len(sessions)}
- Distinct classes next week: {len(class_names)}
- Distinct rooms next week: {len(room_names)}
- Assigned cours: {len(cours)}

Courses:
{course_lines}

Classes this week:
{class_lines}

Rooms this week:
{room_lines}"""


def _answer_teacher_structured_question(teacher: dict, question: str) -> str | None:
    today = date.today()
    teacher_id = teacher["teacher_id"]

    if _looks_like_tomorrow_question(question):
        tomorrow = today + timedelta(days=1)
        sessions = _get_teacher_sessions_between(teacher_id, tomorrow, tomorrow)
        if not sessions:
            return f"You have no scheduled sessions on {tomorrow.isoformat()}."
        lines = "\n".join(
            f"- {row.start_time}-{row.end_time}: {row.course_name or f'Course {row.course_id}'} "
            f"for class {row.class_name} in room {row.room_name}"
            f"{f' [{row.session_category}]' if row.session_category and row.session_category != 'NORMAL' else ''}"
            for row in sessions
        )
        return f"Your sessions for {tomorrow.isoformat()} are:\n{lines}"

    if _looks_like_next_week_question(question):
        next_monday, next_sunday = _next_week_range(today)
        sessions = _get_teacher_sessions_between(teacher_id, next_monday, next_sunday)

        if _looks_like_classes_question(question):
            class_names = sorted({row.class_name for row in sessions if row.class_name})
            if not class_names:
                return (
                    f"You are not assigned to any classes next week "
                    f"({next_monday.isoformat()} to {next_sunday.isoformat()})."
                )
            lines = "\n".join(f"- {name}" for name in class_names)
            return (
                f"Classes you teach next week "
                f"({next_monday.isoformat()} to {next_sunday.isoformat()}):\n{lines}"
            )

        if _looks_like_workload_question(question):
            if not sessions:
                return (
                    f"You have no scheduled sessions next week "
                    f"({next_monday.isoformat()} to {next_sunday.isoformat()})."
                )
            return (
                f"You have {len(sessions)} scheduled session(s) next week "
                f"({next_monday.isoformat()} to {next_sunday.isoformat()})."
            )

    if _looks_like_room_question(question) and _looks_like_tomorrow_question(question):
        tomorrow = today + timedelta(days=1)
        sessions = _get_teacher_sessions_between(teacher_id, tomorrow, tomorrow)
        if not sessions:
            return f"You have no scheduled sessions on {tomorrow.isoformat()}."
        lines = "\n".join(
            f"- {row.start_time}-{row.end_time}: room {row.room_name} for class {row.class_name}"
            for row in sessions
        )
        return f"Rooms for your sessions on {tomorrow.isoformat()}:\n{lines}"

    if _looks_like_classes_question(question) and not _looks_like_next_week_question(question):
        next_monday, next_sunday = _next_week_range(today)
        sessions = _get_teacher_sessions_between(teacher_id, next_monday, next_sunday)
        class_names = sorted({row.class_name for row in sessions if row.class_name})
        if class_names:
            lines = "\n".join(f"- {name}" for name in class_names)
            return f"Classes you are teaching:\n{lines}"

    return None


def _format_session_line(row) -> str:
    course_label = row.course_name if getattr(row, "course_name", None) else f"Course {row.course_id}"
    teacher_label = row.teacher_name if getattr(row, "teacher_name", None) else f"Teacher {row.teacher_id}"
    return (
        f"- {row.slot_date} ({row.day_of_week}) {row.start_time}-{row.end_time}: "
        f"{course_label} with {teacher_label} in room {row.room_name}"
        f"{f' [{row.session_category}]' if row.session_category and row.session_category != 'NORMAL' else ''}"
    )


def _looks_like_tomorrow_question(question: str) -> bool:
    lowered = question.lower()
    return "tomorrow" in lowered or "demain" in lowered


def _looks_like_next_week_question(question: str) -> bool:
    lowered = question.lower()
    return "next week" in lowered or "semaine prochaine" in lowered


def _looks_like_this_week_question(question: str) -> bool:
    lowered = question.lower()
    return "this week" in lowered or "cette semaine" in lowered


def _looks_like_rattrapage_question(question: str) -> bool:
    lowered = question.lower()
    return "rattrapage" in lowered or "catch-up" in lowered or "make-up" in lowered


def _looks_like_teacher_question(question: str) -> bool:
    lowered = question.lower()
    return (
        "who teaches" in lowered
        or "who is teaching" in lowered
        or "my teachers" in lowered
        or "teacher" in lowered
        or "prof" in lowered
    )


def _looks_like_list_teachers_question(question: str) -> bool:
    lowered = question.lower()
    return (
        "all the teachers" in lowered
        or "list teachers" in lowered
        or "name all the teachers" in lowered
        or "teachers in this establishment" in lowered
        or "teachers in the establishment" in lowered
        or "enseignants" in lowered
        or "professeurs" in lowered
    )


def _looks_like_empty_timetable_question(question: str) -> bool:
    lowered = question.lower()
    return (
        ("empty timetable" in lowered or "empty schedule" in lowered)
        and _looks_like_next_week_question(question)
    ) or (
        "emploi vide" in lowered
        or "emploi du temps vide" in lowered
        or "aucun cours" in lowered
    ) and _looks_like_next_week_question(question)


def _looks_like_absent_students_today_question(question: str) -> bool:
    lowered = question.lower()
    return (
        ("absent" in lowered and "student" in lowered and "today" in lowered)
        or ("absent students" in lowered and "today" in lowered)
        or ("absence" in lowered and "today" in lowered)
        or ("étudiants absents" in lowered and "aujourd" in lowered)
        or ("absents aujourd" in lowered)
    )


def _extract_course_id(question: str) -> int | None:
    match = re.search(r"\bcourse\s+(\d+)\b", question.lower())
    if match:
        return int(match.group(1))
    return None


def _looks_like_classes_question(question: str) -> bool:
    lowered = question.lower()
    return (
        "what classes" in lowered
        or "which classes" in lowered
        or "class i" in lowered
        or "classes i" in lowered
        or "teach this week" in lowered
        or "teaching this week" in lowered
        or "mes classes" in lowered
    )


def _looks_like_room_question(question: str) -> bool:
    lowered = question.lower()
    return "which room" in lowered or "what room" in lowered or "room" in lowered or "salle" in lowered


def _looks_like_workload_question(question: str) -> bool:
    lowered = question.lower()
    return "workload" in lowered or "charge" in lowered or "how many sessions" in lowered


def _looks_like_absence_count_question(question: str) -> bool:
    lowered = question.lower()
    return (
        ("how many" in lowered and ("absence" in lowered or "absences" in lowered))
        or ("combien" in lowered and "absence" in lowered)
        or "my absences" in lowered
        or "mes absences" in lowered
    )


def _next_week_range(today: date) -> tuple[date, date]:
    days_until_next_monday = 7 - today.weekday()
    next_monday = today + timedelta(days=days_until_next_monday)
    next_sunday = next_monday + timedelta(days=6)
    return next_monday, next_sunday


def _get_establishment_name(establishment_id: int) -> str:
    with engine.connect() as conn:
        row = conn.execute(text("""
            SELECT name
            FROM establishments
            WHERE id = :establishment_id
        """), {"establishment_id": establishment_id}).fetchone()
    return row.name if row else f"Establishment {establishment_id}"


def _build_establishment_snapshot(establishment_id: int) -> str:
    with engine.connect() as conn:
        counts = conn.execute(text("""
            SELECT
                (SELECT COUNT(*) FROM departments d
                 WHERE d.establishment_id = :eid) AS department_count,
                (SELECT COUNT(*) FROM rooms r
                 WHERE r.establishment_id = :eid) AS room_count,
                (SELECT COUNT(*) FROM rooms r
                 WHERE r.establishment_id = :eid AND r.is_available = 1) AS available_room_count,
                (SELECT COUNT(*) FROM classes sc
                 JOIN departments d ON d.id = sc.department_id
                 WHERE d.establishment_id = :eid AND sc.is_active = 1) AS active_class_count,
                (SELECT COUNT(*) FROM utilisateur u
                 WHERE u.establishment_id = :eid AND u.role = 'ENSEIGNANT') AS teacher_count,
                (SELECT COUNT(*) FROM utilisateur u
                 WHERE u.establishment_id = :eid AND u.role = 'ETUDIANT') AS student_count,
                (SELECT COUNT(*) FROM utilisateur u
                 WHERE u.establishment_id = :eid AND u.role = 'ETUDIANT' AND u.class_id IS NULL) AS unassigned_student_count
        """), {"eid": establishment_id}).fetchone()

        departments = conn.execute(text("""
            SELECT d.name, d.code
            FROM departments d
            WHERE d.establishment_id = :eid
            ORDER BY d.name
            LIMIT 20
        """), {"eid": establishment_id}).fetchall()

        classes = conn.execute(text("""
            SELECT sc.id, sc.name, sc.level, sc.current_students, sc.max_students
            FROM classes sc
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :eid AND sc.is_active = 1
            ORDER BY sc.level, sc.name
            LIMIT 40
        """), {"eid": establishment_id}).fetchall()

        teachers = conn.execute(text("""
            SELECT u.id, u.prenom, u.nom, u.email
            FROM utilisateur u
            WHERE u.establishment_id = :eid
              AND u.role = 'ENSEIGNANT'
            ORDER BY u.prenom, u.nom
            LIMIT 40
        """), {"eid": establishment_id}).fetchall()

        rooms = conn.execute(text("""
            SELECT r.name, r.type, r.capacity, r.is_available
            FROM rooms r
            WHERE r.establishment_id = :eid
            ORDER BY r.name
            LIMIT 30
        """), {"eid": establishment_id}).fetchall()

        cours = conn.execute(text("""
            SELECT c.id, c.name, COUNT(*) AS session_count
            FROM timetable_slots ts
            JOIN timetables t ON t.id = ts.timetable_id
            JOIN classes sc ON sc.id = t.class_id
            JOIN departments d ON d.id = sc.department_id
            JOIN courses c ON c.id = ts.course_id
            WHERE d.establishment_id = :eid
            GROUP BY c.id, c.name
            ORDER BY session_count DESC, c.name
            LIMIT 30
        """), {"eid": establishment_id}).fetchall()

        today = date.today()
        next_monday, next_sunday = _next_week_range(today)
        next_week_slots = conn.execute(text("""
            SELECT COUNT(*) AS slot_count
            FROM timetable_slots ts
            JOIN timetables t ON t.id = ts.timetable_id
            JOIN classes sc ON sc.id = t.class_id
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :eid
              AND ts.slot_date BETWEEN :start_date AND :end_date
        """), {
            "eid": establishment_id,
            "start_date": next_monday.isoformat(),
            "end_date": next_sunday.isoformat(),
        }).fetchone()

        today_absences = conn.execute(text("""
            SELECT COUNT(DISTINCT a.student_id) AS absent_student_count
            FROM attendance a
            JOIN classes sc ON sc.id = a.class_id
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :eid
              AND a.attendance_date = :today
              AND a.status = 'ABSENT'
        """), {
            "eid": establishment_id,
            "today": today.isoformat(),
        }).fetchone()

    dept_lines = "\n".join(
        f"- {row.name} ({row.code})" if row.code else f"- {row.name}"
        for row in departments
    ) or "- none"

    class_lines = "\n".join(
        f"- {row.name} [ID {row.id}] level={row.level}, students={row.current_students}/{row.max_students}"
        for row in classes
    ) or "- none"

    teacher_lines = "\n".join(
        f"- {row.prenom} {row.nom} [ID {row.id}] ({row.email})"
        for row in teachers
    ) or "- none"

    room_lines = "\n".join(
        f"- {row.name}: type={row.type}, capacity={row.capacity}, available={'yes' if row.is_available else 'no'}"
        for row in rooms
    ) or "- none"

    course_lines = "\n".join(
        f"- {row.name} [courseModel ID {row.id}] sessions={row.session_count}"
        for row in cours
    ) or "- none"

    estab_name = _get_establishment_name(establishment_id)
    return f"""Establishment: {estab_name} (ID {establishment_id})
Today: {today.isoformat()}
Next week range: {next_monday.isoformat()} to {next_sunday.isoformat()}

Counts:
- Departments: {counts.department_count or 0}
- Rooms: {counts.room_count or 0}
- Available rooms: {counts.available_room_count or 0}
- Active classes: {counts.active_class_count or 0}
- Teachers: {counts.teacher_count or 0}
- Students: {counts.student_count or 0}
- Unassigned students: {counts.unassigned_student_count or 0}
- Timetable slots next week: {next_week_slots.slot_count or 0}
- Students marked absent today: {today_absences.absent_student_count or 0}

Departments:
{dept_lines}

Active classes:
{class_lines}

Teachers:
{teacher_lines}

Rooms:
{room_lines}

Courses with scheduled sessions:
{course_lines}"""


def _get_establishment_teachers(establishment_id: int) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT
                u.id,
                u.nom,
                u.prenom,
                u.email
            FROM utilisateur u
            WHERE u.establishment_id = :establishment_id
              AND u.role = 'ENSEIGNANT'
            ORDER BY u.prenom, u.nom, u.id
        """), {"establishment_id": establishment_id}).fetchall()


def _get_classes_with_empty_timetable_next_week(
    establishment_id: int,
    start_date: date,
    end_date: date,
) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT
                sc.id,
                sc.name,
                sc.level
            FROM classes sc
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :establishment_id
              AND sc.is_active = 1
              AND NOT EXISTS (
                  SELECT 1
                  FROM timetables t
                  JOIN timetable_slots ts ON ts.timetable_id = t.id
                  WHERE t.class_id = sc.id
                    AND ts.slot_date BETWEEN :start_date AND :end_date
              )
            ORDER BY sc.level, sc.name, sc.id
        """), {
            "establishment_id": establishment_id,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
        }).fetchall()


def _get_absent_students_for_date(establishment_id: int, target_date: date) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT DISTINCT
                a.student_id,
                a.student_name,
                sc.name AS class_name
            FROM attendance a
            JOIN classes sc ON sc.id = a.class_id
            JOIN departments d ON d.id = sc.department_id
            WHERE d.establishment_id = :establishment_id
              AND a.attendance_date = :target_date
              AND a.status = 'ABSENT'
            ORDER BY a.student_name, sc.name, a.student_id
        """), {
            "establishment_id": establishment_id,
            "target_date": target_date.isoformat(),
        }).fetchall()


def _answer_establishment_structured_question(
    question: str,
    establishment_id: int,
) -> str | None:
    today = date.today()

    if _looks_like_list_teachers_question(question):
        teachers = _get_establishment_teachers(establishment_id)
        if not teachers:
            return "There are no teachers found for this establishment."

        lines = "\n".join(
            f"- {row.prenom} {row.nom} (ID {row.id}, {row.email})"
            for row in teachers
        )
        return f"Teachers in this establishment:\n{lines}"

    if _looks_like_empty_timetable_question(question):
        next_monday, next_sunday = _next_week_range(today)
        classes = _get_classes_with_empty_timetable_next_week(
            establishment_id,
            next_monday,
            next_sunday,
        )
        if not classes:
            return (
                f"No active class has an empty timetable for next week "
                f"({next_monday.isoformat()} to {next_sunday.isoformat()})."
            )

        lines = "\n".join(
            f"- {row.name} (level {row.level}, class ID {row.id})"
            for row in classes
        )
        return (
            f"Classes with no timetable slots next week "
            f"({next_monday.isoformat()} to {next_sunday.isoformat()}):\n{lines}"
        )

    if _looks_like_absent_students_today_question(question):
        absent_students = _get_absent_students_for_date(establishment_id, today)
        if not absent_students:
            return f"No absent students were recorded today ({today.isoformat()})."

        lines = "\n".join(
            f"- {row.student_name} (student ID {row.student_id}, class {row.class_name})"
            for row in absent_students
        )
        return f"Absent students today ({today.isoformat()}):\n{lines}"

    return None


def _get_student_schedule_for_date(student: dict, target_date: date) -> list:
    with engine.connect() as conn:
        return conn.execute(text("""
            SELECT
                ts.slot_date,
                ts.day_of_week,
                ts.start_time,
                ts.end_time,
                ts.course_id,
                ts.teacher_id,
                c.name AS course_name,
                CONCAT(u.prenom, ' ', u.nom) AS teacher_name,
                ts.session_category,
                r.name AS room_name
            FROM timetable_slots ts
            JOIN timetables t ON t.id = ts.timetable_id
            JOIN rooms r ON r.id = ts.room_id
            LEFT JOIN courses c ON c.id = ts.course_id
            LEFT JOIN utilisateur u ON u.id = ts.teacher_id
            WHERE t.class_id = :class_id
              AND ts.slot_date = :target_date
            ORDER BY ts.start_time
        """), {
            "class_id": student["class_id"],
            "target_date": target_date.isoformat(),
        }).fetchall()


def _get_student_sessions_between(
    student: dict,
    start_date: date,
    end_date: date,
    session_category: str | None = None,
) -> list:
    query = """
        SELECT
            ts.slot_date,
            ts.day_of_week,
            ts.start_time,
            ts.end_time,
            ts.course_id,
            ts.teacher_id,
            c.name AS course_name,
            CONCAT(u.prenom, ' ', u.nom) AS teacher_name,
            ts.session_category,
            r.name AS room_name
        FROM timetable_slots ts
        JOIN timetables t ON t.id = ts.timetable_id
        JOIN rooms r ON r.id = ts.room_id
        LEFT JOIN courses c ON c.id = ts.course_id
        LEFT JOIN utilisateur u ON u.id = ts.teacher_id
        WHERE t.class_id = :class_id
          AND ts.slot_date BETWEEN :start_date AND :end_date
    """
    params = {
        "class_id": student["class_id"],
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
    }
    if session_category:
        query += " AND ts.session_category = :session_category"
        params["session_category"] = session_category

    query += " ORDER BY ts.slot_date, ts.start_time"

    with engine.connect() as conn:
        return conn.execute(text(query), params).fetchall()


def _get_student_teacher_map(student: dict, course_id: int | None = None) -> list:
    query = """
        SELECT DISTINCT
            ts.course_id,
            c.name AS course_name,
            ts.teacher_id,
            CONCAT(u.prenom, ' ', u.nom) AS teacher_name
        FROM timetable_slots ts
        JOIN timetables t ON t.id = ts.timetable_id
        LEFT JOIN courses c ON c.id = ts.course_id
        LEFT JOIN utilisateur u ON u.id = ts.teacher_id
        WHERE t.class_id = :class_id
    """
    params = {"class_id": student["class_id"]}
    if course_id is not None:
        query += " AND ts.course_id = :course_id"
        params["course_id"] = course_id
    query += " ORDER BY ts.course_id, ts.teacher_id"

    with engine.connect() as conn:
        return conn.execute(text(query), params).fetchall()


def _count_student_absences(student_id: int) -> int:
    with engine.connect() as conn:
        row = conn.execute(text("""
            SELECT COUNT(*) AS absence_count
            FROM attendance
            WHERE student_id = :student_id
              AND status = 'ABSENT'
        """), {"student_id": student_id}).fetchone()
    return int(row.absence_count or 0)


def _answer_student_structured_question(student: dict, question: str) -> str | None:
    today = date.today()

    if _looks_like_tomorrow_question(question):
        tomorrow = today + timedelta(days=1)
        sessions = _get_student_schedule_for_date(student, tomorrow)
        if not sessions:
            return f"You have no scheduled sessions on {tomorrow.isoformat()}."
        lines = "\n".join(_format_session_line(row) for row in sessions)
        return f"Your sessions for {tomorrow.isoformat()} are:\n{lines}"

    if _looks_like_next_week_question(question) and _looks_like_rattrapage_question(question):
        days_until_next_monday = 7 - today.weekday()
        next_monday = today + timedelta(days=days_until_next_monday)
        next_sunday = next_monday + timedelta(days=6)
        sessions = _get_student_sessions_between(
            student,
            next_monday,
            next_sunday,
            session_category="RATTRAPAGE",
        )
        if not sessions:
            return (
                f"You have no rattrapage sessions scheduled between "
                f"{next_monday.isoformat()} and {next_sunday.isoformat()}."
            )
        lines = "\n".join(_format_session_line(row) for row in sessions)
        return (
            f"Your rattrapage sessions for next week "
            f"({next_monday.isoformat()} to {next_sunday.isoformat()}) are:\n{lines}"
        )

    if _looks_like_this_week_question(question) and _looks_like_rattrapage_question(question):
        week_start = today - timedelta(days=today.weekday())
        week_end = week_start + timedelta(days=6)
        sessions = _get_student_sessions_between(
            student,
            week_start,
            week_end,
            session_category="RATTRAPAGE",
        )
        if not sessions:
            return (
                f"You have no rattrapage sessions scheduled this week "
                f"({week_start.isoformat()} to {week_end.isoformat()})."
            )
        lines = "\n".join(_format_session_line(row) for row in sessions)
        return (
            f"Your rattrapage sessions for this week "
            f"({week_start.isoformat()} to {week_end.isoformat()}) are:\n{lines}"
        )

    if _looks_like_absence_count_question(question):
        absence_count = _count_student_absences(student["student_id"])
        return f"You have {absence_count} recorded absence(s)."

    if _looks_like_teacher_question(question):
        course_id = _extract_course_id(question)
        teacher_rows = _get_student_teacher_map(student, course_id=course_id)
        if not teacher_rows:
            return None
        if course_id is not None:
            course_label = teacher_rows[0].course_name or f"Course {course_id}"
            teachers = ", ".join(
                row.teacher_name or f"Teacher {row.teacher_id}" for row in teacher_rows
            )
            return f"{course_label} is taught by {teachers}."

        lines = "\n".join(
            f"- {(row.course_name or f'Course {row.course_id}')}: "
            f"{(row.teacher_name or f'Teacher {row.teacher_id}')}"
            for row in teacher_rows
        )
        return (
            "I can map your class teachers from the timetable data:\n"
            f"{lines}"
        )

    return None


def ask_for_student(question: str, student_id: int) -> dict:
    student = _get_student_profile(student_id)
    structured_answer = _answer_student_structured_question(student, question)
    if structured_answer is not None:
        return {
            "student_id": student["student_id"],
            "student_name": student["full_name"],
            "class_name": student["class_name"],
            "establishment_id": student["establishment_id"],
            "establishment_name": student["establishment_name"],
            "advisor_scope": "student_structured_sql",
            "answer": structured_answer,
            "sources_count": 0,
            "top_sources": [],
        }

    docs = retrieve(
        question,
        n_results=12,
        where={
            "class_name": str(student["class_name"]),
            "establishment_id": str(student["establishment_id"]),
        },
    )
    context = build_context_block(docs, max_chars=5000)
    profile_context = (
        f"Student profile: {student['full_name']} (ID {student['student_id']}, "
        f"email: {student['email']}, level: {student['level']}, "
        f"class: {student['class_name']}, establishment: {student['establishment_name']})."
    )

    user_message = f"""=== LMS STUDENT CONTEXT ===
{profile_context}

{context}
=== END CONTEXT ===

Student question: {question}"""

    answer = groq.generate(
        system_prompt=STUDENT_ADVISOR_PROMPT,
        user_message=user_message,
        temperature=0.2,
        max_tokens=1200,
    )

    return {
        "student_id": student["student_id"],
        "student_name": student["full_name"],
        "class_name": student["class_name"],
        "establishment_id": student["establishment_id"],
        "establishment_name": student["establishment_name"],
        "advisor_scope": "class_filtered_rag",
        "answer": answer,
        "sources_count": len(docs),
        "top_sources": [
            {
                "text": doc["text"][:150] + "...",
                "type": doc["metadata"].get("type", "unknown"),
                "score": doc["relevance_score"],
            }
            for doc in docs[:3]
        ],
    }
