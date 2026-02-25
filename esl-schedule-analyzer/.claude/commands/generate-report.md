Generate a formatted report from the most recent analysis.

Argument: $ARGUMENTS — "md", "html", or "all"

Steps:
1. Read `data/analysis-results.json` — if it doesn't exist, prompt the teacher to run /analyze-schedule first
2. Based on the requested format:
   - **md**: Run `node scripts/generate-md-report.js` → saves to `reports/`
   - **html**: Run `node scripts/generate-html-report.js` → saves to `reports/`
   - **all**: Generate both
3. The Markdown report should include:
   - Summary table (classes, lesson counts, date ranges)
   - Per-class sections with all findings organized by severity
   - Gap suggestions with student activities
   - Improvement proposals
4. The HTML dashboard should include:
   - Single-file HTML with embedded CSS/JS (no external dependencies)
   - Visual timeline showing lessons color-coded by skill area
   - Issue markers overlaid on the timeline
   - Collapsible sections per class
   - Responsive design, print-friendly
5. Report the file path so the teacher can open it
