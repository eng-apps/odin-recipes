Exam countdown — how many lessons left, what's been covered, what hasn't.

This is for exam anxiety: "Am I going to get through everything before the mid-term?"

Argument: $ARGUMENTS — a class name like "3A" or "5C" (required)

Steps:
1. Read schedule data (`data/parsed-schedule.json`, or `data/sample-schedule.json` as fallback)
2. Find the next exam/assessment for that class
3. Count remaining lessons between now and the exam
4. List what's been taught and what's still on the schedule before the exam
5. Output:

```
── 5C: Mock Exam Countdown ──────────────────

Exam: Mock Exam (Paper 1 & 2) — Feb 25
Lessons remaining: 3

Covered so far:
  ✓ Writing: Argumentative Essay, Letter Writing
  ✓ Reading: Paper 1 Part B2 Extended, Part A Comprehension
  ✓ Listening: Paper 3 Integrated
  ✓ Speaking: Paper 4 Group Discussion
  ✓ Grammar: Error Correction

Still scheduled before exam:
  Feb 3   Reading: Part A Comprehension Strategies
  Feb 5   Writing: Timed Essay (exam conditions)

Not scheduled but might need attention:
  - No revision/consolidation lesson before the mock
  - No Paper 3 (listening) practice since Jan 13 — 6 weeks ago

You have 3 lessons. Suggestion: consider swapping one for a
revision/strategy session covering all papers.
```

6. If no exam is found, say so: "No exam found for 3A. Want me to check the full schedule?"

Be honest and practical. Don't sugarcoat if they're behind, but don't catastrophize either.
