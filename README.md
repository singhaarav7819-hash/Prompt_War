# Student Success AI – Performance & Risk Predictor

A responsive full-stack web application that evaluates student academic metrics, predicts academic risk (**Low**, **Medium**, or **High**), visualizes performance trends through interactive dashboard charts, and generates personalized AI insights and study plans using the **Google Gemini API** — with seamless local fallback when offline or without an API key.

---

## Features

- **Student Performance Predictor**: Enter a student's name, attendance percentage, test marks, and assignment completion percentage using synced sliders and numeric inputs (with validation and one-click **Low / Medium / High Risk** presets).
- **Risk Classification & Score Gauge**: Calculates a weighted performance score (`30% Attendance + 40% Test Marks + 30% Assignments`) and classifies risk as **Low**, **Medium**, or **High Risk**.
- **Google Gemini AI Integration**:
  - Personalized student performance analysis
  - Clear explanation of why the student received their risk classification
  - **3 tailored improvement suggestions** based on attendance, test marks, and assignment completion
  - **3-step personalized study improvement plan**
- **Automatic Local Fallback**: Works 100% locally using rule-based prediction logic whenever a Gemini API key is not configured or the API is unavailable.
- **Interactive Analytics Dashboard**:
  - Top KPI summary cards (Students Tracked, Average Success Score, Low Risk Rate, Needs Attention)
  - Score Gauge (`<canvas>`) & metric progress bars
  - **Student vs. Target Benchmark (80%)** bar chart
  - **Cohort Risk Distribution** donut chart & legend
  - **Cohort Success Scores** clickable bar chart
- **Sample Data & Records Table**: Pre-loaded with 6 diverse sample students, filterable by risk level, with row click-to-inspect, delete, and **Reset Sample Data**.
- **Responsive Design**: Adapts cleanly across desktop, tablet, and mobile screens.

---

## Technologies Used

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, HTML5 `<canvas>`
- **Backend**: Python 3 standard library (`http.server.ThreadingHTTPServer`, `urllib.request`, `json`) — no external `pip` packages required
- **AI Model**: Google Gemini REST API (`gemini-3.5-flash-lite`)

---

## Project Structure

```text
Student-Success-AI/
├── index.html       # Dashboard structure and forms
├── styles.css       # Responsive styling and risk color themes
├── script.js        # Charts, UI state, validation, and API/local fallback logic
├── server.py        # Secure Python backend server & Gemini API integration
├── Dockerfile       # Container configuration for Google Cloud Run
├── .dockerignore    # Excludes .env and git metadata from container builds
├── .env.example     # Environment variable template (safe to commit)
├── .gitignore       # Excludes .env, Python cache, and macOS metadata
├── tests/\n│   └── test_server.py  # Automated backend tests\n├── .github/\n│   └── workflows/tests.yml # Run tests on GitHub Actions\n└── README.md        # Project documentation and setup guide
```

> **Note:** Your personal `.env` file stays only on your computer and is excluded by both `.gitignore` and `.dockerignore` so your API key is never pushed to GitHub or baked into a container image.

---

## Setup & Run Instructions

### Prerequisites
- **Python 3** (pre-installed on macOS, or download from [python.org](https://www.python.org/))
- *(Optional)* A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone the Repository
```bash
git clone https://github.com/singhaarav7819-hash/Prompt_War.git
cd Prompt_War
```

### 2. Configure Your Environment Variables (`.env`)
Copy the example file to create your local `.env` file:
```bash
cp .env.example .env
```
Open `.env` and paste your Gemini API key after `GEMINI_API_KEY=` (no quotes or extra spaces):
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=8080
```
*(If you leave `GEMINI_API_KEY` empty, the app still runs cleanly in **Local Fallback Mode**.)*

### 3. Start the Backend Server
```bash
python3 server.py
```
You should see:
```text
Student Success AI running at http://0.0.0.0:8080/
Gemini API Key status: Configured
```

### 4. Open in Your Browser
Visit **`http://127.0.0.1:8080/`** in Chrome, Safari, or any modern browser.

To verify the backend health endpoint directly:
```bash
curl http://127.0.0.1:8080/api/health
```
Expected response when configured:
```json
{"status": "ok", "geminiConfigured": true}
```

---

## Automated Tests\n\nRun the standard-library test suite from the repository root:\n\n```bash\npython3 -m unittest discover -s tests -v\n```\n\nThe tests cover weighted scoring, all three risk levels, suggestions and study-plan output, health GET/HEAD, private-file protection, invalid requests, and local fallback when Gemini is unavailable. GitHub Actions runs this suite on pushes to the improvement branch and main, and on pull requests to main.\n\n---\n\n## Deploying to Google Cloud Run

This project is ready for **Google Cloud Run** using the included `Dockerfile`:
- `server.py` listens on `0.0.0.0` and automatically uses the `PORT` environment variable provided by Cloud Run (`8080` by default).
- `.dockerignore` ensures `.env` is never packaged into the container image.
- Pass `GEMINI_API_KEY` securely as a Cloud Run environment variable at deploy time (or configure it in the Cloud Run Console under **Variables & Secrets**):

```bash
gcloud run deploy student-success-ai \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

---

## Security Practices

- **`.env` is gitignored & dockerignored**: Secret keys are never committed to GitHub or included in container images.
- **Backend-only API calls**: All requests to the Gemini API happen inside `server.py`; the frontend (`script.js`) never sees or stores your API key.
- **Static file allowlist**: `server.py` only serves `index.html`, `styles.css`, and `script.js`, returning `404` for `.env`, `.gitignore`, `Dockerfile`, and `server.py`.
