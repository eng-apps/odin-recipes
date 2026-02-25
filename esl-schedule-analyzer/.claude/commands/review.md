Quick review of the full schedule. One command, everything important, no fuss.

This is the main command. When a teacher types /review, give them everything they need in one go.

Argument: $ARGUMENTS — optionally a class name like "3A", or empty for all classes

Steps:
1. Read schedule data (`data/parsed-schedule.json`, or `data/sample-schedule.json` as fallback)
2. Read `config/prerequisites.json` and `config/pacing-defaults.json`
3. Run ALL analyses (prerequisites, gaps, pacing, exam proximity, cross-skill, suggestions)
4. Write results to `data/analysis-results.json` (schema in CLAUDE.md)
5. Output a clean, scannable summary directly in the terminal — NOT a wall of text

## Output format — keep it tight

For EACH class, output one block like this:

```
── 3A (20 lessons, Jan 6 – Mar 24) ──────────────────────

Skills: Grammar 8 | Writing 5 | Reading 3 | Speaking 1 | Listening 1 | Vocab 1

Worth checking:
  🔴 Reported Speech (Jan 22) — Direct Speech hasn't been taught yet.
     Intentional? If not, add a Direct Speech warm-up before this lesson.
  🟡 Complaint Letter (Mar 19) — this is new content 1 lesson before the exam.
     Consider moving it earlier or swapping with the revision slot on Mar 17.
  🟡 No reading lessons for 5 weeks after Feb 5.
  🔵 The Argumentative Essay (Feb 24) would benefit from a model text reading
     lesson in the week before.

Coming up next: Second Conditional (Feb 19) → needs First Conditional as a base.
```

## CRITICAL tone rules

1. **Frame as questions, not accusations.** Say "Intentional?" or "Worth checking" — never "VIOLATION" or "ERROR". The teacher may have good reasons.
2. **Assume competence.** The teacher made this schedule deliberately. Your job is to be a second pair of eyes, not a supervisor.
3. **Be brief.** One sentence per finding. The recommendation is part of the same sentence, not a separate paragraph.
4. **Skip the obvious.** Don't flag routine weekend gaps. Don't flag things that any teacher would already know. Only flag things where a fresh pair of eyes adds value.
5. **End with what's next.** The most useful thing is reminding them what's coming and what it depends on.
6. **If there are no issues, say so in one line.** "3A looks solid. No issues spotted." Don't pad.

## After the terminal summary

Ask: "Want me to generate a printable report, or focus on a specific class?"
