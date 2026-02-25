Run a full analysis of the teaching schedule for all classes in the current term.

Steps:
1. Read `data/parsed-schedule.json` — if it doesn't exist or is stale, prompt the teacher to run /fetch-calendar first
2. For each class, perform ALL of the following analyses:
   a. **Prerequisite check**: Compare lesson ordering against `config/prerequisites.json` and the curriculum skill. Flag any topic taught before its prerequisite.
   b. **Gap detection**: Find weekend/holiday gaps, topic continuity gaps (>5 school days between parts of a multi-lesson topic), and skill area gaps (any skill not practised for >3 weeks).
   c. **Pacing check**: Compare lesson allocations against `config/pacing-defaults.json`. Flag under-allocated complex topics and over-allocated simple ones.
   d. **Exam proximity**: Find exam events and check that revision appears in the 2 weeks before, and no new content appears within 3 lessons before.
   e. **Proactive suggestions**: Identify topics that SHOULD be taught before upcoming lessons but aren't scheduled. Check the cross-skill dependencies list.
3. For each gap detected, suggest specific student activities (what students should do between lessons)
4. Categorize all findings by severity (🔴 Critical, 🟡 Warning, 🔵 Suggestion)
5. Write results to `data/analysis-results.json`
6. Display a summary in the terminal

Optional arguments:
- A specific class to analyze (e.g. "3A")
- "--brief" for summary only
