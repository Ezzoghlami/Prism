import os
from dotenv import load_dotenv
load_dotenv(override=True)

# ── MySQL ────────────────────────────────────────────────
DB_HOST     = os.getenv("DB_HOST",     "localhost")
DB_PORT     = int(os.getenv("DB_PORT", "3306"))
DB_NAME     = os.getenv("DB_NAME",     "lms_db")
DB_USER     = os.getenv("DB_USER",     "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")

DB_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

# ── Groq (free LLM API) ──────────────────────────────────
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")   # get free key at console.groq.com
GROQ_URL     = os.getenv("GROQ_URL", "https://api.groq.com/openai/v1/chat/completions")
GROQ_MODEL   = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

# ── Embeddings (runs locally on CPU — free, no API) ──────
EMBEDDING_MODEL = "all-MiniLM-L6-v2"            # 22MB model, offline

# ── ChromaDB (local vector store) ────────────────────────
CHROMA_PATH       = "./chroma_db"
CHROMA_COLLECTION = "lms_knowledge"
