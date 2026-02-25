Check prerequisite ordering for a specific class or all classes.

Argument: $ARGUMENTS — e.g. "3A" or "all"

Steps:
1. Read `data/parsed-schedule.json` (or fall back to `data/sample-schedule.json` if it doesn't exist)
2. For the specified class(es), check every lesson's topic against the prerequisite chains in `config/prerequisites.json` and the hk-esl-curriculum skill
3. To match topics: normalize the free-text topic to snake_case (lowercase, spaces to underscores) and search for matches in the relevant skill category
4. Flag any lesson where a topic appears before its prerequisite has been taught to that class
5. Also check cross-skill dependencies — e.g. is vocabulary pre-taught before reading lessons?
6. For each issue, suggest where the prerequisite lesson could be inserted — frame as a question ("Intentional? If not, here's what you could do.")
7. Display results with 🔴 markers for things worth checking
