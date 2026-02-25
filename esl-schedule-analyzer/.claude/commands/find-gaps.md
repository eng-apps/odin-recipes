Detect gaps in the teaching schedule and suggest student activities for each gap.

Argument: $ARGUMENTS — e.g. "3A" or "all"

Steps:
1. Read `data/parsed-schedule.json` (or fall back to `data/sample-schedule.json` if it doesn't exist)
2. For the specified class(es), identify:
   - Weekend/holiday gaps (no lessons)
   - Topic continuity gaps (>5 school days between related lessons)
   - Skill area gaps (a skill not practised for >3 weeks)
   - Empty calendar gaps (may indicate missing data)
3. For each gap, generate a specific suggestion for what students should be doing:
   - Base it on what was just taught AND what is coming next
   - Make suggestions specific and actionable (not "review your notes")
   - Consider the form level and skill area
   - If you're unsure, refer to `config/fallback-suggestions.json` for sensible defaults
4. Display results with 🟡 severity markers for concerning gaps, 🔵 for routine ones
