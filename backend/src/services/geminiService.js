const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;

function getGenAI() {
  if (!genAI) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured. Please add it to your .env file.');
    }
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
}

/**
 * Analyses a single email using Gemini and returns structured data.
 *
 * @param {object} email - Parsed email object from gmailService
 * @returns {Promise<object>} - AI analysis result
 */
async function analyzeEmail(email) {
  const model = getGenAI().getGenerativeModel({ model: 'gemini-3.5-flash-lite' });

  const prompt = `You are an AI assistant for a college student. Analyse the following email and return a JSON object (no markdown, no code fences — raw JSON only).

Email details:
Subject: ${email.subject}
From: ${email.from}
Date: ${email.date}
Body preview: ${email.body || email.snippet}

Return exactly this JSON structure:
{
  "summary": "2-3 sentence summary of what this email is about",
  "tasks": ["task 1", "task 2"],
  "deadlines": ["deadline description with date if mentioned"],
  "priority": "High" or "Medium" or "Low",
  "actionRequired": true or false,
  "category": "Academic" or "Administrative" or "Event" or "Financial" or "Social" or "Other"
}

Rules:
- priority should be "High" if the email requires urgent action, has a deadline within 48 hours, or involves grades/registration/financial aid.
- priority should be "Medium" if it requires action within a week.
- priority should be "Low" if it is informational or no action is needed.
- tasks should be an empty array [] if no tasks are required.
- deadlines should be an empty array [] if no deadlines are mentioned.
- Keep summary concise and specific to a college student context.`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Strip any accidental markdown code fences
    const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

    const parsed = JSON.parse(cleaned);

    // Validate / normalise fields
    return {
      summary:        parsed.summary       || 'No summary available.',
      tasks:          Array.isArray(parsed.tasks)     ? parsed.tasks     : [],
      deadlines:      Array.isArray(parsed.deadlines) ? parsed.deadlines : [],
      priority:       ['High', 'Medium', 'Low'].includes(parsed.priority) ? parsed.priority : 'Medium',
      actionRequired: typeof parsed.actionRequired === 'boolean' ? parsed.actionRequired : false,
      category:       parsed.category      || 'Other',
    };
  } catch (err) {
    console.error(`[Gemini] Failed to analyse email "${email.subject}":`, err.message);
    return {
      summary:        `Could not analyse this email. Snippet: ${email.snippet?.slice(0, 100)}`,
      tasks:          [],
      deadlines:      [],
      priority:       'Low',
      actionRequired: false,
      category:       'Other',
    };
  }
}

/**
 * Analyses an array of emails, rate-limiting to avoid API quota issues.
 *
 * @param {Array}  emails - Array of email objects
 * @returns {Promise<Array>} - Emails with .analysis field added
 */
async function analyzeEmails(emails) {
  const results = [];

  for (const email of emails) {
    const analysis = await analyzeEmail(email);
    results.push({ ...email, analysis });

    // Small delay between calls to respect Gemini rate limits
    if (emails.length > 1) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  return results;
}

module.exports = { analyzeEmail, analyzeEmails };
