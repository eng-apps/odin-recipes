Proactively suggest schedule improvements even when there are no explicit errors.

Argument: $ARGUMENTS — e.g. "3A" or "all"

This is the most valuable command — it goes beyond error detection.

Steps:
1. Read `data/parsed-schedule.json` (or fall back to `data/sample-schedule.json` if it doesn't exist)
2. For the specified class(es), look for:
   - Topics that SHOULD be taught before upcoming lessons but aren't on the schedule
     (e.g. "You have Reported Speech on March 15 but no Direct Speech lesson before it")
   - Bridging lessons that would strengthen transitions between units
     (e.g. "A reading lesson on formal letters before the writing lesson would help")
   - Pre-teaching opportunities (vocabulary, genre features, grammar in context)
   - Integrated skills opportunities that would reinforce multiple upcoming topics
   - Better ordering that would improve learning flow, even if current order isn't "wrong"
3. For each suggestion, explain:
   - What to add/change
   - Where in the schedule it should go
   - Why it would help (pedagogical rationale)
4. Display results with 🔵 markers
