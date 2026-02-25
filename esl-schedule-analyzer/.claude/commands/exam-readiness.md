Check exam preparation adequacy for a specific class or all classes.

Argument: $ARGUMENTS — e.g. "3A" or "all"

Steps:
1. Read `data/parsed-schedule.json` (or fall back to `data/sample-schedule.json` if it doesn't exist)
2. Find all exam/assessment events for the specified class(es)
3. For each exam, check:
   - Are revision/practice lessons scheduled in the 2 weeks before?
   - Is any new content being introduced within 3 lessons before the exam?
   - Have all exam-relevant skills actually been taught (not just scheduled)?
4. If exams are inconsistently tracked, note which classes may be missing exam entries
5. Suggest specific revision activities or schedule adjustments
6. Display results with 🔴 for critical issues, 🟡 for warnings
