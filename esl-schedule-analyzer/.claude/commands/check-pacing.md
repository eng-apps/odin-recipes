Analyze whether topics have appropriate lesson allocations.

Argument: $ARGUMENTS — e.g. "3A" or "all"

Steps:
1. Read `data/parsed-schedule.json`
2. Compare each topic's allocated lessons against `config/pacing-defaults.json`
3. Flag:
   - Complex topics with too few lessons (e.g. reported speech in 1 lesson)
   - Simple topics with too many lessons
   - Uneven distribution across skill areas
4. Suggest specific adjustments (which lessons to add/remove/swap)
5. Display results with 🟡 severity markers
