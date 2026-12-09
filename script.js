/* ==========================================================================
   Student Success AI - JavaScript Logic
   Beginner-friendly, well-commented code with zero external dependencies
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. Sample Data & Quick Presets (for demonstration)
// --------------------------------------------------------------------------
const SAMPLE_STUDENTS = [
  { id: 1, name: "Aarav Sharma", attendance: 92, testMarks: 88, assignments: 94 },
  { id: 2, name: "Liam Chen", attendance: 86, testMarks: 82, assignments: 84 },
  { id: 3, name: "Maya Patel", attendance: 74, testMarks: 68, assignments: 72 },
  { id: 4, name: "Noah Kim", attendance: 78, testMarks: 58, assignments: 65 },
  { id: 5, name: "Sofia Rodriguez", attendance: 54, testMarks: 46, assignments: 50 },
  { id: 6, name: "Zara Ali", attendance: 45, testMarks: 38, assignments: 40 }
];

const QUICK_PRESETS = {
  low: { name: "Priya Nair", attendance: 91, testMarks: 86, assignments: 92 },
  medium: { name: "Ethan Brooks", attendance: 72, testMarks: 64, assignments: 70 },
  high: { name: "Lucas Vance", attendance: 52, testMarks: 41, assignments: 48 }
};

// Risk colors used consistently across badges and charts
const RISK_COLORS = {
  Low: "#10b981",
  Medium: "#f59e0b",
  High: "#ef4444"
};

// Application state
let students = [];
let activeStudentId = null;
let cohortBarRegions = []; // Stores bar hit-boxes so clicking a bar selects that student

// --------------------------------------------------------------------------
// 2. DOM Elements (References to HTML tags we will read/update)
// --------------------------------------------------------------------------
const form = document.getElementById("predictorForm");
const nameInput = document.getElementById("studentName");

const attendanceInput = document.getElementById("attendance");
const attendanceRange = document.getElementById("attendanceRange");
const attendanceChip = document.getElementById("attendanceChip");

const testMarksInput = document.getElementById("testMarks");
const testMarksRange = document.getElementById("testMarksRange");
const testMarksChip = document.getElementById("testMarksChip");

const assignmentsInput = document.getElementById("assignments");
const assignmentsRange = document.getElementById("assignmentsRange");
const assignmentsChip = document.getElementById("assignmentsChip");

const nameError = document.getElementById("nameError");
const attendanceError = document.getElementById("attendanceError");
const testMarksError = document.getElementById("testMarksError");
const assignmentsError = document.getElementById("assignmentsError");

const resultStudentName = document.getElementById("resultStudentName");
const resultSummary = document.getElementById("resultSummary");
const riskBadge = document.getElementById("riskBadge");
const resultScoreValue = document.getElementById("resultScoreValue");
const aiStatusPill = document.getElementById("aiStatusPill");
const analysisSourcePill = document.getElementById("analysisSourcePill");
const riskExplanationText = document.getElementById("riskExplanationText");
const studyPlanList = document.getElementById("studyPlanList");
const predictBtn = document.getElementById("predictBtn");

const breakdownAttendance = document.getElementById("breakdownAttendance");
const breakdownTestMarks = document.getElementById("breakdownTestMarks");
const breakdownAssignments = document.getElementById("breakdownAssignments");
const barAttendance = document.getElementById("barAttendance");
const barTestMarks = document.getElementById("barTestMarks");
const barAssignments = document.getElementById("barAssignments");

const suggestionsList = document.getElementById("suggestionsList");
const studentTableBody = document.getElementById("studentTableBody");
const riskFilter = document.getElementById("riskFilter");
const resetDataBtn = document.getElementById("resetDataBtn");

const kpiTotalStudents = document.getElementById("kpiTotalStudents");
const kpiAvgScore = document.getElementById("kpiAvgScore");
const kpiLowRiskRate = document.getElementById("kpiLowRiskRate");
const kpiAtRiskCount = document.getElementById("kpiAtRiskCount");

const riskLegend = document.getElementById("riskLegend");

// Canvas references
const scoreGaugeCanvas = document.getElementById("scoreGaugeCanvas");
const comparisonChartCanvas = document.getElementById("comparisonChartCanvas");
const riskDistributionCanvas = document.getElementById("riskDistributionCanvas");
const cohortScoresCanvas = document.getElementById("cohortScoresCanvas");

// --------------------------------------------------------------------------
// 3. Core Prediction & Suggestion Logic
// --------------------------------------------------------------------------

/**
 * Predicts a student's overall score and academic risk level.
 * Formula: 30% Attendance + 40% Test Marks + 30% Assignments
 */
function predictPerformance(attendance, testMarks, assignments) {
  const score = Math.round(
    attendance * 0.30 + testMarks * 0.40 + assignments * 0.30
  );

  let riskLevel = "Low";
  let summary = "Strong academic indicators across attendance, exams, and coursework.";

  // Check High Risk thresholds first
  if (score < 50 || attendance < 60 || testMarks < 40 || assignments < 45) {
    riskLevel = "High";
    summary =
      "Immediate academic support recommended due to low overall score or critical gaps.";
  } else if (score < 75 || attendance < 75 || testMarks < 65 || assignments < 70) {
    riskLevel = "Medium";
    summary =
      "Moderate risk detected. Targeted improvements in weaker areas can lift performance.";
  }

  return { score, riskLevel, summary };
}

/**
 * Generates exactly 3 tailored improvement suggestions based on weakest metrics.
 */
function generateSuggestions(attendance, testMarks, assignments, riskLevel) {
  const suggestions = [];

  // Rank metrics from lowest to highest so we address the biggest gaps first
  const metrics = [
    { key: "attendance", value: attendance },
    { key: "testMarks", value: testMarks },
    { key: "assignments", value: assignments }
  ].sort((a, b) => a.value - b.value);

  for (const metric of metrics) {
    if (suggestions.length >= 3) break;

    if (metric.key === "attendance" && metric.value < 85) {
      suggestions.push(
        metric.value < 65
          ? "Prioritize daily class attendance (aim for at least 75% first) using morning reminders and a fixed weekly schedule."
          : "Boost attendance above 85% by planning ahead for busy days and reviewing missed lecture notes within 24 hours."
      );
    } else if (metric.key === "testMarks" && metric.value < 85) {
      suggestions.push(
        metric.value < 60
          ? "Schedule 30-minute daily revision blocks and solve past practice tests to strengthen core exam concepts."
          : "Review mistakes from recent quizzes and focus extra study time on your lowest-scoring topics before exams."
      );
    } else if (metric.key === "assignments" && metric.value < 85) {
      suggestions.push(
        metric.value < 65
          ? "Break each assignment into small daily tasks and set calendar deadlines 2 days before the official due date."
          : "Maintain a weekly homework checklist to push assignment completion above 90% and protect easy coursework points."
      );
    }
  }

  // Fallback / stretch suggestions when a student already scores well (ensure always 3 items)
  const stretchSuggestions = [
    "Keep up your consistency by doing a 15-minute weekly review of upcoming classes and deadlines.",
    "Join or lead a peer study group to reinforce your knowledge by explaining concepts to classmates.",
    "Challenge yourself with optional bonus exercises or practice problems to stay ahead of the curve."
  ];

  let idx = 0;
  while (suggestions.length < 3 && idx < stretchSuggestions.length) {
    const candidate = stretchSuggestions[idx];
    if (!suggestions.includes(candidate)) {
      suggestions.push(candidate);
    }
    idx += 1;
  }

  // If High Risk and somehow needs extra urgency note, ensure suggestions reflect support
  if (riskLevel === "High" && suggestions.length === 3) {
    suggestions[2] =
      "Meet with your instructor or academic advisor this week to create a 2-week recovery plan.";
  }

  return suggestions;
}

function buildLocalRiskExplanation(attendance, testMarks, assignments, score, riskLevel) {
  if (riskLevel === "High") {
    const reasons = [];
    if (score < 50) reasons.push(`weighted score (${score}/100) is below 50`);
    if (attendance < 60) reasons.push(`attendance (${attendance}%) is below 60%`);
    if (testMarks < 40) reasons.push(`test marks (${testMarks}%) are below 40%`);
    if (assignments < 45) reasons.push(`assignments (${assignments}%) are below 45%`);
    return `Classified as High Risk because ${reasons.join("; ")}.`;
  }

  if (riskLevel === "Medium") {
    const reasons = [];
    if (score < 75) reasons.push(`weighted score (${score}/100) is below 75`);
    if (attendance < 75) reasons.push(`attendance (${attendance}%) is below 75%`);
    if (testMarks < 65) reasons.push(`test marks (${testMarks}%) are below 65%`);
    if (assignments < 70) reasons.push(`assignments (${assignments}%) are below 70%`);
    return `Classified as Medium Risk because ${reasons.join("; ")}.`;
  }

  return `Classified as Low Risk because the weighted score (${score}/100) is 75 or higher and all three metrics meet healthy academic targets.`;
}

function buildLocalStudyPlan(attendance, testMarks, assignments, riskLevel) {
  const weakest = [
    { label: "Attendance", value: attendance },
    { label: "Test Preparation", value: testMarks },
    { label: "Assignment Tracking", value: assignments }
  ].sort((a, b) => a.value - b.value)[0].label;

  if (riskLevel === "High") {
    return [
      {
        phase: "Week 1 (Stabilize)",
        focus: `Fix ${weakest}`,
        action: "Attend every scheduled class, list missing work, and block 45 minutes daily for catch-up."
      },
      {
        phase: "Week 2 (Rebuild)",
        focus: "Core Practice",
        action: "Complete 2 timed practice quizzes on weak topics and review every mistake."
      },
      {
        phase: "Week 3+ (Sustain)",
        focus: "Weekly Check-ins",
        action: "Submit assignments 48 hours early and review class notes every Sunday."
      }
    ];
  }

  if (riskLevel === "Medium") {
    return [
      {
        phase: "Days 1-3 (Audit)",
        focus: `Target ${weakest}`,
        action: "Identify the top 2 chapters or habits lowering your score and set weekly goals."
      },
      {
        phase: "Week 1-2 (Practice)",
        focus: "Active Recall",
        action: "Use 25-minute Pomodoro study blocks 4 days a week with short self-quizzes."
      },
      {
        phase: "Ongoing (Level Up)",
        focus: "Consistency",
        action: "Keep attendance above 85% and complete coursework before the weekend."
      }
    ];
  }

  return [
    {
      phase: "Weekly Routine",
      focus: "Maintain Momentum",
      action: "Spend 15 minutes every Sunday planning classes and upcoming deadlines."
    },
    {
      phase: "Bi-Weekly",
      focus: "Deep Mastery",
      action: "Summarize concepts in your own words or review topics with a study partner."
    },
    {
      phase: "Exam Prep",
      focus: "Stretch Goals",
      action: "Practice bonus problems early so exam weeks stay stress-free."
    }
  ];
}

// --------------------------------------------------------------------------
// 4. Helper Functions for Data & Validation
// --------------------------------------------------------------------------

function createStudentRecord(id, name, attendance, testMarks, assignments, aiData = null) {
  const prediction = predictPerformance(attendance, testMarks, assignments);
  const score = aiData && typeof aiData.score === "number" ? aiData.score : prediction.score;
  const riskLevel = (aiData && aiData.riskLevel) || prediction.riskLevel;
  const summary = (aiData && aiData.analysis) || prediction.summary;
  const riskExplanation =
    (aiData && aiData.riskExplanation) ||
    buildLocalRiskExplanation(attendance, testMarks, assignments, score, riskLevel);
  const suggestions =
    aiData && Array.isArray(aiData.suggestions) && aiData.suggestions.length === 3
      ? aiData.suggestions
      : generateSuggestions(attendance, testMarks, assignments, riskLevel);
  const studyPlan =
    aiData && Array.isArray(aiData.studyPlan) && aiData.studyPlan.length > 0
      ? aiData.studyPlan
      : buildLocalStudyPlan(attendance, testMarks, assignments, riskLevel);
  const source = (aiData && aiData.source) || "local";

  return {
    id,
    name: name.trim(),
    attendance,
    testMarks,
    assignments,
    score,
    riskLevel,
    summary,
    riskExplanation,
    suggestions,
    studyPlan,
    source
  };
}

function loadSampleData() {
  students = SAMPLE_STUDENTS.map((item) =>
    createStudentRecord(
      item.id,
      item.name,
      item.attendance,
      item.testMarks,
      item.assignments
    )
  );
  activeStudentId = students[0].id;
  riskFilter.value = "all";
  syncFormWithStudent(students[0]);
  renderAll();
}

function syncFormWithStudent(student) {
  nameInput.value = student.name;
  setMetricPair(attendanceInput, attendanceRange, attendanceChip, student.attendance);
  setMetricPair(testMarksInput, testMarksRange, testMarksChip, student.testMarks);
  setMetricPair(assignmentsInput, assignmentsRange, assignmentsChip, student.assignments);
  clearErrors();
}

function setMetricPair(numberEl, rangeEl, chipEl, value) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  numberEl.value = clamped;
  rangeEl.value = clamped;
  chipEl.textContent = `${clamped}%`;
}

function clearErrors() {
  nameError.textContent = "";
  attendanceError.textContent = "";
  testMarksError.textContent = "";
  assignmentsError.textContent = "";
}

function validateInputs() {
  clearErrors();
  let isValid = true;

  const name = nameInput.value.trim();
  if (!name) {
    nameError.textContent = "Please enter the student's name.";
    isValid = false;
  }

  const fields = [
    { el: attendanceInput, errEl: attendanceError, label: "Attendance" },
    { el: testMarksInput, errEl: testMarksError, label: "Test marks" },
    { el: assignmentsInput, errEl: assignmentsError, label: "Assignments" }
  ];

  for (const field of fields) {
    const raw = field.el.value.trim();
    const num = Number(raw);
    if (raw === "" || Number.isNaN(num) || num < 0 || num > 100) {
      field.errEl.textContent = `${field.label} must be a number between 0 and 100.`;
      isValid = false;
    }
  }

  return isValid;
}

function getActiveStudent() {
  return students.find((s) => s.id === activeStudentId) || students[0] || null;
}

// --------------------------------------------------------------------------
// 5. UI Rendering Functions
// --------------------------------------------------------------------------

function renderAll() {
  const activeStudent = getActiveStudent();
  renderKPIs();
  renderResultCard(activeStudent);
  renderStudentTable();
  renderCharts(activeStudent);
}

function renderKPIs() {
  const total = students.length;
  kpiTotalStudents.textContent = total;

  if (total === 0) {
    kpiAvgScore.textContent = "0%";
    kpiLowRiskRate.textContent = "0%";
    kpiAtRiskCount.textContent = "0";
    return;
  }

  const avgScore = Math.round(
    students.reduce((sum, s) => sum + s.score, 0) / total
  );
  const lowCount = students.filter((s) => s.riskLevel === "Low").length;
  const atRiskCount = students.filter(
    (s) => s.riskLevel === "Medium" || s.riskLevel === "High"
  ).length;
  const lowRate = Math.round((lowCount / total) * 100);

  kpiAvgScore.textContent = `${avgScore}%`;
  kpiLowRiskRate.textContent = `${lowRate}%`;
  kpiAtRiskCount.textContent = atRiskCount;
}

function getMetricColor(value) {
  if (value >= 75) return RISK_COLORS.Low;
  if (value >= 55) return RISK_COLORS.Medium;
  return RISK_COLORS.High;
}

function renderResultCard(student) {
  if (!student) {
    resultStudentName.textContent = "No Student Selected";
    resultSummary.textContent = "Add a student using the form to see predictions.";
    riskBadge.textContent = "—";
    riskBadge.className = "risk-badge";
    resultScoreValue.textContent = "0";
    analysisSourcePill.textContent = "Local Logic";
    analysisSourcePill.className = "source-pill";
    riskExplanationText.textContent = "";
    suggestionsList.innerHTML = "";
    studyPlanList.innerHTML = "";
    return;
  }

  resultStudentName.textContent = student.name;
  resultSummary.textContent = student.summary;
  resultScoreValue.textContent = student.score;

  // Source pill (Gemini AI vs Local Logic)
  if (student.source === "gemini") {
    analysisSourcePill.textContent = "Powered by Gemini AI";
    analysisSourcePill.className = "source-pill source-gemini";
  } else {
    analysisSourcePill.textContent = "Local Prediction Logic";
    analysisSourcePill.className = "source-pill";
  }

  // Risk badge styling
  riskBadge.textContent = `${student.riskLevel} Risk`;
  riskBadge.className = `risk-badge risk-${student.riskLevel.toLowerCase()}`;

  // Progress bars breakdown
  breakdownAttendance.textContent = `${student.attendance}%`;
  barAttendance.style.width = `${student.attendance}%`;
  barAttendance.style.backgroundColor = getMetricColor(student.attendance);

  breakdownTestMarks.textContent = `${student.testMarks}%`;
  barTestMarks.style.width = `${student.testMarks}%`;
  barTestMarks.style.backgroundColor = getMetricColor(student.testMarks);

  breakdownAssignments.textContent = `${student.assignments}%`;
  barAssignments.style.width = `${student.assignments}%`;
  barAssignments.style.backgroundColor = getMetricColor(student.assignments);

  // Risk explanation
  riskExplanationText.textContent = student.riskExplanation;

  // 3 Improvement Suggestions
  suggestionsList.innerHTML = "";
  student.suggestions.forEach((tip, index) => {
    const li = document.createElement("li");

    const stepBadge = document.createElement("span");
    stepBadge.className = "suggestion-step";
    stepBadge.textContent = String(index + 1);

    const textSpan = document.createElement("span");
    textSpan.textContent = tip;

    li.appendChild(stepBadge);
    li.appendChild(textSpan);
    suggestionsList.appendChild(li);
  });

  // Personalized Study Improvement Plan
  studyPlanList.innerHTML = "";
  student.studyPlan.forEach((step) => {
    const card = document.createElement("div");
    card.className = "study-plan-card";

    const phaseEl = document.createElement("span");
    phaseEl.className = "study-plan-phase";
    phaseEl.textContent = step.phase;

    const focusEl = document.createElement("strong");
    focusEl.className = "study-plan-focus";
    focusEl.textContent = step.focus;

    const actionEl = document.createElement("p");
    actionEl.className = "study-plan-action";
    actionEl.textContent = step.action;

    card.appendChild(phaseEl);
    card.appendChild(focusEl);
    card.appendChild(actionEl);
    studyPlanList.appendChild(card);
  });
}

function renderStudentTable() {
  const filterValue = riskFilter.value;
  const visibleStudents =
    filterValue === "all"
      ? students
      : students.filter((s) => s.riskLevel === filterValue);

  studentTableBody.innerHTML = "";

  if (visibleStudents.length === 0) {
    const emptyRow = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 7;
    td.style.textAlign = "center";
    td.style.color = "#64748b";
    td.style.padding = "24px";
    td.textContent = "No student records match the selected filter.";
    emptyRow.appendChild(td);
    studentTableBody.appendChild(emptyRow);
    return;
  }

  visibleStudents.forEach((student) => {
    const tr = document.createElement("tr");
    if (student.id === activeStudentId) {
      tr.classList.add("active-row");
    }

    tr.innerHTML = `
      <td><strong>${escapeHtml(student.name)}</strong></td>
      <td>${student.attendance}%</td>
      <td>${student.testMarks}%</td>
      <td>${student.assignments}%</td>
      <td><strong>${student.score}</strong> / 100</td>
      <td>
        <span class="table-risk-pill risk-${student.riskLevel.toLowerCase()}">
          ${student.riskLevel} Risk
        </span>
      </td>
      <td>
        <button type="button" class="btn-delete" data-id="${student.id}" aria-label="Remove ${escapeHtml(student.name)}">
          Remove
        </button>
      </td>
    `;

    // Clicking a row selects that student
    tr.addEventListener("click", () => {
      activeStudentId = student.id;
      syncFormWithStudent(student);
      renderAll();
    });

    // Clicking "Remove" deletes the student without triggering row selection
    const deleteBtn = tr.querySelector(".btn-delete");
    deleteBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      students = students.filter((s) => s.id !== student.id);
      if (activeStudentId === student.id) {
        activeStudentId = students.length > 0 ? students[0].id : null;
        if (activeStudentId) {
          syncFormWithStudent(students[0]);
        }
      }
      renderAll();
    });

    studentTableBody.appendChild(tr);
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// --------------------------------------------------------------------------
// 6. Custom Canvas Charts (Crisp Retina rendering, 100% Offline)
// --------------------------------------------------------------------------

/**
 * Prepares a canvas for sharp rendering on high-DPI (Retina) screens.
 */
function setupCanvas(canvas, fallbackWidth, fallbackHeight) {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(100, Math.round(rect.width || fallbackWidth));
  const height = Math.max(100, Math.round(rect.height || fallbackHeight));
  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  return { ctx, width, height };
}

function renderCharts(activeStudent) {
  drawScoreGauge(activeStudent);
  drawComparisonChart(activeStudent);
  drawRiskDistributionChart();
  drawCohortScoresChart();
}

/**
 * Chart 1: Circular Gauge for Active Student's Predicted Score
 */
function drawScoreGauge(student) {
  const { ctx, width, height } = setupCanvas(scoreGaugeCanvas, 170, 170);
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(cx, cy) - 14;
  const lineWidth = 14;

  // Background track
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  if (!student) return;

  const progress = Math.max(0, Math.min(100, student.score)) / 100;
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + Math.PI * 2 * progress;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = RISK_COLORS[student.riskLevel] || "#4f46e5";
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();
}

/**
 * Chart 2: Student Metrics vs. 80% Target Benchmark (Grouped Bar Chart)
 */
function drawComparisonChart(student) {
  const { ctx, width, height } = setupCanvas(comparisonChartCanvas, 460, 260);
  const pad = { top: 28, right: 78, bottom: 42, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
  ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  [0, 25, 50, 75, 100].forEach((tick) => {
    const y = pad.top + plotH - (tick / 100) * plotH;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.fillText(`${tick}%`, pad.left - 8, y);
  });

  if (student) {
    const items = [
      { label: "Attendance", value: student.attendance },
      { label: "Test Marks", value: student.testMarks },
      { label: "Assignments", value: student.assignments }
    ];

    const groupWidth = plotW / items.length;
    const barWidth = Math.min(48, groupWidth * 0.44);

    items.forEach((item, i) => {
      const centerX = pad.left + groupWidth * i + groupWidth / 2;
      const barH = (item.value / 100) * plotH;
      const x = centerX - barWidth / 2;
      const y = pad.top + plotH - barH;

      // Bar fill
      ctx.fillStyle = getMetricColor(item.value);
      drawRoundedTopRect(ctx, x, y, barWidth, barH, 6);
      ctx.fill();

      // Value label above bar
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${item.value}%`, centerX, y - 10);

      // X-axis label
      ctx.fillStyle = "#475569";
      ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(item.label, centerX, pad.top + plotH + 20);
    });
  }

  // Target 80% dashed benchmark line + right-margin label (never overlaps bars)
  const targetY = pad.top + plotH - (80 / 100) * plotH;
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(pad.left, targetY);
  ctx.lineTo(pad.left + plotW, targetY);
  ctx.strokeStyle = "#4f46e5";
  ctx.lineWidth = 1.75;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#4f46e5";
  ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Target 80%", pad.left + plotW + 8, targetY);
}

/**
 * Chart 3: Cohort Risk Distribution (Donut Chart + Legend)
 */
function drawRiskDistributionChart() {
  const { ctx, width, height } = setupCanvas(riskDistributionCanvas, 240, 240);

  const counts = {
    Low: students.filter((s) => s.riskLevel === "Low").length,
    Medium: students.filter((s) => s.riskLevel === "Medium").length,
    High: students.filter((s) => s.riskLevel === "High").length
  };
  const total = students.length;

  // Update HTML Legend
  riskLegend.innerHTML = "";
  ["Low", "Medium", "High"].forEach((level) => {
    const count = counts[level];
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="legend-left">
        <span class="legend-dot" style="background:${RISK_COLORS[level]}"></span>
        <span>${level} Risk</span>
      </span>
      <strong>${count} (${pct}%)</strong>
    `;
    riskLegend.appendChild(li);
  });

  const cx = width / 2;
  const cy = height / 2;
  const outerR = Math.min(cx, cy) - 14;
  const innerR = outerR * 0.6;

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    return;
  }

  let startAngle = -Math.PI / 2;
  ["Low", "Medium", "High"].forEach((level) => {
    const count = counts[level];
    if (count === 0) return;

    const sliceAngle = (count / total) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = RISK_COLORS[level];
    ctx.fill();

    startAngle = endAngle;
  });

  // Center text
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(total), cx, cy - 7);

  ctx.fillStyle = "#64748b";
  ctx.font = "11px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Students", cx, cy + 12);
}

/**
 * Chart 4: Cohort Success Scores (Interactive Bar Chart)
 */
function drawCohortScoresChart() {
  const { ctx, width, height } = setupCanvas(cohortScoresCanvas, 900, 280);
  cohortBarRegions = [];

  if (students.length === 0) {
    ctx.fillStyle = "#64748b";
    ctx.font = "14px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No students in records yet.", width / 2, height / 2);
    return;
  }

  const pad = { top: 28, right: 20, bottom: 52, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Grid lines
  ctx.font = "12px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  [0, 25, 50, 75, 100].forEach((tick) => {
    const y = pad.top + plotH - (tick / 100) * plotH;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.fillText(String(tick), pad.left - 8, y);
  });

  const step = plotW / students.length;
  const barW = Math.min(54, step * 0.56);

  students.forEach((student, index) => {
    const centerX = pad.left + step * index + step / 2;
    const barH = (student.score / 100) * plotH;
    const x = centerX - barW / 2;
    const y = pad.top + plotH - barH;
    const isSelected = student.id === activeStudentId;

    // Highlight border if selected
    if (isSelected) {
      ctx.fillStyle = "rgba(79, 70, 229, 0.12)";
      ctx.fillRect(x - 6, pad.top, barW + 12, plotH);
    }

    ctx.fillStyle = RISK_COLORS[student.riskLevel];
    drawRoundedTopRect(ctx, x, y, barW, barH, 6);
    ctx.fill();

    if (isSelected) {
      ctx.strokeStyle = "#312e81";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Store clickable region
    cohortBarRegions.push({
      id: student.id,
      x: x - 6,
      y: pad.top,
      w: barW + 12,
      h: plotH
    });

    // Score value above bar
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(student.score), centerX, y - 10);

    // First name or short name on X-axis so labels stay tidy
    const shortName = student.name.split(" ")[0].slice(0, 10);
    ctx.fillStyle = isSelected ? "#312e81" : "#475569";
    ctx.font = isSelected
      ? "bold 12px -apple-system, BlinkMacSystemFont, sans-serif"
      : "12px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(shortName, centerX, pad.top + plotH + 20);
  });
}

function drawRoundedTopRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

// --------------------------------------------------------------------------
// 7. Event Listeners (User Interactions)
// --------------------------------------------------------------------------

// Sync range sliders and number inputs
function bindSliderPair(numberEl, rangeEl, chipEl) {
  rangeEl.addEventListener("input", () => {
    numberEl.value = rangeEl.value;
    chipEl.textContent = `${rangeEl.value}%`;
  });

  numberEl.addEventListener("input", () => {
    const val = Number(numberEl.value);
    if (!Number.isNaN(val) && val >= 0 && val <= 100) {
      rangeEl.value = val;
      chipEl.textContent = `${val}%`;
    }
  });
}

bindSliderPair(attendanceInput, attendanceRange, attendanceChip);
bindSliderPair(testMarksInput, testMarksRange, testMarksChip);
bindSliderPair(assignmentsInput, assignmentsRange, assignmentsChip);

// Quick Preset buttons
document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const presetKey = btn.getAttribute("data-preset");
    const preset = QUICK_PRESETS[presetKey];
    if (!preset) return;

    nameInput.value = preset.name;
    setMetricPair(attendanceInput, attendanceRange, attendanceChip, preset.attendance);
    setMetricPair(testMarksInput, testMarksRange, testMarksChip, preset.testMarks);
    setMetricPair(assignmentsInput, assignmentsRange, assignmentsChip, preset.assignments);
    clearErrors();
  });
});

async function checkAiStatus() {
  if (window.location.protocol === "file:") {
    aiStatusPill.textContent = "Offline Local Mode";
    return;
  }
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("Health check failed");
    const data = await response.json();
    aiStatusPill.textContent = data.geminiConfigured
      ? "Gemini AI Connected"
      : "Local Fallback Mode (Add API Key in .env)";
  } catch {
    aiStatusPill.textContent = "Local Fallback Mode";
  }
}

async function analyzeWithBackend(name, attendance, testMarks, assignments) {
  if (window.location.protocol === "file:") {
    return null;
  }
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, attendance, testMarks, assignments })
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (data.source === "gemini") {
      aiStatusPill.textContent = "Gemini AI Connected";
    }
    return data;
  } catch {
    return null;
  }
}

// Predict Performance button (Form Submit)
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!validateInputs()) return;

  const name = nameInput.value.trim();
  const attendance = Math.round(Number(attendanceInput.value));
  const testMarks = Math.round(Number(testMarksInput.value));
  const assignments = Math.round(Number(assignmentsInput.value));

  predictBtn.disabled = true;
  predictBtn.textContent = "Analyzing Performance...";

  const aiData = await analyzeWithBackend(name, attendance, testMarks, assignments);

  predictBtn.disabled = false;
  predictBtn.textContent = "Predict Performance";

  // Update existing student if same name exists, otherwise add a new record
  const existing = students.find(
    (s) => s.name.toLowerCase() === name.toLowerCase()
  );

  if (existing) {
    const updated = createStudentRecord(
      existing.id,
      name,
      attendance,
      testMarks,
      assignments,
      aiData
    );
    students = students.map((s) => (s.id === existing.id ? updated : s));
    activeStudentId = updated.id;
  } else {
    const newId = Date.now();
    const newStudent = createStudentRecord(
      newId,
      name,
      attendance,
      testMarks,
      assignments,
      aiData
    );
    students.unshift(newStudent);
    activeStudentId = newId;
  }

  renderAll();
});

// Filter dropdown for table
riskFilter.addEventListener("change", renderStudentTable);

// Reset Sample Data button
resetDataBtn.addEventListener("click", loadSampleData);

// Clickable Cohort Bar Chart
cohortScoresCanvas.addEventListener("click", (event) => {
  const rect = cohortScoresCanvas.getBoundingClientRect();
  const clickX = event.clientX - rect.left;
  const clickY = event.clientY - rect.top;

  const hit = cohortBarRegions.find(
    (box) =>
      clickX >= box.x &&
      clickX <= box.x + box.w &&
      clickY >= box.y &&
      clickY <= box.y + box.h
  );

  if (hit) {
    const selected = students.find((s) => s.id === hit.id);
    if (selected) {
      activeStudentId = selected.id;
      syncFormWithStudent(selected);
      renderAll();
    }
  }
});

// Redraw charts cleanly when window resizes
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    renderCharts(getActiveStudent());
  }, 100);
});

// Initialize dashboard on page load
loadSampleData();
checkAiStatus();
