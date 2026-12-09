"""
Student Success AI - Secure Backend Server
==========================================
Runs a local web server using Python's built-in libraries (no pip install needed).
- Serves only safe public frontend files (index.html, styles.css, script.js)
- Keeps GEMINI_API_KEY hidden on the server inside .env
- Provides POST /api/analyze for Gemini AI performance analysis with automatic local fallback
"""

import json
import os
import signal
import socket
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "gemini-3.5-flash-lite:generateContent"
)

# Explicit allowlist so secret files like .env or server.py can never be served
PUBLIC_FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/styles.css": ("styles.css", "text/css; charset=utf-8"),
    "/script.js": ("script.js", "application/javascript; charset=utf-8"),
}


def load_env_file(env_path):
    """Load key=value pairs from .env into os.environ without external libraries."""
    if not os.path.exists(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for raw_line in f:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()
            # Remove optional matching quotes around the value
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                value = value[1:-1]
            if key and key not in os.environ:
                os.environ[key] = value


def get_gemini_api_key():
    """Return the configured Gemini API key, or empty string if missing/placeholder."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key or key.lower() in {"your_gemini_api_key_here", "paste_your_key_here"}:
        return ""
    return key


def compute_local_prediction(name, attendance, test_marks, assignments):
    """Fallback local rule-based prediction + explanation + study plan."""
    score = round(attendance * 0.30 + test_marks * 0.40 + assignments * 0.30)

    triggers = []
    if score < 50:
        triggers.append(f"overall weighted score ({score}/100) is below 50")
    if attendance < 60:
        triggers.append(f"attendance ({attendance}%) is critically below 60%")
    if test_marks < 40:
        triggers.append(f"test marks ({test_marks}%) are critically below 40%")
    if assignments < 45:
        triggers.append(f"assignment completion ({assignments}%) is critically below 45%")

    if triggers:
        risk_level = "High"
        analysis = (
            f"{name} has an overall weighted score of {score}/100 and requires "
            "immediate academic intervention to recover core coursework and exam readiness."
        )
        risk_explanation = (
            f"Classified as High Risk because " + "; ".join(triggers) + "."
        )
    else:
        med_triggers = []
        if score < 75:
            med_triggers.append(f"overall score ({score}/100) is below the 75 target")
        if attendance < 75:
            med_triggers.append(f"attendance ({attendance}%) is under 75%")
        if test_marks < 65:
            med_triggers.append(f"test marks ({test_marks}%) are under 65%")
        if assignments < 70:
            med_triggers.append(f"assignments ({assignments}%) are under 70%")

        if med_triggers:
            risk_level = "Medium"
            analysis = (
                f"{name} shows moderate academic progress ({score}/100) with clear room "
                "for improvement in one or more foundational metrics."
            )
            risk_explanation = (
                f"Classified as Medium Risk because " + "; ".join(med_triggers) + "."
            )
        else:
            risk_level = "Low"
            analysis = (
                f"{name} is performing strongly ({score}/100) with consistent attendance, "
                "solid test scores, and reliable assignment completion."
            )
            risk_explanation = (
                f"Classified as Low Risk because the weighted score ({score}/100) is 75 or "
                "above and all three metrics meet healthy academic benchmarks."
            )

    suggestions = build_local_suggestions(attendance, test_marks, assignments, risk_level)
    study_plan = build_local_study_plan(attendance, test_marks, assignments, risk_level)

    return {
        "score": score,
        "riskLevel": risk_level,
        "analysis": analysis,
        "riskExplanation": risk_explanation,
        "suggestions": suggestions,
        "studyPlan": study_plan,
    }


def build_local_suggestions(attendance, test_marks, assignments, risk_level):
    """Generate 3 prioritized improvement suggestions based on weakest metrics."""
    suggestions = []
    metrics = sorted(
        [
            ("attendance", attendance),
            ("testMarks", test_marks),
            ("assignments", assignments),
        ],
        key=lambda item: item[1],
    )

    for key, val in metrics:
        if len(suggestions) >= 3:
            break
        if key == "attendance" and val < 85:
            suggestions.append(
                "Prioritize daily class attendance (aim for at least 75% first) using morning reminders and a fixed weekly schedule."
                if val < 65
                else "Boost attendance above 85% by planning ahead for busy days and reviewing missed lecture notes within 24 hours."
            )
        elif key == "testMarks" and val < 85:
            suggestions.append(
                "Schedule 30-minute daily revision blocks and solve past practice tests to strengthen core exam concepts."
                if val < 60
                else "Review mistakes from recent quizzes and focus extra study time on your lowest-scoring topics before exams."
            )
        elif key == "assignments" and val < 85:
            suggestions.append(
                "Break each assignment into small daily tasks and set calendar deadlines 2 days before the official due date."
                if val < 65
                else "Maintain a weekly homework checklist to push assignment completion above 90% and protect easy coursework points."
            )

    stretch = [
        "Keep up your consistency by doing a 15-minute weekly review of upcoming classes and deadlines.",
        "Join or lead a peer study group to reinforce your knowledge by explaining concepts to classmates.",
        "Challenge yourself with optional bonus exercises or practice problems to stay ahead of the curve.",
    ]
    for tip in stretch:
        if len(suggestions) >= 3:
            break
        if tip not in suggestions:
            suggestions.append(tip)

    if risk_level == "High" and len(suggestions) == 3:
        suggestions[2] = (
            "Meet with your instructor or academic advisor this week to create a 2-week recovery plan."
        )

    return suggestions


def build_local_study_plan(attendance, test_marks, assignments, risk_level):
    """Generate a structured 3-step study improvement plan when offline."""
    weakest = min(
        [
            ("Attendance", attendance),
            ("Test Preparation", test_marks),
            ("Assignment Tracking", assignments),
        ],
        key=lambda item: item[1],
    )[0]

    if risk_level == "High":
        return [
            {
                "phase": "Week 1 (Stabilize)",
                "focus": f"Fix {weakest}",
                "action": "Commit to attending every class, list all missing work, and block 45 minutes daily for catch-up.",
            },
            {
                "phase": "Week 2 (Rebuild)",
                "focus": "Core Concept Practice",
                "action": "Complete 2 timed practice quizzes on weak topics and review errors with a teacher or peer.",
            },
            {
                "phase": "Week 3+ (Sustain)",
                "focus": "Weekly Check-ins",
                "action": "Submit assignments 48 hours early and review class notes every Sunday evening.",
            },
        ]
    if risk_level == "Medium":
        return [
            {
                "phase": "Days 1-3 (Audit)",
                "focus": f"Target {weakest}",
                "action": "Identify the top 2 chapters or habits pulling down your score and set measurable weekly goals.",
            },
            {
                "phase": "Week 1-2 (Practice)",
                "focus": "Active Recall",
                "action": "Use 25-minute Pomodoro study blocks 4 days a week with self-testing at the end of each session.",
            },
            {
                "phase": "Ongoing (Level Up)",
                "focus": "Consistency",
                "action": "Keep attendance above 85% and finish coursework before the weekend to raise your score past 75.",
            },
        ]
    return [
        {
            "phase": "Weekly Routine",
            "focus": "Maintain Momentum",
            "action": "Keep a 15-minute Sunday planner to lock in class attendance and upcoming assignment deadlines.",
        },
        {
            "phase": "Bi-Weekly",
            "focus": "Deep Mastery",
            "action": "Summarize key concepts in your own words or teach a topic to a study partner.",
        },
        {
            "phase": "Exam Prep",
            "focus": "Stretch Goals",
            "action": "Tackle advanced practice problems early so exam weeks stay calm and predictable.",
        },
    ]


def call_gemini_api(name, attendance, test_marks, assignments, local_result, api_key):
    """Call Google Gemini API securely from the backend and return parsed JSON."""
    gemini_url = os.environ.get("GEMINI_API_URL", DEFAULT_GEMINI_URL)

    prompt = f"""
You are an encouraging, practical academic success advisor for a student dashboard.

Analyze this student's academic metrics:
- Student Name: {name}
- Attendance: {attendance}%
- Test Marks: {test_marks}%
- Assignment Completion: {assignments}%
- Computed Weighted Score (30% Attendance + 40% Test Marks + 30% Assignments): {local_result['score']}/100
- Assigned Academic Risk Level: {local_result['riskLevel']} Risk

Return a JSON object with these exact fields:
1. "analysis": A concise, personalized 2-3 sentence performance analysis referencing {name}'s actual numbers.
2. "riskExplanation": A clear 1-2 sentence explanation of why {name} is classified as {local_result['riskLevel']} Risk based on their score ({local_result['score']}/100) and individual metrics.
3. "suggestions": An array of EXACTLY 3 specific, actionable improvement suggestions tailored to their attendance, test marks, and assignment completion.
4. "studyPlan": An array of EXACTLY 3 step-by-step study plan items, each with keys "phase" (e.g. "Week 1"), "focus" (short title), and "action" (1 concrete sentence).
""".strip()

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.4,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "analysis": {"type": "STRING"},
                    "riskExplanation": {"type": "STRING"},
                    "suggestions": {
                        "type": "ARRAY",
                        "items": {"type": "STRING"},
                    },
                    "studyPlan": {
                        "type": "ARRAY",
                        "items": {
                            "type": "OBJECT",
                            "properties": {
                                "phase": {"type": "STRING"},
                                "focus": {"type": "STRING"},
                                "action": {"type": "STRING"},
                            },
                            "required": ["phase", "focus", "action"],
                        },
                    },
                },
                "required": ["analysis", "riskExplanation", "suggestions", "studyPlan"],
            },
        },
    }

    req = urllib.request.Request(
        gemini_url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=15) as resp:
        raw_body = resp.read().decode("utf-8")

    data = json.loads(raw_body)
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(text)

    analysis = str(parsed.get("analysis", "")).strip()
    risk_explanation = str(parsed.get("riskExplanation", "")).strip()
    suggestions = [
        str(item).strip()
        for item in parsed.get("suggestions", [])
        if str(item).strip()
    ][:3]

    raw_plan = parsed.get("studyPlan", [])
    study_plan = []
    for step in raw_plan[:3]:
        if isinstance(step, dict):
            phase = str(step.get("phase", "")).strip()
            focus = str(step.get("focus", "")).strip()
            action = str(step.get("action", "")).strip()
            if phase and focus and action:
                study_plan.append({"phase": phase, "focus": focus, "action": action})

    if not analysis or not risk_explanation or len(suggestions) < 3 or len(study_plan) < 3:
        raise ValueError("Incomplete structured response from Gemini API")

    return {
        "analysis": analysis,
        "riskExplanation": risk_explanation,
        "suggestions": suggestions,
        "studyPlan": study_plan,
    }


class StudentSuccessHandler(BaseHTTPRequestHandler):
    """HTTP handler serving static assets and /api/* endpoints."""

    def log_message(self, format, *args):
        # Clean console log without ever printing request headers or secrets
        print(f"[Server] {self.address_string()} - {format % args}", flush=True)

    def send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _serve_get_or_head(self, send_body=True):
        parsed_path = urlparse(self.path).path

        if parsed_path == "/api/health":
            payload = {
                "status": "ok",
                "geminiConfigured": bool(get_gemini_api_key()),
            }
            if send_body:
                self.send_json(200, payload)
            else:
                body = json.dumps(payload).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
            return

        if parsed_path in PUBLIC_FILES:
            filename, content_type = PUBLIC_FILES[parsed_path]
            file_path = os.path.join(BASE_DIR, filename)
            if not os.path.isfile(file_path):
                self.send_error(404, "File not found")
                return
            with open(file_path, "rb") as f:
                content = f.read()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            if send_body:
                self.wfile.write(content)
            return

        # Block .env, server.py, .gitignore, and any unknown paths
        self.send_error(404, "Not Found")

    def do_GET(self):
        self._serve_get_or_head(send_body=True)

    def do_HEAD(self):
        self._serve_get_or_head(send_body=False)

    def do_POST(self):
        parsed_path = urlparse(self.path).path
        if parsed_path != "/api/analyze":
            self.send_json(404, {"error": "Endpoint not found"})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length <= 0 or content_length > 16384:
                self.send_json(400, {"error": "Invalid request payload size"})
                return
            raw_body = self.rfile.read(content_length).decode("utf-8")
            body = json.loads(raw_body)
        except Exception:
            self.send_json(400, {"error": "Invalid JSON body"})
            return

        name = str(body.get("name", "")).strip()
        if not name:
            self.send_json(400, {"error": "Student name is required"})
            return

        try:
            attendance = round(float(body.get("attendance")))
            test_marks = round(float(body.get("testMarks")))
            assignments = round(float(body.get("assignments")))
        except (TypeError, ValueError):
            self.send_json(400, {"error": "Metrics must be numeric values"})
            return

        for label, val in (
            ("attendance", attendance),
            ("testMarks", test_marks),
            ("assignments", assignments),
        ):
            if val < 0 or val > 100:
                self.send_json(400, {"error": f"{label} must be between 0 and 100"})
                return

        local_result = compute_local_prediction(name, attendance, test_marks, assignments)
        api_key = get_gemini_api_key()

        if not api_key:
            self.send_json(
                200,
                {
                    **local_result,
                    "source": "local",
                    "fallbackReason": "GEMINI_API_KEY is not configured in .env",
                },
            )
            return

        try:
            ai_result = call_gemini_api(
                name, attendance, test_marks, assignments, local_result, api_key
            )
            self.send_json(
                200,
                {
                    "score": local_result["score"],
                    "riskLevel": local_result["riskLevel"],
                    **ai_result,
                    "source": "gemini",
                },
            )
        except (
            urllib.error.URLError,
            urllib.error.HTTPError,
            socket.timeout,
            TimeoutError,
            OSError,
            ValueError,
            KeyError,
            json.JSONDecodeError,
        ) as exc:
            # Never expose raw API keys or sensitive internals; fall back cleanly
            print(f"[Server] Gemini unavailable ({type(exc).__name__}), using local fallback.", flush=True)
            self.send_json(
                200,
                {
                    **local_result,
                    "source": "local",
                    "fallbackReason": "Gemini API unavailable; using local prediction logic",
                },
            )


class CloudRunHTTPServer(ThreadingHTTPServer):
    """Threaded HTTP server configured with socket reuse for Cloud Run containers."""

    allow_reuse_address = True


def main():
    load_env_file(os.path.join(BASE_DIR, ".env"))
    port = int(os.environ.get("PORT", "8080"))
    host = os.environ.get("HOST", "0.0.0.0")
    server = CloudRunHTTPServer((host, port), StudentSuccessHandler)

    def handle_sigterm(signum, frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, handle_sigterm)

    key_status = "Configured" if get_gemini_api_key() else "Not configured (Local fallback active)"
    print(f"Student Success AI running at http://{host}:{port}/", flush=True)
    print(f"Gemini API Key status: {key_status}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...", flush=True)
        server.server_close()


if __name__ == "__main__":
    main()
