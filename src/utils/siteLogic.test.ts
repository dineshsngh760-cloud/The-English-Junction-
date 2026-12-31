import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  validateEnquiryForm,
  reorderItems,
  cosineSimilarity,
  sanitizeHref,
  pushHistory,
  undoHistory,
  redoHistory,
  filterSchedulesByDay,
} from './siteLogic';

test('buildWhatsAppUrl encodes dynamic enquiry fields properly', () => {
  const url = buildWhatsAppUrl('+91 91110-22119', {
    fullName: 'Aarav Sharma',
    mobile: '9876543210',
    course: 'Spoken English',
    preferredBatch: 'Evening Slot',
    contactPreference: 'WhatsApp',
    message: 'Looking for details & fees.',
  });
  assert.ok(url.startsWith('https://wa.me/919111022119?text='));
  const decoded = decodeURIComponent(url.split('text=')[1]);
  assert.ok(decoded.includes('Name: Aarav Sharma'));
  assert.ok(decoded.includes('Course: Spoken English'));
  assert.ok(decoded.includes('Preferred Batch: Evening Slot'));
  assert.ok(decoded.includes('Message: Looking for details & fees.'));
});

test('validateEnquiryForm rejects empty required fields and invalid phone', () => {
  const errs = validateEnquiryForm({
    fullName: 'A',
    mobile: '1234',
    course: '',
    preferredBatch: '',
    contactPreference: 'WhatsApp',
    message: '',
    consent: false,
  });
  assert.ok(errs.fullName);
  assert.ok(errs.mobile);
  assert.ok(errs.course);
  assert.ok(errs.consent);
});

test('validateEnquiryForm passes with valid fields', () => {
  const errs = validateEnquiryForm({
    fullName: 'Priya Verma',
    mobile: '9111022119',
    course: 'Public Speaking',
    preferredBatch: 'Saturday Workshop',
    contactPreference: 'Phone Call',
    message: 'Interested in speaking sessions.',
    consent: true,
  });
  assert.deepEqual(errs, {});
});

test('reorderItems moves elements immutably', () => {
  const input = ['a', 'b', 'c', 'd'];
  const out = reorderItems(input, 0, 2);
  assert.deepEqual(out, ['b', 'c', 'a', 'd']);
  assert.deepEqual(input, ['a', 'b', 'c', 'd']);
});

test('cosineSimilarity computes normalized similarity correctly', () => {
  assert.equal(Math.round(cosineSimilarity([1, 0], [1, 0]) * 100), 100);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([2, 2], [4, 4]) > 0.99, true);
});

test('sanitizeHref blocks unsafe javascript and data URIs', () => {
  assert.equal(sanitizeHref('javascript:alert(1)'), '#');
  assert.equal(sanitizeHref('data:text/html,<script>'), '#');
  assert.equal(sanitizeHref('https://www.instagram.com/the__englishjunction_bhopal/'), 'https://www.instagram.com/the__englishjunction_bhopal/');
  assert.equal(sanitizeHref('tel:+919111022119'), 'tel:+919111022119');
  assert.equal(sanitizeHref('#courses'), '#courses');
});

test('undo/redo history tracks editor revisions accurately', () => {
  let state = { past: [] as string[], present: 'v1', future: [] as string[] };
  state = pushHistory(state, 'v2');
  state = pushHistory(state, 'v3');
  state = undoHistory(state);
  assert.equal(state.present, 'v2');
  state = undoHistory(state);
  assert.equal(state.present, 'v1');
  state = redoHistory(state);
  assert.equal(state.present, 'v2');
});

test('filterSchedulesByDay filters entries cleanly', () => {
  const items = [
    { id: '1', day: 'Monday' as const, courseTitle: 'A', batchName: '', startTime: '', endTime: '', level: '', availability: 'Open' as const },
    { id: '2', day: 'Tuesday' as const, courseTitle: 'B', batchName: '', startTime: '', endTime: '', level: '', availability: 'Upcoming' as const },
  ];
  assert.equal(filterSchedulesByDay(items, 'Monday').length, 1);
  assert.equal(filterSchedulesByDay(items, 'All').length, 2);
});
