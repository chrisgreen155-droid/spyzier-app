import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { scriptFor, metricReview, debateInvitation } from './coach.js';

test('scripts use the creator’s topic, audience, and chosen format', () => {
  const script = scriptFor('bread', 'new bakers', 'demonstrate');
  assert.match(script, /show you something useful about bread/);
  assert.match(script, /new bakers/);
  assert.match(script, /own words/);
});

test('metrics compare against the baseline and identify a small sample', () => {
  const review = metricReview({ platform: 'YouTube', metric: 'watch', period: '7 days', current: 15, baseline: 10, sample: 3 });
  assert.match(review, /50\.0% above/);
  assert.match(review, /small sample/);
  assert.match(review, /hypothesis/);
});

test('zero baselines are not presented as percentage changes', () => {
  const review = metricReview({ platform: 'TikTok', metric: 'views', period: '7 days', current: 10, baseline: 0, sample: 5 });
  assert.match(review, /not meaningful/);
});

test('rejects invalid numbers and out-of-range retention', () => {
  const input = { platform: 'Snapchat', metric: 'retention', period: '7 days', current: 101, baseline: 50, sample: 1 };
  assert.throws(() => metricReview(input));
  assert.throws(() => metricReview({ ...input, current: 50, sample: 1.5 }));
  assert.throws(() => metricReview({ ...input, current: NaN }));
});

test('debate invitation requests independent agreement', () => {
  const draft = debateInvitation('Sports', 'Best captain?', 'Clear reasoning');
  assert.match(draft, /Best captain\?/);
  assert.match(draft, /Clear reasoning/);
  assert.match(draft, /independent agreement/);
});
