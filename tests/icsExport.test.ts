import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoadmapIcs } from '../src/lib/icsExport.ts';

test('buildRoadmapIcs outputs valid RFC 5545 calendar events with escaped text', () => {
  const ics = buildRoadmapIcs({
    roleTitle: 'Full Stack, Web',
    startDate: new Date('2027-01-04T00:00:00Z'),
    weeks: [
      {
        weekNumber: 1,
        timelineLabel: 'Weeks 1–2',
        learningFocus: 'React; Hooks',
        suggestedActivity: 'Build a counter, deploy it.',
        estimatedHours: 10,
        skillIds: ['react'],
        tasks: [
          { id: 't1', title: 'Learn useState', isDone: true },
          { id: 't2', title: 'Build app', isDone: false },
        ],
      },
    ],
  });

  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270104/);
  assert.match(ics, /DTEND;VALUE=DATE:20270111/);
  assert.match(ics, /React\\; Hooks/);
  assert.match(ics, /\[x\] Learn useState/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
});
