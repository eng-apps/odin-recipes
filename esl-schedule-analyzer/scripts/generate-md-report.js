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
  critical: { icon: '\u{1F534}', label: 'Critical', order: 0 },
  warning:  { icon: '\u{1F7E1}', label: 'Warning',  order: 1 },
  suggestion: { icon: '\u{1F535}', label: 'Suggestion', order: 2 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

function todayStamp() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function padRight(str, len) {
  const s = String(str);
  return s + ' '.repeat(Math.max(0, len - s.length));
}

function sortFindingsBySeverity(findings) {
  return [...findings].sort((a, b) => {
    const orderA = SEVERITY[a.severity] ? SEVERITY[a.severity].order : 99;
    const orderB = SEVERITY[b.severity] ? SEVERITY[b.severity].order : 99;
    return orderA - orderB;
  });
}

// ---------------------------------------------------------------------------
// Markdown section builders
// ---------------------------------------------------------------------------

function buildTitle(data) {
  const lines = [];
  lines.push('# ESL Schedule Analysis Report');
  lines.push('');
  lines.push(`**Generated:** ${formatDate(new Date().toISOString())}`);
  lines.push(`**Analysis run:** ${formatDate(data.analyzedAt)}`);
  if (data.termRange) {
    lines.push(`**Term:** ${formatDate(data.termRange.from)} to ${formatDate(data.termRange.to)}`);
  }
  lines.push('');
  return lines.join('\n');
}

function buildSummaryTable(data) {
  const lines = [];
  const classes = data.classes || {};
  const classNames = Object.keys(classes).sort();

  lines.push('## Summary');
  lines.push('');
  lines.push('| Class | Lessons | Date Range | Issues |');
  lines.push('|-------|---------|------------|--------|');

  for (const cls of classNames) {
    const info = classes[cls];
    const lessonCount = info.lessonCount || 0;
    const findings = info.findings || [];
    const dr = info.dateRange;
    const range = dr ? `${formatDate(dr.from)} \u2013 ${formatDate(dr.to)}` : 'N/A';
    lines.push(`| ${cls} | ${lessonCount} | ${range} | ${findings.length} |`);
  }

  lines.push('');

  // Totals row
  const summary = data.summary || {};
  lines.push(
    `**Totals:** ${summary.totalClasses || classNames.length} classes, ` +
    `${summary.totalLessons || 0} lessons, ` +
    `${(summary.criticalCount || 0) + (summary.warningCount || 0) + (summary.suggestionCount || 0)} findings`
  );
  lines.push('');

  return lines.join('\n');
}

function buildOverallStats(data) {
  const lines = [];
  const summary = data.summary || {};

  const critical = summary.criticalCount || 0;
  const warning = summary.warningCount || 0;
  const suggestion = summary.suggestionCount || 0;
  const total = critical + warning + suggestion;

  lines.push('## Overall Statistics');
  lines.push('');

  if (total === 0) {
    lines.push('No issues found \u2014 the schedule looks good!');
    lines.push('');
    return lines.join('\n');
  }

  lines.push(`| Severity | Count |`);
  lines.push(`|----------|-------|`);
  lines.push(`| ${SEVERITY.critical.icon} Critical | ${critical} |`);
  lines.push(`| ${SEVERITY.warning.icon} Warning | ${warning} |`);
  lines.push(`| ${SEVERITY.suggestion.icon} Suggestion | ${suggestion} |`);
  lines.push(`| **Total** | **${total}** |`);
  lines.push('');

  if (critical > 0) {
    lines.push(
      `> **Heads up:** There ${critical === 1 ? 'is' : 'are'} **${critical}** critical ` +
      `issue${critical === 1 ? '' : 's'} that should be addressed before the next lesson.`
    );
    lines.push('');
  }

  return lines.join('\n');
}

function buildSkillDistribution(skillDist) {
  if (!skillDist || Object.keys(skillDist).length === 0) {
    return '';
  }

  const lines = [];
  const entries = Object.entries(skillDist).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  lines.push('#### Skill Distribution');
  lines.push('');
  lines.push('| Skill | Lessons | Share |');
  lines.push('|-------|---------|-------|');

  for (const [skill, count] of entries) {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    lines.push(`| ${skill} | ${count} | ${pct}% |`);
  }

  lines.push('');
  return lines.join('\n');
}

function buildFinding(finding) {
  const lines = [];
  const sev = SEVERITY[finding.severity] || SEVERITY.suggestion;

  lines.push(`${sev.icon} **${finding.title || 'Untitled finding'}**`);
  lines.push('');

  if (finding.detail) {
    lines.push(`${finding.detail}`);
    lines.push('');
  }

  if (finding.date) {
    lines.push(`**Date:** ${formatDate(finding.date)}`);
    lines.push('');
  }

  if (finding.recommendation) {
    lines.push(`**Recommendation:** ${finding.recommendation}`);
    lines.push('');
  }

  lines.push('---');
  lines.push('');
  return lines.join('\n');
}

function buildClassSection(className, classData) {
  const lines = [];
  const findings = classData.findings || [];
  const sorted = sortFindingsBySeverity(findings);

  lines.push(`### ${className}`);
  lines.push('');
  lines.push(`**Lessons:** ${classData.lessonCount || 0}`);

  const dr = classData.dateRange;
  if (dr) {
    lines.push(`**Period:** ${formatDate(dr.from)} to ${formatDate(dr.to)}`);
  }
  lines.push('');

  // Skill distribution
  lines.push(buildSkillDistribution(classData.skillDistribution));

  // Findings
  if (sorted.length === 0) {
    lines.push('No issues found for this class. Everything looks well-planned!');
    lines.push('');
    return lines.join('\n');
  }

  lines.push('#### Findings');
  lines.push('');

  // Group by severity for clear section headers
  const grouped = {
    critical: sorted.filter((f) => f.severity === 'critical'),
    warning: sorted.filter((f) => f.severity === 'warning'),
    suggestion: sorted.filter((f) => f.severity === 'suggestion'),
  };

  if (grouped.critical.length > 0) {
    lines.push(`##### ${SEVERITY.critical.icon} Critical Issues`);
    lines.push('');
    for (const f of grouped.critical) {
      lines.push(buildFinding(f));
    }
  }

  if (grouped.warning.length > 0) {
    lines.push(`##### ${SEVERITY.warning.icon} Warnings`);
    lines.push('');
    for (const f of grouped.warning) {
      lines.push(buildFinding(f));
    }
  }

  if (grouped.suggestion.length > 0) {
    lines.push(`##### ${SEVERITY.suggestion.icon} Suggestions`);
    lines.push('');
    for (const f of grouped.suggestion) {
      lines.push(buildFinding(f));
    }
  }

  return lines.join('\n');
}

function buildPerClassSections(data) {
  const lines = [];
  const classes = data.classes || {};
  const classNames = Object.keys(classes).sort();

  lines.push('## Class-by-Class Analysis');
  lines.push('');

  if (classNames.length === 0) {
    lines.push('No class data available.');
    lines.push('');
    return lines.join('\n');
  }

  for (const cls of classNames) {
    lines.push(buildClassSection(cls, classes[cls]));
  }

  return lines.join('\n');
}

function buildFooter() {
  const lines = [];
  lines.push('---');
  lines.push('');
  lines.push(
    '*This report was auto-generated by the ESL Schedule Analyzer. ' +
    'Review findings with professional judgment \u2014 automated analysis ' +
    'may not capture every classroom nuance.*'
  );
  lines.push('');
  return lines.join('\n');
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

  // Build the Markdown document
  const sections = [
    buildTitle(data),
    buildSummaryTable(data),
    buildOverallStats(data),
    buildPerClassSections(data),
    buildFooter(),
  ];

  const markdown = sections.join('\n');

  // Ensure reports directory exists
  if (!fs.existsSync(REPORTS_DIR)) {
    fs.mkdirSync(REPORTS_DIR, { recursive: true });
  }

  // Write the report
  const filename = `report-${todayStamp()}.md`;
  const outputPath = path.join(REPORTS_DIR, filename);

  fs.writeFileSync(outputPath, markdown, 'utf8');

  console.log(`\nReport generated successfully.`);
  console.log(`  ${path.relative(ROOT, outputPath)}`);
  console.log('');
}

main();
