Run the calendar data pipeline to fetch teaching events from Google Calendar.

Steps:
1. Check if `node_modules` exists in the esl-schedule-analyzer directory. If not, run `npm install` first.
2. Run `node scripts/fetch-calendar.js` with appropriate flags
3. Verify the output in `data/parsed-schedule.json`
4. Report: how many events found, how many classes detected, any parsing warnings
5. If there are parsing warnings, suggest fixes to the teacher's calendar entries

If Google Calendar is not set up yet, tell the teacher:
- "You can try the tool first with sample data — just run /analyze-schedule and it will use the demo schedule."
- Then explain the Google Calendar setup steps from scripts/fetch-calendar.js

Optional arguments:
- A date range like "Term 2" or "Jan-Apr 2026"
- A calendar name
- "--dry-run" to preview without saving
