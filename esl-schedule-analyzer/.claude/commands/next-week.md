Show what's coming up in the next 5 school days and flag anything that needs prep.

This is the "walking to class" command. Quick, forward-looking, actionable.

Argument: $ARGUMENTS — optionally a class name, or "all" (default)

Steps:
1. Read schedule data (`data/parsed-schedule.json`, or `data/sample-schedule.json` as fallback)
2. Find all lessons in the next 5 school days (skip weekends)
3. For each upcoming lesson, check:
   - Does this topic depend on something that hasn't been taught yet?
   - Is this the first lesson on a new topic? (flag: "new topic — may need extra prep")
   - Is this an assessed task or exam? (flag what students should have done by now)
   - Is there a long gap since the last lesson with this class? (flag: "first time seeing 3A in 2 weeks — they may need a refresher")
4. Output one line per lesson, grouped by day:

```
── Monday Jan 19 ────────────
  09:00  3A  Grammar: Present Perfect (continued)  — Worksheet 5A
  11:00  1B  Grammar: Present Continuous            — Textbook Unit 3
  14:00  5C  Writing: DSE Paper 2 Letter Writing    — Model answers set

── Tuesday Jan 20 ───────────
  10:00  3A  Writing: Formal Letter - Drafting      — Textbook Unit 6, p.55-60
         ⚠️ First writing lesson for 3A — no model text reading scheduled before this

── Wednesday Jan 21 ─────────
  11:00  1B  Listening: Daily Routines              — Audio CD Track 5
  15:00  5C  Grammar: Error Correction              — Handout
```

5. After the listing, add a "Heads up" section ONLY if there's something non-obvious:
   - "3A hasn't had a listening lesson in 4 weeks"
   - "5C mock exam is in 5 weeks — revision hasn't started"
   - Don't state the obvious

Keep it tight. This should fit on one screen.
