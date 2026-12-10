import os
import re
import uuid
from pathlib import Path
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import mysql.connector
from werkzeug.utils import secure_filename

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = BASE_DIR / "uploads"
UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)

MAX_PDF_MB = int(os.getenv("MAX_PDF_MB", "5"))
app.config["MAX_CONTENT_LENGTH"] = MAX_PDF_MB * 1024 * 1024 + (1024 * 256)

ALLOWED_CATEGORIES = {
    "Career & Studies",
    "Stress & Overthinking",
    "Relationships",
    "Confidence & Growth",
    "Life Decisions",
}

# Basic blocked words check (normalized for common leetspeak)
BLOCKED_TERMS = {
    "fuck", "shit", "bitch", "asshole", "bastard", "dick", "slut", "whore"
}
LEET_MAP = str.maketrans({
    "@": "a", "4": "a",
    "3": "e",
    "1": "i", "!": "i",
    "0": "o",
    "$": "s", "5": "s",
    "7": "t",
})


def contains_blocked_language(text: str) -> bool:
    if not text:
        return False
    normalized = text.lower().translate(LEET_MAP)
    collapsed = re.sub(r"[^a-z]", "", normalized)
    tokens = re.findall(r"[a-z]+", normalized)
    for term in BLOCKED_TERMS:
        if term in tokens or term in collapsed:
            return True
    return False


def get_db_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "veilnote_db"),
    )


def format_timestamp(val):
    if val is None:
        return None
    return val.isoformat() if hasattr(val, "isoformat") else str(val)


def save_pdf_upload(pdf_file):
    """Validates and saves a PDF upload; returns (saved_filename, error_response_tuple)."""
    if not pdf_file or not pdf_file.filename:
        return None, None

    clean_name = secure_filename(pdf_file.filename)
    if not clean_name.lower().endswith(".pdf"):
        return None, (jsonify({"error": "Only .pdf files are allowed."}), 400)

    pdf_file.seek(0, os.SEEK_END)
    size_bytes = pdf_file.tell()
    pdf_file.seek(0)
    if size_bytes > MAX_PDF_MB * 1024 * 1024:
        return None, (jsonify({"error": f"PDF guide must be {MAX_PDF_MB} MB or smaller."}), 400)

    saved_name = f"{uuid.uuid4().hex}_{clean_name}"
    pdf_file.save(UPLOAD_FOLDER / saved_name)
    return saved_name, None


def normalize_youtube_url(data):
    yt_url = (data.get("youtube_url") or data.get("youtubeUrl") or "").strip()
    if yt_url:
        return yt_url
    yt_id = (data.get("youtubeId") or data.get("youtube_id") or "").strip()
    if yt_id:
        return f"https://www.youtube.com/watch?v={yt_id}"
    return None


@app.errorhandler(413)
def file_too_large(_err):
    return jsonify({"error": f"PDF guide exceeds the {MAX_PDF_MB} MB limit."}), 413


@app.get("/api/health")
def health_check():
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.fetchone()
        cur.close()
        conn.close()
        return jsonify({"status": "ok", "database": "connected"})
    except Exception as exc:
        return jsonify({"status": "error", "details": str(exc)}), 500


@app.get("/api/problems")
def list_problems():
    category = (request.args.get("category") or "").strip()
    search = (request.args.get("search") or "").strip()

    query = """
        SELECT
            id, alias, category, title, description,
            youtube_url, pdf_filename, helpful_count, report_count, created_at
        FROM problems
        WHERE 1=1
    """
    params = []

    if category and category.lower() != "all":
        query += " AND category = %s"
        params.append(category)

    if search:
        like_term = f"%{search}%"
        query += " AND (title LIKE %s OR description LIKE %s OR alias LIKE %s)"
        params.extend([like_term, like_term, like_term])

    query += " ORDER BY created_at DESC, id DESC"

    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute(query, params)
    problems = cur.fetchall()

    problem_ids = [p["id"] for p in problems]
    guidance_by_problem = {pid: [] for pid in problem_ids}

    if problem_ids:
        placeholders = ", ".join(["%s"] * len(problem_ids))
        g_query = f"""
            SELECT
                id, problem_id, alias, content,
                youtube_url, pdf_filename,
                helpful_count, report_count, created_at
            FROM guidance
            WHERE problem_id IN ({placeholders})
            ORDER BY created_at ASC, id ASC
        """
        cur.execute(g_query, problem_ids)
        for row in cur.fetchall():
            row["created_at"] = format_timestamp(row["created_at"])
            row["pdf_url"] = f"/api/uploads/{row['pdf_filename']}" if row.get("pdf_filename") else None
            guidance_by_problem[row["problem_id"]].append(row)

    cur.close()
    conn.close()

    for p in problems:
        p["created_at"] = format_timestamp(p["created_at"])
        p["pdf_url"] = f"/api/uploads/{p['pdf_filename']}" if p["pdf_filename"] else None
        p["guidance"] = guidance_by_problem.get(p["id"], [])

    return jsonify({"problems": problems})


@app.post("/api/problems")
def create_problem():
    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        pdf_file = request.files.get("pdf_guide") or request.files.get("pdf")
    else:
        data = request.get_json(silent=True) or {}
        pdf_file = None

    alias = (data.get("alias") or "").strip() or "Anonymous Seeker"
    category = (data.get("category") or "").strip()
    title = (data.get("title") or "").strip()
    description = (data.get("description") or data.get("story") or "").strip()
    youtube_url = normalize_youtube_url(data)

    if not category or category not in ALLOWED_CATEGORIES:
        return jsonify({"error": "Please choose a valid problem category."}), 400
    if not title or not description:
        return jsonify({"error": "Title and description are required."}), 400

    if any(contains_blocked_language(x) for x in [alias, title, description]):
        return jsonify({"error": "Post blocked by community safety filter."}), 400

    saved_pdf_name, pdf_err = save_pdf_upload(pdf_file)
    if pdf_err:
        return pdf_err

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO problems
            (alias, category, title, description, youtube_url, pdf_filename)
        VALUES (%s, %s, %s, %s, %s, %s)
        """,
        (alias, category, title, description, youtube_url, saved_pdf_name),
    )
    conn.commit()
    new_id = cur.lastrowid
    cur.close()
    conn.close()

    return jsonify({
        "id": new_id,
        "message": "Problem posted.",
        "youtube_url": youtube_url,
        "pdf_filename": saved_pdf_name,
        "pdf_url": f"/api/uploads/{saved_pdf_name}" if saved_pdf_name else None,
    }), 201


@app.post("/api/problems/<int:problem_id>/guidance")
def add_guidance(problem_id: int):
    if request.content_type and "multipart/form-data" in request.content_type:
        data = request.form
        pdf_file = request.files.get("pdf") or request.files.get("pdf_guide")
    else:
        data = request.get_json(silent=True) or {}
        pdf_file = None

    alias = (data.get("alias") or "").strip() or "Anonymous Mentor"
    content = (data.get("content") or data.get("text") or "").strip()
    youtube_url = normalize_youtube_url(data)

    if not content:
        return jsonify({"error": "Guidance reply cannot be empty."}), 400
    if contains_blocked_language(alias) or contains_blocked_language(content):
        return jsonify({"error": "Reply blocked by community safety filter."}), 400

    saved_pdf_name, pdf_err = save_pdf_upload(pdf_file)
    if pdf_err:
        return pdf_err

    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT id FROM problems WHERE id = %s", (problem_id,))
    if not cur.fetchone():
        cur.close()
        conn.close()
        return jsonify({"error": "Problem not found."}), 404

    cur.execute(
        """
        INSERT INTO guidance
            (problem_id, alias, content, youtube_url, pdf_filename)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (problem_id, alias, content, youtube_url, saved_pdf_name),
    )
    conn.commit()
    reply_id = cur.lastrowid
    cur.close()
    conn.close()

    return jsonify({
        "id": reply_id,
        "message": "Guidance added.",
        "youtube_url": youtube_url,
        "pdf_filename": saved_pdf_name,
        "pdf_url": f"/api/uploads/{saved_pdf_name}" if saved_pdf_name else None,
    }), 201


@app.post("/api/problems/<int:problem_id>/helpful")
def vote_problem_helpful(problem_id: int):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        "UPDATE problems SET helpful_count = helpful_count + 1 WHERE id = %s",
        (problem_id,),
    )
    conn.commit()
    cur.execute("SELECT helpful_count FROM problems WHERE id = %s", (problem_id,))
    row = cur.fetchone()
    cur.close()
    conn.close()

    if not row:
        return jsonify({"error": "Problem not found."}), 404
    return jsonify({"helpful_count": row["helpful_count"]})


@app.post("/api/guidance/<int:guidance_id>/helpful")
def vote_guidance_helpful(guidance_id: int):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute(
        "UPDATE guidance SET helpful_count = helpful_count + 1 WHERE id = %s",
        (guidance_id,),
    )
    conn.commit()
    cur.execute("SELECT helpful_count FROM guidance WHERE id = %s", (guidance_id,))
    row = cur.fetchone()
    cur.close()
    conn.close()

    if not row:
        return jsonify({"error": "Guidance reply not found."}), 404
    return jsonify({"helpful_count": row["helpful_count"]})


@app.post("/api/reports")
def create_report():
    payload = request.get_json(silent=True) or {}
    target_type = (payload.get("target_type") or "").strip().lower()
    target_id = payload.get("target_id")
    reason = (payload.get("reason") or "Safety / policy concern").strip()

    if target_type not in {"problem", "guidance"}:
        return jsonify({"error": "target_type must be 'problem' or 'guidance'."}), 400
    try:
        target_id_int = int(target_id)
    except (TypeError, ValueError):
        return jsonify({"error": "target_id must be an integer."}), 400

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO reports (target_type, target_id, reason)
        VALUES (%s, %s, %s)
        """,
        (target_type, target_id_int, reason),
    )
    if target_type == "problem":
        cur.execute(
            "UPDATE problems SET report_count = report_count + 1 WHERE id = %s",
            (target_id_int,),
        )
    else:
        cur.execute(
            "UPDATE guidance SET report_count = report_count + 1 WHERE id = %s",
            (target_id_int,),
        )
    conn.commit()
    report_id = cur.lastrowid
    cur.close()
    conn.close()

    return jsonify({"id": report_id, "message": "Report submitted."}), 201


@app.get("/api/uploads/<path:filename>")
def serve_pdf_guide(filename: str):
    safe_name = secure_filename(filename)
    return send_from_directory(UPLOAD_FOLDER, safe_name, as_attachment=False)


if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=True)