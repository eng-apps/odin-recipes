Quick briefing for covering another teacher's class or checking where a class is up to.

This is for: "I need to cover 3A on Thursday, what are they doing?" or "Where is 1B up to?"

Argument: $ARGUMENTS — a class name like "3A" (required)

Steps:
1. Read schedule data (`data/parsed-schedule.json`, or `data/sample-schedule.json` as fallback)
2. Find the specified class
3. Output a concise briefing:

```
── 3A: Quick Briefing ───────────────────────

Last 3 lessons:
  Jan 13  Reading: Skimming & Scanning — News Articles
  Jan 15  Writing: Formal Letter — Textbook Unit 6
  Jan 20  Writing: Formal Letter Drafting — Textbook Unit 6, p.55-60

Next lesson:
  Jan 22  Grammar: Reported Speech — Textbook Unit 7
  ⚠️ Note: Direct Speech hasn't been covered yet

Currently working on:
  Grammar — covered Present Perfect (2 lessons)
  Writing — Formal Letter (drafting stage)
  Reading — just started Skimming & Scanning

Recent materials: Textbook Units 5-6, Worksheet 5A, SCMP articles handout
```

4. If the teacher asks about a specific date, focus on what's scheduled for that date and what context the cover teacher would need.

Keep it to what a colleague would need to walk in and teach. No jargon, no analysis framework, just "here's where they are and what's next."
