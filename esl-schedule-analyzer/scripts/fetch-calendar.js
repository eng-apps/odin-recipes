#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const readline = require('readline');

// Paths
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const CONFIG_DIR = path.join(ROOT, 'config');
const CREDENTIALS_PATH = process.env.GOOGLE_CALENDAR_CREDENTIALS || path.join(ROOT, 'credentials.json');
const TOKEN_PATH = path.join(ROOT, '.token.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'parsed-schedule.json');
const TERM_DATES_PATH = path.join(CONFIG_DIR, 'term-dates.json');

// Exam keyword patterns
const EXAM_KEYWORDS = /\b(exam|test|assessment|quiz|mock|dse)\b/i;

// Parse CLI arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    from: null,
    to: null,
    calendar: null,
    dryRun: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--from':
        options.from = args[++i];
        break;
      case '--to':
        options.to = args[++i];
        break;
      case '--calendar':
        options.calendar = args[++i];
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      default:
        console.warn(`Unknown argument: ${args[i]}`);
    }
  }

  return options;
}

// Get term date range from config
function getTermDates() {
  const termConfig = JSON.parse(fs.readFileSync(TERM_DATES_PATH, 'utf8'));
  const currentTerm = termConfig.currentTerm;
  const term = termConfig.terms[currentTerm];

  if (!term) {
    throw new Error(`Current term "${currentTerm}" not found in term-dates.json`);
  }

  return { from: term.from, to: term.to };
}

// Load or create OAuth2 credentials
async function authorize() {
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    console.error('\n❌ Google Calendar credentials not found.');
    console.error('\nSetup instructions:');
    console.error('  1. Go to https://console.cloud.google.com/');
    console.error('  2. Create a project (or select an existing one)');
    console.error('  3. Enable the Google Calendar API');
    console.error('  4. Go to Credentials → Create Credentials → OAuth 2.0 Client ID');
    console.error('  5. Application type: Desktop app');
    console.error('  6. Download the JSON file');
    console.error('  7. Save it as credentials.json in the project root');
    console.error(`\n  Expected path: ${CREDENTIALS_PATH}`);
    console.error('  Or set GOOGLE_CALENDAR_CREDENTIALS env variable to the path.\n');
    process.exit(1);
  }

  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf8'));
  const { client_secret, client_id, redirect_uris } = credentials.installed || credentials.web;
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

  // Check for existing token
  if (fs.existsSync(TOKEN_PATH)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
    oAuth2Client.setCredentials(token);
    return oAuth2Client;
  }

  // No token — need to authorize
  return getNewToken(oAuth2Client);
}

// Interactive OAuth flow
async function getNewToken(oAuth2Client) {
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.readonly'],
  });

  console.log('\n🔐 Authorization required. Visit this URL to grant access:\n');
  console.log(`  ${authUrl}\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve, reject) => {
    rl.question('Enter the authorization code: ', async (code) => {
      rl.close();
      try {
        const { tokens } = await oAuth2Client.getToken(code.trim());
        oAuth2Client.setCredentials(tokens);
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
        console.log('✅ Token saved for future use.\n');
        resolve(oAuth2Client);
      } catch (err) {
        reject(new Error(`Failed to retrieve access token: ${err.message}`));
      }
    });
  });
}

// Fetch events from Google Calendar
async function fetchEvents(auth, options) {
  const calendar = google.calendar({ version: 'v3', auth });

  // Determine date range
  let { from, to } = options.from && options.to
    ? { from: options.from, to: options.to }
    : getTermDates();

  const timeMin = new Date(`${from}T00:00:00Z`).toISOString();
  const timeMax = new Date(`${to}T23:59:59Z`).toISOString();

  console.log(`📅 Fetching events from ${from} to ${to}...`);

  // Find the target calendar
  let calendarId = 'primary';
  if (options.calendar) {
    const calendarList = await calendar.calendarList.list();
    const match = calendarList.data.items.find(
      (cal) => cal.summary.toLowerCase() === options.calendar.toLowerCase()
    );
    if (match) {
      calendarId = match.id;
      console.log(`📌 Using calendar: "${match.summary}"`);
    } else {
      console.warn(`⚠️  Calendar "${options.calendar}" not found. Available calendars:`);
      calendarList.data.items.forEach((cal) => console.warn(`   - ${cal.summary}`));
      console.warn('   Falling back to primary calendar.\n');
    }
  }

  // Fetch all events (handle pagination)
  let allEvents = [];
  let pageToken = null;

  do {
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500,
      pageToken,
    });

    allEvents = allEvents.concat(response.data.items || []);
    pageToken = response.data.nextPageToken;
  } while (pageToken);

  console.log(`📬 Fetched ${allEvents.length} events.\n`);
  return { events: allEvents, termRange: { from, to } };
}

// Parse a single calendar event
function parseEvent(event) {
  const title = (event.summary || '').trim();
  const description = (event.description || '').trim();

  // Extract date and time
  const startDate = event.start.dateTime || event.start.date;
  const endDate = event.end.dateTime || event.end.date;

  const dateObj = new Date(startDate);
  const date = startDate.substring(0, 10);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const day = days[dateObj.getDay()];

  // Extract time range if available
  let time = '';
  if (event.start.dateTime) {
    const startTime = event.start.dateTime.substring(11, 16);
    const endTime = event.end.dateTime.substring(11, 16);
    time = `${startTime}-${endTime}`;
  }

  // Parse title: expected format "[Class] - [Skill]"
  // Handle variations: extra spaces, different separators
  const titleMatch = title.match(/^(\d[A-Za-z])\s*[-–—:]\s*(.+)$/);

  if (!titleMatch) {
    // Check if it's an exam entry without class-skill format
    if (EXAM_KEYWORDS.test(title)) {
      // Try to extract class from exam title
      const classMatch = title.match(/\b(\d[A-Za-z])\b/);
      return {
        parsed: false,
        isExam: true,
        class: classMatch ? classMatch[1].toUpperCase() : null,
        date,
        day,
        time,
        title,
        description,
        calendarEventId: event.id,
      };
    }

    return {
      parsed: false,
      isExam: false,
      date,
      day,
      time,
      title,
      description,
      calendarEventId: event.id,
      reason: 'Could not parse class/skill from title',
    };
  }

  const className = titleMatch[1].toUpperCase();
  const skill = titleMatch[2].trim();

  // Check if it's an exam
  const isExam = EXAM_KEYWORDS.test(title) || EXAM_KEYWORDS.test(description);

  // Parse description for topic, materials, notes
  const descLines = description.split('\n').map((l) => l.trim()).filter(Boolean);
  let topic = '';
  let materials = '';
  let notes = '';

  if (descLines.length > 0) {
    // First line is usually the topic
    topic = descLines[0];

    // Look for material references
    const materialPatterns = /\b(textbook|unit|p\.\s*\d|page|worksheet|handout|workbook)/i;
    const remainingLines = descLines.slice(1);

    const materialLines = [];
    const noteLines = [];

    for (const line of remainingLines) {
      if (materialPatterns.test(line)) {
        materialLines.push(line);
      } else {
        noteLines.push(line);
      }
    }

    materials = materialLines.join('; ');
    notes = noteLines.join('; ');
  }

  return {
    parsed: true,
    isExam,
    class: className,
    date,
    day,
    time,
    skill,
    topic,
    materials,
    notes,
    rawTitle: title,
    rawDescription: description,
    calendarEventId: event.id,
  };
}

// Organize parsed events into structured output
function buildSchedule(parsedEvents, termRange) {
  const classes = {};
  const warnings = [];

  for (const event of parsedEvents) {
    if (!event.parsed) {
      if (event.isExam && event.class) {
        // Unparsed exam with a detected class — add to that class's exams
        if (!classes[event.class]) {
          classes[event.class] = { lessons: [], exams: [] };
        }
        classes[event.class].exams.push({
          date: event.date,
          title: event.title,
          rawDescription: event.description,
        });
      } else {
        warnings.push({
          event: event.title,
          date: event.date,
          reason: event.reason || 'Could not parse class/skill from title',
        });
      }
      continue;
    }

    const cls = event.class;
    if (!classes[cls]) {
      classes[cls] = { lessons: [], exams: [] };
    }

    if (event.isExam) {
      classes[cls].exams.push({
        date: event.date,
        title: event.rawTitle,
        rawDescription: event.rawDescription,
      });
    }

    // Add to lessons regardless (exams are also "lessons" in the schedule)
    classes[cls].lessons.push({
      date: event.date,
      day: event.day,
      time: event.time,
      skill: event.skill,
      topic: event.topic,
      materials: event.materials,
      notes: event.notes,
      isExam: event.isExam,
      rawTitle: event.rawTitle,
      rawDescription: event.rawDescription,
      calendarEventId: event.calendarEventId,
    });
  }

  // Sort lessons chronologically within each class
  for (const cls of Object.keys(classes)) {
    classes[cls].lessons.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    classes[cls].exams.sort((a, b) => a.date.localeCompare(b.date));
  }

  return {
    fetchedAt: new Date().toISOString(),
    termRange,
    classes,
    warnings,
  };
}

// Print summary
function printSummary(schedule) {
  const classNames = Object.keys(schedule.classes).sort();
  const totalLessons = classNames.reduce(
    (sum, cls) => sum + schedule.classes[cls].lessons.length,
    0
  );
  const totalExams = classNames.reduce(
    (sum, cls) => sum + schedule.classes[cls].exams.length,
    0
  );

  console.log('━━━ Schedule Summary ━━━');
  console.log(`📅 Term: ${schedule.termRange.from} to ${schedule.termRange.to}`);
  console.log(`📚 Classes found: ${classNames.length} (${classNames.join(', ')})`);
  console.log(`📝 Total lessons: ${totalLessons}`);
  console.log(`📋 Total exams/assessments: ${totalExams}`);

  for (const cls of classNames) {
    const data = schedule.classes[cls];
    const skills = [...new Set(data.lessons.map((l) => l.skill))];
    console.log(`\n  ${cls}: ${data.lessons.length} lessons, ${data.exams.length} exams`);
    console.log(`      Skills: ${skills.join(', ')}`);
  }

  if (schedule.warnings.length > 0) {
    console.log(`\n⚠️  ${schedule.warnings.length} parsing warning(s):`);
    for (const w of schedule.warnings) {
      console.log(`   - "${w.event}" (${w.date}): ${w.reason}`);
    }
    console.log('\n  💡 Tip: Ensure calendar entries follow the format "[Class] - [Skill]"');
    console.log('     e.g. "3A - Grammar" or "1B - Writing"');
  }

  console.log('');
}

// Main
async function main() {
  const options = parseArgs();

  try {
    const auth = await authorize();
    const { events, termRange } = await fetchEvents(auth, options);

    if (events.length === 0) {
      console.warn('⚠️  No events found in the specified date range.');
      console.warn('    Check that:');
      console.warn('    - The date range is correct');
      console.warn('    - You selected the right calendar');
      console.warn('    - There are events in this period\n');
      return;
    }

    // Parse all events
    const parsedEvents = events.map(parseEvent);
    const schedule = buildSchedule(parsedEvents, termRange);

    // Print summary
    printSummary(schedule);

    // Save or dry-run
    if (options.dryRun) {
      console.log('🔍 Dry run — no files saved.');
      console.log('   Run without --dry-run to save to data/parsed-schedule.json\n');
    } else {
      // Ensure data directory exists
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      fs.writeFileSync(OUTPUT_PATH, JSON.stringify(schedule, null, 2));
      console.log(`✅ Schedule saved to ${path.relative(ROOT, OUTPUT_PATH)}\n`);
    }
  } catch (err) {
    console.error(`\n❌ Error: ${err.message}\n`);
    process.exit(1);
  }
}

main();
