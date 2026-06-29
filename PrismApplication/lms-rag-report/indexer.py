"""
indexer.py
──────────
Reads every relevant table from lms_db, converts rows to text chunks,
embeds them locally with sentence-transformers, and stores them in ChromaDB.
Run this once, then nightly via the scheduler.
"""

from sqlalchemy import create_engine, text
from sentence_transformers import SentenceTransformer
from datetime import datetime
from config import DB_URL, EMBEDDING_MODEL
import vector_store

engine   = create_engine(DB_URL)
embedder = SentenceTransformer(EMBEDDING_MODEL)


# ────────────────────────────────────────────────────────
# HELPERS
# ────────────────────────────────────────────────────────

def _yesno(val) -> str:
    return "yes" if val else "no"


def get_collection():
    return vector_store


# ────────────────────────────────────────────────────────
# DOCUMENT BUILDERS — one per entity type
# ────────────────────────────────────────────────────────

def _build_establishment_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            e.id, e.name, e.city, e.country, e.status,
            e.email, e.phone,
            COUNT(DISTINCT d.id)   AS dept_count,
            COUNT(DISTINCT r.id)   AS room_count,
            COUNT(DISTINCT sc.id)  AS class_count,
            COUNT(DISTINCT ms.id)  AS student_count
        FROM establishments e
        LEFT JOIN departments  d  ON d.establishment_id  = e.id
        LEFT JOIN rooms        r  ON r.establishment_id  = e.id
        LEFT JOIN classes      sc ON sc.department_id    = d.id
        LEFT JOIN mock_students ms ON ms.establishment_id = e.id
        GROUP BY e.id
    """)).fetchall()

    docs = []
    for r in rows:
        text_chunk = (
            f"Establishment '{r.name}' is located in {r.city}, {r.country}. "
            f"Status: {r.status}. Contact: {r.email}, {r.phone}. "
            f"It has {r.dept_count} departments, {r.room_count} rooms, "
            f"{r.class_count} classes, and {r.student_count} registered students."
        )
        docs.append({
            "id": f"estab_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "establishment",
                "establishment_id": str(r.id),
                "establishment_name": str(r.name),
            }
        })
    return docs


def _build_department_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            d.id, d.name, d.code, d.description,
            e.name AS estab_name, e.id AS estab_id,
            COUNT(DISTINCT sc.id) AS class_count
        FROM departments d
        JOIN establishments e ON e.id = d.establishment_id
        LEFT JOIN classes sc ON sc.department_id = d.id
        GROUP BY d.id
    """)).fetchall()

    docs = []
    for r in rows:
        text_chunk = (
            f"Department '{r.name}' (code: {r.code}) belongs to establishment '{r.estab_name}'. "
            f"Description: {r.description or 'none'}. "
            f"It contains {r.class_count} classes."
        )
        docs.append({
            "id": f"dept_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "department",
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
                "department_name": str(r.name),
            }
        })
    return docs


def _build_class_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            sc.id, sc.name, sc.level, sc.academic_year,
            sc.max_students, sc.current_students, sc.is_active,
            d.name AS dept_name,
            e.name AS estab_name, e.id AS estab_id,
            eg.name AS grade_name
        FROM classes sc
        JOIN departments d ON d.id = sc.department_id
        JOIN establishments e ON e.id = d.establishment_id
        LEFT JOIN establishment_grades eg ON eg.id = sc.grade_id
    """)).fetchall()

    docs = []
    for r in rows:
        fill = round(r.current_students / r.max_students * 100) if r.max_students else 0
        status = "active" if r.is_active else "inactive"
        text_chunk = (
            f"Class '{r.name}' is level '{r.level}', grade '{r.grade_name}', "
            f"academic year {r.academic_year}. "
            f"Status: {status}. "
            f"Department: '{r.dept_name}', establishment: '{r.estab_name}'. "
            f"Students: {r.current_students} out of {r.max_students} maximum "
            f"(fill rate {fill}%)."
        )
        docs.append({
            "id": f"class_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "class",
                "class_id": str(r.id),
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
                "class_name": str(r.name),
                "level": str(r.level),
                "department_name": str(r.dept_name),
            }
        })
    return docs


def _build_room_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            r.id, r.name, r.capacity, r.type,
            r.building, r.floor,
            r.is_available, r.has_projector, r.has_computers,
            e.name AS estab_name, e.id AS estab_id
        FROM rooms r
        JOIN establishments e ON e.id = r.establishment_id
    """)).fetchall()

    docs = []
    for r in rows:
        avail = "available" if r.is_available else "not available"
        text_chunk = (
            f"Room '{r.name}' in establishment '{r.estab_name}'. "
            f"Type: {r.type}, capacity: {r.capacity} students. "
            f"Building: {r.building}, floor: {r.floor}. "
            f"Currently {avail}. "
            f"Has projector: {_yesno(r.has_projector)}, "
            f"has computers: {_yesno(r.has_computers)}."
        )
        docs.append({
            "id": f"room_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "room",
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
                "room_name": str(r.name),
                "available": str(r.is_available),
            }
        })
    return docs


def _build_slot_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            ts.id, ts.course_id, ts.teacher_id,
            ts.day_of_week, ts.slot_date,
            ts.start_time, ts.end_time,
            ts.session_type, ts.session_category,
            r.name AS room_name, r.capacity,
            sc.id AS class_id, sc.name AS class_name, sc.level,
            t.academic_year, t.semester,
            d.name AS dept_name,
            e.name AS estab_name, e.id AS estab_id
        FROM timetable_slots ts
        JOIN rooms      r  ON r.id  = ts.room_id
        JOIN timetables t  ON t.id  = ts.timetable_id
        JOIN classes    sc ON sc.id = t.class_id
        JOIN departments d ON d.id  = sc.department_id
        JOIN establishments e ON e.id = d.establishment_id
    """)).fetchall()

    docs = []
    for s in rows:
        cat = f" [{s.session_category}]" if s.session_category and s.session_category != "NORMAL" else ""
        text_chunk = (
            f"Timetable slot: Course {s.course_id} taught by Teacher {s.teacher_id}{cat}. "
            f"Class '{s.class_name}' (level {s.level}), "
            f"department '{s.dept_name}', establishment '{s.estab_name}'. "
            f"Day: {s.day_of_week}, date: {s.slot_date}, "
            f"time: {s.start_time} to {s.end_time}. "
            f"Room: '{s.room_name}' (capacity {s.capacity}). "
            f"Session type: {s.session_type}. "
            f"Academic year: {s.academic_year}, semester: {s.semester}."
        )
        docs.append({
            "id": f"slot_{s.id}",
            "text": text_chunk,
            "meta": {
                "type": "timetable_slot",
                "class_id": str(s.class_id),
                "establishment_id": str(s.estab_id),
                "establishment_name": str(s.estab_name),
                "teacher_id": str(s.teacher_id),
                "course_id": str(s.course_id),
                "class_name": str(s.class_name),
                "level": str(s.level),
                "slot_date": str(s.slot_date),
                "day_of_week": str(s.day_of_week),
                "session_category": str(s.session_category),
            }
        })
    return docs


def _build_student_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            u.id, u.prenom, u.nom, u.email,
            u.level, u.class_id,
            sc.name AS class_name,
            g.name AS grade_name,
            d.name  AS dept_name,
            e.name  AS estab_name, e.id AS estab_id
        FROM utilisateur u
        LEFT JOIN classes sc ON sc.id = u.class_id
        LEFT JOIN establishment_grades g ON g.id = u.grade_id
        LEFT JOIN departments d ON d.id = u.department_id
        LEFT JOIN establishments e ON e.id = u.establishment_id
        WHERE u.role = 'ETUDIANT'
    """)).fetchall()

    docs = []
    for s in rows:
        assigned = f"class '{s.class_name}'" if s.class_name else "no class (unassigned)"
        text_chunk = (
            f"Student {s.prenom} {s.nom} (email: {s.email}). "
            f"Level: {s.level}, grade: {s.grade_name}, "
            f"department: '{s.dept_name}', establishment: '{s.estab_name}'. "
            f"Assigned to {assigned}."
        )
        docs.append({
            "id": f"student_{s.id}",
            "text": text_chunk,
            "meta": {
                "type": "student",
                "student_id": str(s.id),
                "class_id": str(s.class_id or ""),
                "establishment_id": str(s.estab_id or ""),
                "establishment_name": str(s.estab_name or ""),
                "class_name": str(s.class_name or "unassigned"),
                "level": str(s.level or ""),
                "department_name": str(s.dept_name or ""),
            }
        })
    return docs


def _build_teacher_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            u.id AS teacher_id,
            u.nom,
            u.prenom,
            u.email,
            e.id AS estab_id,
            e.name AS estab_name,
            GROUP_CONCAT(tc.course_id) AS cours
        FROM utilisateur u
        LEFT JOIN teacher_courses tc ON tc.teacher_id = u.id
        LEFT JOIN establishments e ON e.id = u.establishment_id
        WHERE u.role = 'ENSEIGNANT'
        GROUP BY u.id, u.nom, u.prenom, u.email, e.id, e.name
    """)).fetchall()

    docs = []
    for r in rows:
        cours = r.cours or ""
        course_list = [c for c in cours.split(",") if c]
        full_name = f"{r.prenom} {r.nom}".strip()
        text_chunk = (
            f"Teacher '{full_name}' (ID {r.teacher_id}, email: {r.email}) "
            f"belongs to establishment '{r.estab_name}'. "
            f"Assigned courseModel count: {len(course_list)}."
            f"{f' Courses: {cours}.' if cours else ' No assigned cours recorded.'}"
        )
        docs.append({
            "id": f"teacher_{r.teacher_id}",
            "text": text_chunk,
            "meta": {
                "type": "teacher",
                "teacher_id": str(r.teacher_id),
                "establishment_id": str(r.estab_id or ""),
                "establishment_name": str(r.estab_name or ""),
                "teacher_name": full_name,
            }
        })
    return docs


def _build_course_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            c.id,
            c.course_id,
            c.name,
            c.description,
            e.id AS estab_id,
            e.name AS estab_name,
            COUNT(DISTINCT ts.id) AS session_count,
            COUNT(DISTINCT tc.teacher_id) AS teacher_count
        FROM courses c
        JOIN timetable_slots ts ON ts.course_id = c.id
        JOIN timetables t ON t.id = ts.timetable_id
        JOIN classes sc ON sc.id = t.class_id
        JOIN departments d ON d.id = sc.department_id
        JOIN establishments e ON e.id = d.establishment_id
        LEFT JOIN teacher_courses tc ON tc.course_id = c.id
        GROUP BY c.id, c.course_id, c.name, c.description, e.id, e.name
    """)).fetchall()

    docs = []
    for r in rows:
        text_chunk = (
            f"Course '{r.name}' (ID {r.id}, external code: {r.course_id}) "
            f"is taught in establishment '{r.estab_name}'. "
            f"Scheduled sessions: {r.session_count}. "
            f"Assigned teachers: {r.teacher_count}. "
            ""
        )
        docs.append({
            "id": f"course_{r.estab_id}_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "courseModel",
                "course_id": str(r.id),
                "course_code": str(r.course_id),
                "course_name": str(r.name),
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
            }
        })
    return docs


def _build_calendar_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT
            ac.id, ac.name, ac.period_type,
            ac.start_date, ac.end_date,
            ac.academic_year, ac.description,
            e.name AS estab_name, e.id AS estab_id
        FROM academic_calendar_periods ac
        JOIN establishments e ON e.id = ac.establishment_id
    """)).fetchall()

    docs = []
    for r in rows:
        text_chunk = (
            f"Academic calendar period '{r.name}' (type: {r.period_type}). "
            f"From {r.start_date} to {r.end_date}. "
            f"Academic year: {r.academic_year}. "
            f"Establishment: '{r.estab_name}'. "
            ""
        )
        docs.append({
            "id": f"cal_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "calendar",
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
                "period_type": str(r.period_type),
            }
        })
    return docs


def _build_grade_docs(conn) -> list[dict]:
    rows = conn.execute(text("""
        SELECT eg.id, eg.name, eg.grade_order,
               e.name AS estab_name, e.id AS estab_id
        FROM establishment_grades eg
        JOIN establishments e ON e.id = eg.establishment_id
    """)).fetchall()

    docs = []
    for r in rows:
        text_chunk = (
            f"Grade '{r.name}' (order {r.grade_order}) "
            f"in establishment '{r.estab_name}'. "
            ""
        )
        docs.append({
            "id": f"grade_{r.id}",
            "text": text_chunk,
            "meta": {
                "type": "grade",
                "establishment_id": str(r.estab_id),
                "establishment_name": str(r.estab_name),
            }
        })
    return docs


# ────────────────────────────────────────────────────────
# MAIN INDEXER
# ────────────────────────────────────────────────────────

def build_all_documents() -> list[dict]:
    all_docs = []
    with engine.connect() as conn:
        builders = [
            ("establishments",   _build_establishment_docs),
            ("departments",      _build_department_docs),
            ("classes",          _build_class_docs),
            ("rooms",            _build_room_docs),
            ("timetable_slots",  _build_slot_docs),
            ("students",         _build_student_docs),
            ("teachers",         _build_teacher_docs),
            ("cours",          _build_course_docs),
            ("calendar_periods", _build_calendar_docs),
            ("grades",           _build_grade_docs),
        ]
        for name, fn in builders:
            try:
                docs = fn(conn)
                print(f"  {name}: {len(docs)} documents")
                all_docs.extend(docs)
            except Exception as e:
                print(f"  {name}: SKIPPED ({e})")
    return all_docs


def index_all(force: bool = False) -> dict:
    print(f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Starting indexer...")

    docs = build_all_documents()
    if not docs:
        print("No documents found. Check DB connection and data.")
        return {"indexed": 0}

    texts      = [d["text"] for d in docs]
    ids        = [d["id"]   for d in docs]
    metadatas  = [d["meta"] for d in docs]

    print(f"Embedding {len(texts)} documents with '{EMBEDDING_MODEL}'...")
    embeddings = embedder.encode(
        texts,
        batch_size=64,
        show_progress_bar=True,
        convert_to_numpy=True
    ).tolist()

    vector_store.reset_and_add(
        documents=texts,
        embeddings=embeddings,
        ids=ids,
        metadatas=metadatas,
    )

    print(f"Done. {len(docs)} documents indexed.\n")
    return {"indexed": len(docs), "timestamp": datetime.now().isoformat()}


if __name__ == "__main__":
    from config import EMBEDDING_MODEL
    result = index_all()
    print(result)
