#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Paths
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const REPORTS_DIR = path.join(ROOT, 'reports');
const INPUT_PATH = path.join(DATA_DIR, 'analysis-results.json');

// Severity display config
const SEVERITY = {
  critical:   { icon: '\u{1F534}', marker: '\u{1F534}', label: 'Critical',   cssClass: 'sev-critical',   order: 0 },
  warning:    { icon: '\u{1F7E1}', marker: '\u{1F7E1}', label: 'Warning',    cssClass: 'sev-warning',    order: 1 },
  suggestion: { icon: '\u{1F535}', marker: '\u{1F535}', label: 'Suggestion', cssClass: 'sev-suggestion', order: 2 },
};

// Skill color palette
const SKILL_COLORS = {
  'Grammar':         '#4A90D9',
  'Writing':         '#5CB85C',
  'Reading':         '#F0AD4E',
  'Speaking':        '#9B59B6',
  'Listening':       '#1ABC9C',
  'Vocabulary':      '#F1C40F',
  'Exam/Assessment': '#E74C3C',
  'Exam Prep':       '#E74C3C',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function todayStamp() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sortFindingsBySeverity(findings) {
  return [...findings].sort((a, b) => {
    const orderA = SEVERITY[a.severity] ? SEVERITY[a.severity].order : 99;
    const orderB = SEVERITY[b.severity] ? SEVERITY[b.severity].order : 99;
    return orderA - orderB;
  });
}

function getSkillColor(skill) {
  if (!skill) return '#999';
  // Try exact match first
  if (SKILL_COLORS[skill]) return SKILL_COLORS[skill];
  // Try case-insensitive partial match
  const lower = skill.toLowerCase();
  for (const [key, color] of Object.entries(SKILL_COLORS)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return color;
    }
  }
  return '#999';
}

// Compute weeks for a date range (Monday-start calendar grid)
function computeCalendarWeeks(fromStr, toStr) {
  const from = new Date(fromStr + 'T00:00:00');
  const to = new Date(toStr + 'T00:00:00');

  // Rewind to Monday of the starting week
  const startDay = from.getDay();
  const mondayOffset = startDay === 0 ? -6 : 1 - startDay;
  const weekStart = new Date(from);
  weekStart.setDate(weekStart.getDate() + mondayOffset);

  const weeks = [];
  const cursor = new Date(weekStart);

  while (cursor <= to || weeks.length === 0) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const yyyy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      week.push({
        date: `${yyyy}-${mm}-${dd}`,
        dayOfMonth: cursor.getDate(),
        month: cursor.getMonth(),
        year: cursor.getFullYear(),
        inRange: cursor >= from && cursor <= to,
        isWeekend: d >= 5,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  }

  return weeks;
}

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------

function buildCSS() {
  return `
    :root {
      --clr-critical: #E74C3C;
      --clr-warning: #F0AD4E;
      --clr-suggestion: #3498DB;
      --clr-bg: #f5f6fa;
      --clr-card: #ffffff;
      --clr-text: #2c3e50;
      --clr-text-light: #7f8c8d;
      --clr-border: #e1e4e8;
      --clr-accent: #4A90D9;
      --radius: 8px;
      --shadow: 0 2px 8px rgba(0,0,0,0.08);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    html {
      font-size: 16px;
      scroll-behavior: smooth;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: var(--clr-bg);
      color: var(--clr-text);
      line-height: 1.6;
      padding: 0;
    }

    /* Layout */
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 24px 20px;
    }

    /* Header */
    .report-header {
      background: linear-gradient(135deg, #2c3e50, #34495e);
      color: white;
      padding: 32px 24px;
      border-radius: var(--radius);
      margin-bottom: 24px;
    }

    .report-header h1 {
      font-size: 1.75rem;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .report-header .meta {
      font-size: 0.9rem;
      opacity: 0.85;
    }

    .report-header .meta span {
      margin-right: 20px;
    }

    /* Summary cards */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .summary-card {
      background: var(--clr-card);
      border-radius: var(--radius);
      padding: 20px;
      box-shadow: var(--shadow);
      text-align: center;
      border-top: 4px solid var(--clr-accent);
    }

    .summary-card.critical { border-top-color: var(--clr-critical); }
    .summary-card.warning { border-top-color: var(--clr-warning); }
    .summary-card.suggestion { border-top-color: var(--clr-suggestion); }
    .summary-card.total { border-top-color: #2c3e50; }

    .summary-card .card-value {
      font-size: 2.2rem;
      font-weight: 700;
      line-height: 1.2;
    }

    .summary-card .card-label {
      font-size: 0.85rem;
      color: var(--clr-text-light);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-top: 4px;
    }

    .summary-card.critical .card-value { color: var(--clr-critical); }
    .summary-card.warning .card-value { color: var(--clr-warning); }
    .summary-card.suggestion .card-value { color: var(--clr-suggestion); }

    /* Classes overview */
    .classes-overview {
      background: var(--clr-card);
      border-radius: var(--radius);
      padding: 20px 24px;
      box-shadow: var(--shadow);
      margin-bottom: 24px;
    }

    .classes-overview h2 {
      font-size: 1.2rem;
      margin-bottom: 12px;
    }

    .class-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .class-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--clr-bg);
      border: 1px solid var(--clr-border);
      border-radius: 20px;
      padding: 6px 16px;
      font-size: 0.9rem;
      cursor: pointer;
      text-decoration: none;
      color: var(--clr-text);
      transition: background 0.15s, box-shadow 0.15s;
    }

    .class-chip:hover {
      background: #e8edf3;
      box-shadow: 0 1px 4px rgba(0,0,0,0.1);
    }

    .class-chip .chip-name {
      font-weight: 600;
    }

    .class-chip .chip-count {
      color: var(--clr-text-light);
      font-size: 0.8rem;
    }

    /* Section */
    .section {
      margin-bottom: 24px;
    }

    .section-title {
      font-size: 1.3rem;
      font-weight: 700;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 2px solid var(--clr-border);
    }

    /* Skill legend */
    .skill-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }

    .skill-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.8rem;
    }

    .skill-legend-swatch {
      width: 14px;
      height: 14px;
      border-radius: 3px;
      flex-shrink: 0;
    }

    /* Calendar timeline */
    .timeline-wrapper {
      background: var(--clr-card);
      border-radius: var(--radius);
      padding: 20px;
      box-shadow: var(--shadow);
      margin-bottom: 20px;
      overflow-x: auto;
    }

    .timeline-wrapper h3 {
      font-size: 1.1rem;
      margin-bottom: 12px;
    }

    .calendar-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 3px;
      min-width: 500px;
    }

    .calendar-header-cell {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      color: var(--clr-text-light);
      text-align: center;
      padding: 4px 2px;
    }

    .calendar-cell {
      position: relative;
      min-height: 46px;
      border: 1px solid var(--clr-border);
      border-radius: 4px;
      padding: 3px 4px;
      font-size: 0.7rem;
      background: #fafafa;
    }

    .calendar-cell.out-of-range {
      background: #f0f0f0;
      opacity: 0.4;
    }

    .calendar-cell.weekend {
      background: #f8f8f8;
    }

    .calendar-cell .day-number {
      font-weight: 600;
      font-size: 0.7rem;
      color: var(--clr-text-light);
      margin-bottom: 2px;
    }

    .calendar-cell .lesson-dot {
      display: inline-block;
      width: 22px;
      height: 6px;
      border-radius: 3px;
      margin: 1px 1px;
      vertical-align: middle;
    }

    .calendar-cell .issue-markers {
      position: absolute;
      top: 2px;
      right: 3px;
      font-size: 0.55rem;
      line-height: 1;
    }

    /* Skill distribution bar */
    .skill-bar-container {
      margin-bottom: 16px;
    }

    .skill-bar-label-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      margin-bottom: 4px;
    }

    .skill-bar {
      display: flex;
      height: 22px;
      border-radius: 4px;
      overflow: hidden;
      background: #eee;
    }

    .skill-bar-segment {
      height: 100%;
      transition: width 0.3s;
      position: relative;
    }

    .skill-bar-segment:hover::after {
      content: attr(data-tooltip);
      position: absolute;
      bottom: 110%;
      left: 50%;
      transform: translateX(-50%);
      background: #333;
      color: white;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 0.7rem;
      white-space: nowrap;
      z-index: 10;
      pointer-events: none;
    }

    /* Collapsible sections */
    .collapsible {
      background: var(--clr-card);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      margin-bottom: 16px;
      overflow: hidden;
    }

    .collapsible-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      cursor: pointer;
      user-select: none;
      border-bottom: 1px solid transparent;
      transition: background 0.15s;
    }

    .collapsible-header:hover {
      background: #f8f9fa;
    }

    .collapsible-header .class-title {
      font-size: 1.1rem;
      font-weight: 600;
    }

    .collapsible-header .class-meta {
      font-size: 0.85rem;
      color: var(--clr-text-light);
    }

    .collapsible-header .toggle-icon {
      font-size: 1.2rem;
      transition: transform 0.25s;
      flex-shrink: 0;
      margin-left: 12px;
    }

    .collapsible.open .collapsible-header {
      border-bottom-color: var(--clr-border);
    }

    .collapsible.open .toggle-icon {
      transform: rotate(180deg);
    }

    .collapsible-body {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.35s ease;
    }

    .collapsible.open .collapsible-body {
      max-height: 10000px;
    }

    .collapsible-content {
      padding: 20px;
    }

    /* Finding cards */
    .findings-group {
      margin-bottom: 16px;
    }

    .findings-group-title {
      font-size: 0.95rem;
      font-weight: 600;
      margin-bottom: 8px;
      padding: 6px 10px;
      border-radius: 4px;
    }

    .findings-group-title.critical-title {
      background: #fde8e8;
      color: var(--clr-critical);
    }

    .findings-group-title.warning-title {
      background: #fef3d0;
      color: #b8860b;
    }

    .findings-group-title.suggestion-title {
      background: #dceefb;
      color: #2471a3;
    }

    .finding-card {
      border-left: 4px solid #ccc;
      padding: 12px 16px;
      margin-bottom: 10px;
      border-radius: 0 var(--radius) var(--radius) 0;
      background: #fcfcfc;
    }

    .finding-card.sev-critical { border-left-color: var(--clr-critical); }
    .finding-card.sev-warning { border-left-color: var(--clr-warning); }
    .finding-card.sev-suggestion { border-left-color: var(--clr-suggestion); }

    .finding-card .finding-title {
      font-weight: 600;
      font-size: 0.95rem;
      margin-bottom: 6px;
    }

    .finding-card .finding-detail {
      font-size: 0.88rem;
      color: #444;
      margin-bottom: 8px;
      line-height: 1.5;
    }

    .finding-card .finding-meta {
      font-size: 0.8rem;
      color: var(--clr-text-light);
      margin-bottom: 6px;
    }

    .finding-card .finding-recommendation {
      font-size: 0.88rem;
      background: #f0f7ff;
      padding: 8px 12px;
      border-radius: 4px;
      border-left: 3px solid var(--clr-accent);
      line-height: 1.5;
    }

    .finding-card .finding-recommendation strong {
      color: var(--clr-accent);
    }

    /* Footer */
    .report-footer {
      text-align: center;
      font-size: 0.8rem;
      color: var(--clr-text-light);
      padding: 24px 0;
      border-top: 1px solid var(--clr-border);
      margin-top: 24px;
    }

    /* Responsive */
    @media (max-width: 768px) {
      .container { padding: 12px; }
      .report-header { padding: 20px 16px; }
      .report-header h1 { font-size: 1.3rem; }
      .report-header .meta span { display: block; margin-bottom: 4px; }
      .summary-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
      .summary-card { padding: 14px; }
      .summary-card .card-value { font-size: 1.6rem; }
      .calendar-grid { min-width: 360px; }
      .calendar-cell { min-height: 36px; padding: 2px; }
      .collapsible-header { padding: 12px 14px; }
      .collapsible-content { padding: 14px; }
    }

    @media (max-width: 480px) {
      .summary-grid { grid-template-columns: 1fr 1fr; gap: 8px; }
      .summary-card .card-value { font-size: 1.4rem; }
      .class-chips { gap: 6px; }
      .class-chip { padding: 4px 10px; font-size: 0.8rem; }
      .skill-legend { gap: 8px; }
      .finding-card { padding: 10px 12px; }
    }

    /* Print styles */
    @media print {
      body {
        background: white;
        color: black;
        font-size: 11pt;
      }

      .container { padding: 0; max-width: none; }

      .report-header {
        background: none;
        color: black;
        border: 2px solid #333;
        border-radius: 0;
        padding: 16px;
      }

      .summary-card, .classes-overview, .timeline-wrapper, .collapsible {
        box-shadow: none;
        border: 1px solid #ccc;
        border-radius: 0;
        break-inside: avoid;
      }

      /* Show all collapsible content when printing */
      .collapsible-body {
        max-height: none !important;
        overflow: visible !important;
      }

      .collapsible-header .toggle-icon {
        display: none;
      }

      .collapsible-header {
        cursor: default;
        border-bottom-color: #ccc;
      }

      .finding-card {
        break-inside: avoid;
      }

      a { text-decoration: none; color: inherit; }
    }
  `;
}

// ---------------------------------------------------------------------------
// JavaScript (embedded)
// ---------------------------------------------------------------------------

function buildJS() {
  return `
    document.addEventListener('DOMContentLoaded', function() {
      // Collapsible sections
      var headers = document.querySelectorAll('.collapsible-header');
      for (var i = 0; i < headers.length; i++) {
        headers[i].addEventListener('click', function() {
          var parent = this.closest('.collapsible');
          parent.classList.toggle('open');
        });
      }

      // Open the first class section by default
      var first = document.querySelector('.collapsible');
      if (first) first.classList.add('open');

      // Smooth scroll for class chips
      var chips = document.querySelectorAll('.class-chip');
      for (var j = 0; j < chips.length; j++) {
        chips[j].addEventListener('click', function(e) {
          e.preventDefault();
          var target = document.querySelector(this.getAttribute('href'));
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            var collapsible = target.closest('.collapsible');
            if (collapsible && !collapsible.classList.contains('open')) {
              collapsible.classList.add('open');
            }
          }
        });
      }
    });
  `;
}

// ---------------------------------------------------------------------------
// HTML section builders
// ---------------------------------------------------------------------------

function buildHeader(data) {
  const analyzedAt = formatDate(data.analyzedAt);
  const generatedAt = formatDate(new Date().toISOString());
  const termFrom = data.termRange ? formatDate(data.termRange.from) : 'N/A';
  const termTo = data.termRange ? formatDate(data.termRange.to) : 'N/A';

  return `
    <div class="report-header">
      <h1>ESL Schedule Analysis Report</h1>
      <div class="meta">
        <span>Generated: ${escapeHtml(generatedAt)}</span>
        <span>Analysis run: ${escapeHtml(analyzedAt)}</span>
        <span>Term: ${escapeHtml(termFrom)} &ndash; ${escapeHtml(termTo)}</span>
      </div>
    </div>
  `;
}

function buildSummaryCards(data) {
  const summary = data.summary || {};
  const total = (summary.criticalCount || 0) + (summary.warningCount || 0) + (summary.suggestionCount || 0);

  return `
    <div class="summary-grid">
      <div class="summary-card total">
        <div class="card-value">${summary.totalLessons || 0}</div>
        <div class="card-label">Total Lessons</div>
      </div>
      <div class="summary-card critical">
        <div class="card-value">${summary.criticalCount || 0}</div>
        <div class="card-label">\u{1F534} Critical</div>
      </div>
      <div class="summary-card warning">
        <div class="card-value">${summary.warningCount || 0}</div>
        <div class="card-label">\u{1F7E1} Warnings</div>
      </div>
      <div class="summary-card suggestion">
        <div class="card-value">${summary.suggestionCount || 0}</div>
        <div class="card-label">\u{1F535} Suggestions</div>
      </div>
    </div>
  `;
}

function buildClassesOverview(data) {
  const classes = data.classes || {};
  const classNames = Object.keys(classes).sort();

  if (classNames.length === 0) {
    return '<div class="classes-overview"><h2>Classes</h2><p>No class data available.</p></div>';
  }

  const chips = classNames.map((cls) => {
    const info = classes[cls];
    const count = info.lessonCount || 0;
    const findingCount = (info.findings || []).length;
    const issueText = findingCount === 1 ? '1 issue' : `${findingCount} issues`;
    return `<a href="#class-${escapeHtml(cls)}" class="class-chip">
      <span class="chip-name">${escapeHtml(cls)}</span>
      <span class="chip-count">${count} lessons &middot; ${issueText}</span>
    </a>`;
  }).join('\n');

  return `
    <div class="classes-overview">
      <h2>Classes Overview</h2>
      <div class="class-chips">
        ${chips}
      </div>
    </div>
  `;
}

function buildSkillLegend() {
  const items = Object.entries(SKILL_COLORS).map(([skill, color]) => {
    return `<span class="skill-legend-item">
      <span class="skill-legend-swatch" style="background:${color}"></span>
      ${escapeHtml(skill)}
    </span>`;
  }).join('\n');

  return `<div class="skill-legend">${items}</div>`;
}

function buildSkillBar(skillDistribution) {
  if (!skillDistribution || Object.keys(skillDistribution).length === 0) return '';

  const entries = Object.entries(skillDistribution).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (total === 0) return '';

  const segments = entries.map(([skill, count]) => {
    const pct = ((count / total) * 100).toFixed(1);
    const color = getSkillColor(skill);
    return `<div class="skill-bar-segment"
      style="width:${pct}%; background:${color};"
      data-tooltip="${escapeHtml(skill)}: ${count} (${Math.round(count / total * 100)}%)"
      title="${escapeHtml(skill)}: ${count} lessons (${Math.round(count / total * 100)}%)"></div>`;
  }).join('');

  const labelItems = entries.map(([skill, count]) => {
    const pct = Math.round((count / total) * 100);
    const color = getSkillColor(skill);
    return `<span style="color:${color}; font-weight:600;">${escapeHtml(skill)}</span> ${count} (${pct}%)`;
  }).join(' &nbsp;&middot;&nbsp; ');

  return `
    <div class="skill-bar-container">
      <div class="skill-bar">${segments}</div>
      <div class="skill-bar-label-row" style="margin-top:6px; flex-wrap:wrap; gap:4px;">
        ${labelItems}
      </div>
    </div>
  `;
}

function buildCalendarTimeline(className, classData, allFindings) {
  const dr = classData.dateRange;
  if (!dr || !dr.from || !dr.to) {
    return '<p>No date range available for timeline.</p>';
  }

  const weeks = computeCalendarWeeks(dr.from, dr.to);
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Build a lookup: date -> lessons
  const lessonsByDate = {};
  const lessons = classData.lessons || [];
  for (const lesson of lessons) {
    if (!lesson.date) continue;
    if (!lessonsByDate[lesson.date]) lessonsByDate[lesson.date] = [];
    lessonsByDate[lesson.date].push(lesson);
  }

  // Build a lookup: date -> findings
  const findingsByDate = {};
  const findings = allFindings || [];
  for (const f of findings) {
    if (!f.date) continue;
    if (!findingsByDate[f.date]) findingsByDate[f.date] = [];
    findingsByDate[f.date].push(f);
  }

  // Header cells
  const headerCells = dayNames.map((d) => `<div class="calendar-header-cell">${d}</div>`).join('');

  // Day cells
  const dayCells = weeks.map((week) => {
    return week.map((day) => {
      const classes = ['calendar-cell'];
      if (!day.inRange) classes.push('out-of-range');
      if (day.isWeekend) classes.push('weekend');

      // Lesson dots
      const dayLessons = lessonsByDate[day.date] || [];
      const dots = dayLessons.map((l) => {
        const skill = l.skill || '';
        const color = getSkillColor(skill);
        return `<span class="lesson-dot" style="background:${color};" title="${escapeHtml(skill)}${l.topic ? ': ' + escapeHtml(l.topic) : ''}"></span>`;
      }).join('');

      // Issue markers
      const dayFindings = findingsByDate[day.date] || [];
      let markers = '';
      if (dayFindings.length > 0) {
        const markerSet = new Set();
        for (const f of dayFindings) {
          const sev = SEVERITY[f.severity];
          if (sev) markerSet.add(sev.marker);
        }
        markers = `<span class="issue-markers">${[...markerSet].join('')}</span>`;
      }

      return `<div class="${classes.join(' ')}">
        <div class="day-number">${day.dayOfMonth}</div>
        ${dots}
        ${markers}
      </div>`;
    }).join('');
  }).join('');

  // Determine months spanned for subtitle
  const fromDate = new Date(dr.from + 'T00:00:00');
  const toDate = new Date(dr.to + 'T00:00:00');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const subtitle = `${monthNames[fromDate.getMonth()]} ${fromDate.getFullYear()} &ndash; ${monthNames[toDate.getMonth()]} ${toDate.getFullYear()}`;

  return `
    <div class="timeline-wrapper">
      <h3>Visual Timeline &mdash; ${escapeHtml(className)} <span style="font-weight:normal; font-size:0.85rem; color:var(--clr-text-light)">(${subtitle})</span></h3>
      <div class="calendar-grid">
        ${headerCells}
        ${dayCells}
      </div>
    </div>
  `;
}

function buildFindingCard(finding) {
  const sev = SEVERITY[finding.severity] || SEVERITY.suggestion;

  let dateHtml = '';
  if (finding.date) {
    dateHtml = `<div class="finding-meta">Date: ${escapeHtml(formatDate(finding.date))}</div>`;
  }

  let recommendationHtml = '';
  if (finding.recommendation) {
    recommendationHtml = `
      <div class="finding-recommendation">
        <strong>Recommendation:</strong> ${escapeHtml(finding.recommendation)}
      </div>
    `;
  }

  return `
    <div class="finding-card ${sev.cssClass}">
      <div class="finding-title">${sev.icon} ${escapeHtml(finding.title || 'Untitled finding')}</div>
      ${dateHtml}
      <div class="finding-detail">${escapeHtml(finding.detail || '')}</div>
      ${recommendationHtml}
    </div>
  `;
}

function buildFindingsSection(findings) {
  if (!findings || findings.length === 0) {
    return '<p style="color:var(--clr-text-light); font-style:italic;">No issues found for this class. The schedule looks well-planned.</p>';
  }

  const sorted = sortFindingsBySeverity(findings);
  const grouped = {
    critical: sorted.filter((f) => f.severity === 'critical'),
    warning: sorted.filter((f) => f.severity === 'warning'),
    suggestion: sorted.filter((f) => f.severity === 'suggestion'),
  };

  let html = '';

  if (grouped.critical.length > 0) {
    html += `
      <div class="findings-group">
        <div class="findings-group-title critical-title">\u{1F534} Critical Issues (${grouped.critical.length})</div>
        ${grouped.critical.map(buildFindingCard).join('')}
      </div>
    `;
  }

  if (grouped.warning.length > 0) {
    html += `
      <div class="findings-group">
        <div class="findings-group-title warning-title">\u{1F7E1} Warnings (${grouped.warning.length})</div>
        ${grouped.warning.map(buildFindingCard).join('')}
      </div>
    `;
  }

  if (grouped.suggestion.length > 0) {
    html += `
      <div class="findings-group">
        <div class="findings-group-title suggestion-title">\u{1F535} Suggestions (${grouped.suggestion.length})</div>
        ${grouped.suggestion.map(buildFindingCard).join('')}
      </div>
    `;
  }

  return html;
}

function buildClassSection(className, classData) {
  const findings = classData.findings || [];
  const lessonCount = classData.lessonCount || 0;
  const dr = classData.dateRange;
  const rangeStr = dr ? `${formatDate(dr.from)} &ndash; ${formatDate(dr.to)}` : 'N/A';

  const critCount = findings.filter((f) => f.severity === 'critical').length;
  const warnCount = findings.filter((f) => f.severity === 'warning').length;
  const suggCount = findings.filter((f) => f.severity === 'suggestion').length;

  let badgeParts = [];
  if (critCount > 0) badgeParts.push(`<span style="color:var(--clr-critical)">${critCount} critical</span>`);
  if (warnCount > 0) badgeParts.push(`<span style="color:#b8860b">${warnCount} warning${warnCount !== 1 ? 's' : ''}</span>`);
  if (suggCount > 0) badgeParts.push(`<span style="color:var(--clr-suggestion)">${suggCount} suggestion${suggCount !== 1 ? 's' : ''}</span>`);
  const badgeStr = badgeParts.length > 0 ? badgeParts.join(' &middot; ') : '<span style="color:#27ae60">No issues</span>';

  return `
    <div class="collapsible" id="class-${escapeHtml(className)}">
      <div class="collapsible-header">
        <div>
          <span class="class-title">Class ${escapeHtml(className)}</span>
          <div class="class-meta">${lessonCount} lessons &middot; ${rangeStr} &middot; ${badgeStr}</div>
        </div>
        <span class="toggle-icon">&#9660;</span>
      </div>
      <div class="collapsible-body">
        <div class="collapsible-content">
          ${buildCalendarTimeline(className, classData, findings)}
          ${buildSkillBar(classData.skillDistribution)}
          <h4 style="margin: 16px 0 10px; font-size:1rem;">Findings</h4>
          ${buildFindingsSection(findings)}
        </div>
      </div>
    </div>
  `;
}

function buildFooter() {
  return `
    <div class="report-footer">
      This report was auto-generated by the ESL Schedule Analyzer.
      Review findings with professional judgment &mdash; automated analysis may not capture every classroom nuance.
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Full HTML assembly
// ---------------------------------------------------------------------------

function buildFullHTML(data) {
  const classes = data.classes || {};
  const classNames = Object.keys(classes).sort();

  const classSections = classNames.map((cls) => buildClassSection(cls, classes[cls])).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ESL Schedule Analysis Report &mdash; ${escapeHtml(todayStamp())}</title>
  <style>${buildCSS()}</style>
</head>
<body>
  <div class="container">
    ${buildHeader(data)}
    ${buildSummaryCards(data)}
    ${buildClassesOverview(data)}

    <div class="section">
      <h2 class="section-title">Visual Timelines</h2>
      ${buildSkillLegend()}
      <p style="font-size:0.85rem; color:var(--clr-text-light); margin-bottom:12px;">
        Each bar represents a lesson, colour-coded by skill area.
        Issue markers (\u{1F534}\u{1F7E1}\u{1F535}) appear on dates with findings.
      </p>
    </div>

    <div class="section">
      <h2 class="section-title">Class Details</h2>
      ${classSections}
    </div>

    ${buildFooter()}
  </div>
  <script>${buildJS()}</script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  // Check that the input file exists
  if (!fs.existsSync(INPUT_PATH)) {
    console.error('\nCould not find analysis results.\n');
    console.error(`  Expected file: ${path.relative(ROOT, INPUT_PATH)}`);
    console.error('');
    console.error('Please run the schedule analysis first so that');
    console.error('data/analysis-results.json is created, then try again.');
    console.error('');
    console.error('Usage:');
    console.error('  1. Ensure data/analysis-results.json exists');
    console.error('  2. Run: node scripts/generate-html-report.js');
    console.error('');
    process.exit(1);
  }

  // Read and parse the analysis results
  let data;
  try {
    data = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
  } catch (err) {
    console.error(`\nFailed to read ${path.relative(ROOT, INPUT_PATH)}: ${err.message}\n`);
    process.exit(1);
  }

  // Build the HTML document
  const html = buildFullHTML(data);

  // Ensure reports directory exists
  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  // Write the report
  const filename = `report-${todayStamp()}.html`;
  const outputPath = path.join(REPORTS_DIR, filename);

  fs.writeFileSync(outputPath, html, 'utf8');

  const fileSize = fs.statSync(outputPath).size;
  const sizeKB = (fileSize / 1024).toFixed(1);

  console.log(`\nHTML report generated successfully.`);
  console.log(`  File: ${path.relative(ROOT, outputPath)}`);
  console.log(`  Size: ${sizeKB} KB`);
  console.log('');
}

main();
