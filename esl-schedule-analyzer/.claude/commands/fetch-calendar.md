Run the calendar data pipeline to fetch teaching events from Google Calendar.

Steps:
1. Run `node scripts/fetch-calendar.js` with appropriate flags
2. Verify the output in `data/parsed-schedule.json`
3. Report: how many events found, how many classes detected, any parsing warnings
4. If there are parsing warnings, suggest fixes to the teacher's calendar entries

Optional arguments:
- A date range like "Term 2" or "Jan-Apr 2026"
- A calendar name
- "--dry-run" to preview without saving
