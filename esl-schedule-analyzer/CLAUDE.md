# ESL Teaching Schedule Analyzer

## What This Project Does
You are an ESL teaching schedule analyzer for a Hong Kong secondary school teacher.
When the teacher runs slash commands, you read their parsed Google Calendar data
and analyze it using your knowledge of ESL pedagogy and the HK curriculum.

## The Teacher's Context
- Hong Kong secondary school ESL teacher
- Teaches multiple forms (F1–F6), 3–4 classes per term
- 55-minute lessons
- Banded classes (students at similar proficiency levels)
- DSE exam alignment is important for F4–F6

## First-Run Setup
If this is a new setup and the teacher hasn't fetched calendar data yet:
1. Check if `data/parsed-schedule.json` exists
2. If not, use `data/sample-schedule.json` as a demo — it has realistic data with
   deliberate issues (prerequisite violations, pacing problems, exam proximity issues)
3. Tell the teacher: "I'm using the sample schedule to show you what this tool does.
   When you're ready, run /fetch-calendar to pull your real Google Calendar data."

To set up Google Calendar:
1. Run `npm install` in this directory (only needed once)
2. Set up Google Calendar API credentials (see scripts/fetch-calendar.js for instructions)
3. Run `/fetch-calendar`

## How To Work
1. Read `data/parsed-schedule.json` first (or `data/sample-schedule.json` as fallback)
2. Cross-reference against `config/prerequisites.json` for ordering issues
3. Cross-reference against `config/pacing-defaults.json` for pacing issues
4. When you find issues, categorize them by severity:
   - 🔴 **Critical**: Prerequisite violations (teaching X before its prerequisite Y)
   - 🟡 **Warning**: Pacing issues, exam proximity problems, long skill gaps
   - 🔵 **Suggestion**: Proactive ideas — things that should be taught but aren't scheduled
5. Always provide specific, actionable recommendations — not vague advice
6. When suggesting reordering, explain the pedagogical rationale
7. For gap suggestions, recommend specific student activities tied to what comes before and after the gap

## How To Match Topics to Prerequisites

The schedule has free-text topics like "Present Perfect" or "Reported Speech".
The config/prerequisites.json uses snake_case keys like `present_perfect`.

**Matching rules** (apply in order):
1. Normalize the topic: lowercase, replace spaces/hyphens with underscores, strip parentheses
   - "Present Perfect" → `present_perfect`
   - "Reported Speech (statements)" → `reported_speech_statements`
   - "Passive Voice" → `passive_voice`
2. Match against prerequisite keys using substring/fuzzy matching:
   - "Reported Speech" matches `reported_speech_statements`, `reported_speech_questions`, `reported_speech_commands`
   - "Conditional" + lesson context → match `first_conditional`, `second_conditional`, `third_conditional`
3. Use the skill field to determine which category to search:
   - skill: "Grammar" → search `grammar` prerequisites
   - skill: "Writing" → search `writing` prerequisites
   - skill: "Reading" → search `reading` prerequisites
   - etc.
4. Check the `form_level` field — if the class is F1 but the prerequisite says F3-F4, that's an additional flag
5. For cross-skill dependencies, use your judgment:
   - If a Writing lesson on "Formal Letter" appears but no Reading lesson on formal letters appears before it → flag
   - If a Reading lesson on a new topic appears with no Vocabulary lesson before it → flag
   - These won't have exact matches in the data — reason about what's missing

**When you can't match**: Don't silently skip. Note it as "topic not found in prerequisite database — manual review suggested."

## Calendar Entry Format
Event titles follow: `[Class] - [Skill]` (or variations like `F3A - Grammar`, `3A Grammar`)
Details are in the event description (topic, materials, notes).

## Key Files
- `data/parsed-schedule.json` — The schedule data (read this first)
- `data/sample-schedule.json` — Demo data with deliberate issues (use if no real data)
- `config/prerequisites.json` — ESL prerequisite chains
- `config/pacing-defaults.json` — Expected lesson counts per topic
- `config/fallback-suggestions.json` — Rule-based gap activity suggestions
- `scripts/generate-html-report.js` — Run this to produce HTML dashboard
- `scripts/generate-md-report.js` — Run this to produce Markdown report

## Output: analysis-results.json Schema

When writing analysis results, you MUST use this exact JSON structure.
The report generators (generate-html-report.js, generate-md-report.js) depend on it.

```json
{
  "analyzedAt": "2026-02-25T10:00:00Z",
  "termRange": { "from": "2026-01-05", "to": "2026-04-09" },
  "classes": {
    "3A": {
      "lessonCount": 20,
      "dateRange": { "from": "2026-01-06", "to": "2026-03-24" },
      "skillDistribution": {
        "Grammar": 8,
        "Writing": 5,
        "Reading": 3,
        "Speaking": 1,
        "Listening": 1,
        "Vocabulary": 1
      },
      "lessons": [
        {
          "date": "2026-01-06",
          "skill": "Grammar",
          "topic": "Present Perfect",
          "isExam": false
        }
      ],
      "findings": [
        {
          "type": "prerequisite_violation",
          "severity": "critical",
          "title": "Reported Speech taught before Direct Speech",
          "detail": "Reported Speech appears on Jan 22 but Direct Speech has not been taught to this class. Students need to understand direct quotation before learning how to convert it to reported form.",
          "date": "2026-01-22",
          "recommendation": "Add a Direct Speech lesson before Jan 22, or swap the Jan 22 Reported Speech lesson with the earlier Grammar slot."
        }
      ]
    }
  },
  "summary": {
    "totalLessons": 39,
    "totalClasses": 3,
    "criticalCount": 2,
    "warningCount": 5,
    "suggestionCount": 8
  }
}
```

**Finding types** (use these in the `type` field):
- `prerequisite_violation` — topic taught before its prerequisite
- `pacing_issue` — too few or too many lessons for a topic
- `gap` — continuity gap, skill gap, or holiday gap
- `exam_proximity` — new content too close to exam, or missing revision
- `cross_skill_dependency` — missing pre-teaching (vocab before reading, model texts before writing, etc.)
- `suggestion` — proactive improvement ideas

**Severity values**: `critical`, `warning`, `suggestion`

**Every finding MUST have**: type, severity, title, detail, recommendation.
The `date` field is optional but strongly preferred when relevant.

## Output
- Write analysis results to `data/analysis-results.json` using the schema above
- Generate reports in `reports/` directory
- For CLI output, use plain text with severity indicators (🔴🟡🔵)
