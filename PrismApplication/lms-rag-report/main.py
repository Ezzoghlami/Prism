"""
main.py
────────
FastAPI server exposing all RAG + report endpoints.
Spring Boot calls these. Angular calls Spring Boot.

Endpoints:
  GET  /health                        → server status
  GET  /stats                         → how many docs indexed
  POST /reindex                       → re-index DB (background)
  POST /ask                           → general RAG question
  POST /ask/student/{student_id}      → student personal advisor
  POST /report/full/{estab_id}        → full establishment report
  POST /report/weekly/{estab_id}      → weekly report
  POST /report/monthly/{estab_id}     → monthly report
  POST /report/timetable/{estab_id}   → timetable analysis
  POST /report/students/{estab_id}    → student status report
  POST /report/rooms/{estab_id}       → room utilization report
  POST /report/department/{estab_id}  → department report
  POST /report/teacher/{teacher_id}   → teacher workload report
"""

from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from config import GROQ_MODEL
from indexer import index_all
import vector_store
from rag_engine import (
    ask,
    ask_for_establishment,
    ask_for_teacher,
    ask_for_class,
    ask_for_student,
)
from report_generator import (
    generate_full_report,
    generate_department_report,
    generate_teacher_report,
)

app = FastAPI(
    title="LMS RAG AI",
    description="Retrieval-Augmented Generation for LMS Établissement",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ────────────────────────────────────────────────────────
# SCHEMAS
# ────────────────────────────────────────────────────────

class AskRequest(BaseModel):
    question: str
    student_id:       Optional[int] = None
    establishment_id: Optional[int] = None
    teacher_id:       Optional[int] = None
    class_name:       Optional[str] = None
    level:            Optional[str] = None

class ReportRequest(BaseModel):
    language:        Optional[str] = "English"    # "English" or "French"
    department_name: Optional[str] = None         # for department report
    teacher_id:      Optional[int] = None         # for teacher report


# ────────────────────────────────────────────────────────
# SYSTEM ENDPOINTS
# ────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {
        "status": "ok",
        "llm": f"groq ({GROQ_MODEL})",
        "embeddings": "sentence-transformers (all-MiniLM-L6-v2)",
        "vector_db": "local-json-vector-store",
    }


@app.get("/stats")
def stats():
    indexed = vector_store.count()
    if indexed > 0:
        return {"status": "ready", "indexed_documents": indexed}
    return {"status": "not_indexed", "indexed_documents": 0,
            "message": "Run POST /reindex first."}


@app.post("/reindex")
def reindex(background_tasks: BackgroundTasks):
    """Trigger a full re-index of lms_db in the background."""
    background_tasks.add_task(index_all)
    return {"message": "Re-indexing started. Check /stats in a few seconds."}


# ────────────────────────────────────────────────────────
# RAG — GENERAL QUESTION ANSWERING
# ────────────────────────────────────────────────────────

@app.post("/ask")
def ask_question(req: AskRequest):
    """
    General RAG endpoint.
    Spring Boot sends the question + optional filters.
    """
    try:
        if req.student_id:
            result = ask_for_student(req.question, req.student_id)
        elif req.establishment_id:
            result = ask_for_establishment(req.question, req.establishment_id)
        elif req.teacher_id:
            result = ask_for_teacher(req.question, req.teacher_id)
        elif req.class_name:
            result = ask_for_class(req.question, req.class_name)
        else:
            result = ask(req.question)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ask/student/{student_id}")
def ask_student_question(student_id: int, req: AskRequest):
    """Student personal advisor with class-filtered RAG."""
    try:
        return ask_for_student(req.question, student_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ────────────────────────────────────────────────────────
# REPORT ENDPOINTS
# ────────────────────────────────────────────────────────

@app.post("/report/full/{establishment_id}")
def report_full(establishment_id: int, req: ReportRequest):
    """Complete establishment report — all sections."""
    try:
        return generate_full_report(establishment_id, req.language, "full")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/weekly/{establishment_id}")
def report_weekly(establishment_id: int, req: ReportRequest):
    """Weekly operational report."""
    try:
        return generate_full_report(establishment_id, req.language, "weekly")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/monthly/{establishment_id}")
def report_monthly(establishment_id: int, req: ReportRequest):
    """Monthly performance report."""
    try:
        return generate_full_report(establishment_id, req.language, "monthly")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/timetable/{establishment_id}")
def report_timetable(establishment_id: int, req: ReportRequest):
    """Timetable analysis report."""
    try:
        return generate_full_report(establishment_id, req.language, "timetable")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/students/{establishment_id}")
def report_students(establishment_id: int, req: ReportRequest):
    """Student enrollment and assignment report."""
    try:
        return generate_full_report(establishment_id, req.language, "students")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/rooms/{establishment_id}")
def report_rooms(establishment_id: int, req: ReportRequest):
    """Room utilization report."""
    try:
        return generate_full_report(establishment_id, req.language, "rooms")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/department/{establishment_id}")
def report_department(establishment_id: int, req: ReportRequest):
    """Report for a specific department."""
    if not req.department_name:
        raise HTTPException(
            status_code=400,
            detail="department_name is required in the request body."
        )
    try:
        return generate_department_report(
            establishment_id, req.department_name, req.language
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/report/teacher/{teacher_id}")
def report_teacher(teacher_id: int, req: ReportRequest):
    """Personal workload report for a teacher."""
    try:
        return generate_teacher_report(teacher_id, req.language)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ────────────────────────────────────────────────────────
# STARTUP — index on first run
# ────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup_event():
    import asyncio
    import concurrent.futures
    print("\n LMS RAG AI starting...")
    print(" Checking if database needs indexing...")
    count = vector_store.count()
    if count > 0:
        print(f" Already indexed: {count} documents. Skipping initial indexing.")
    else:
        print(" No documents found. Running initial indexing...")
        loop = asyncio.get_event_loop()
        with concurrent.futures.ThreadPoolExecutor() as pool:
            await loop.run_in_executor(pool, index_all)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
