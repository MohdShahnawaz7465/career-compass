import type { RoadmapWeek } from '@/types/career';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/**
 * Generates an RFC 5545 .ics calendar file from a student's roadmap phases.
 * Pure client-side helper — works offline and imports into Google / Apple / Outlook Calendar.
 */
export function buildRoadmapIcs(args: {
  roleTitle: string;
  weeks: RoadmapWeek[];
  startDate?: Date;
}): string {
  const { roleTitle, weeks, startDate = new Date() } = args;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Compass//Career Roadmap//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Compass: ${roleTitle} Roadmap`)}`,
  ];

  const base = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));

  weeks.forEach((week, idx) => {
    const dtStart = new Date(base);
    dtStart.setUTCDate(base.getUTCDate() + idx * 7);
    const dtEnd = new Date(dtStart);
    dtEnd.setUTCDate(dtStart.getUTCDate() + 7);

    const taskLines = week.tasks.map((t) => `${t.isDone ? '[x]' : '[ ]'} ${t.title}`).join('\n');
    const description = [
      week.suggestedActivity,
      `Estimated time: ~${week.estimatedHours}h`,
      taskLines ? `Tasks:\n${taskLines}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:compass-w${week.weekNumber}-${idx}-${stamp}@career-compass`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(dtStart)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(dtEnd)}`,
      `SUMMARY:${escapeIcsText(`${roleTitle} · ${week.timelineLabel}: ${week.learningFocus}`)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
