Check prerequisite ordering for a specific class or all classes.

Argument: $ARGUMENTS — e.g. "3A" or "all"

Steps:
1. Read `data/parsed-schedule.json`
2. For the specified class(es), check every lesson's topic against the prerequisite chains in `config/prerequisites.json` and the hk-esl-curriculum skill
3. Flag any lesson where a topic appears before its prerequisite has been taught to that class
4. Also check cross-skill dependencies — e.g. is vocabulary pre-taught before reading lessons?
5. For each violation, suggest where the prerequisite lesson should be inserted
6. Display results with 🔴 severity markers
