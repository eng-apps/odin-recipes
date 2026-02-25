Generate a formatted report from the most recent analysis.

Argument: $ARGUMENTS — "md", "html", or "all"

Steps:
1. Read `data/analysis-results.json` — if it doesn't exist, run the analysis first (read the schedule data, perform analysis, write results to data/analysis-results.json using the schema in CLAUDE.md), then proceed
2. Based on the requested format:
   - **md**: Run `node scripts/generate-md-report.js` → saves to `reports/`
   - **html**: Run `node scripts/generate-html-report.js` → saves to `reports/`
   - **all**: Generate both
3. Report the file path so the teacher can open it

If no format is specified, default to "all".
