Run a full analysis of the teaching schedule for all classes in the current term.

Steps:
1. Check for schedule data:
   - If `data/parsed-schedule.json` exists, use it
   - If not, use `data/sample-schedule.json` and tell the teacher: "Using sample data for demo. Run /fetch-calendar to use your real schedule."
   - If neither exists, tell the teacher to run /fetch-calendar first
2. For each class, perform ALL of the following analyses:
   a. **Prerequisite check**: Compare lesson ordering against `config/prerequisites.json` and the curriculum skill. Normalize topic text to snake_case to match prerequisite keys. Flag any topic taught before its prerequisite.
   b. **Gap detection**: Find weekend/holiday gaps, topic continuity gaps (>5 school days between parts of a multi-lesson topic), and skill area gaps (any skill not practised for >3 weeks).
   c. **Pacing check**: Compare lesson allocations against `config/pacing-defaults.json`. Flag under-allocated complex topics and over-allocated simple ones.
   d. **Exam proximity**: Find exam events and check that revision appears in the 2 weeks before, and no new content appears within 3 lessons before.
   e. **Cross-skill dependencies**: Check that vocabulary is pre-taught before reading/listening on new topics, model texts are read before writing tasks, speaking frames are taught before assessed speaking.
   f. **Proactive suggestions**: Identify topics that SHOULD be taught before upcoming lessons but aren't scheduled.
3. For each gap detected, suggest specific student activities (what students should do between lessons)
4. Categorize all findings by severity (🔴 Critical, 🟡 Warning, 🔵 Suggestion)
5. Write results to `data/analysis-results.json` using the exact schema documented in CLAUDE.md
6. Display a summary in the terminal

Optional arguments:
- A specific class to analyze (e.g. "3A")
- "--brief" for summary only
