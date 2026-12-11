import { scriptFor, metricReview, debateInvitation } from './coach.js';

const byId = id => document.getElementById(id);

for (const id of ['topic', 'audience', 'period', 'question', 'criterion']) {
  const field = byId(id);
  const validate = () => field.setCustomValidity(field.value.trim() ? '' : 'Please enter a response.');
  field.addEventListener('input', validate);
  field.addEventListener('change', validate);
}

byId('coach-form').addEventListener('submit', event => {
  event.preventDefault();
  byId('script').value = scriptFor(byId('topic').value.trim(), byId('audience').value.trim(), byId('style').value);
  byId('coach-result').hidden = false;
});

byId('metrics-form').addEventListener('submit', event => {
  event.preventDefault();
  const result = byId('metrics-result');
  try {
    result.textContent = metricReview({
      platform: byId('platform').value,
      metric: byId('metric').value,
      period: byId('period').value,
      current: byId('current').valueAsNumber,
      baseline: byId('baseline').valueAsNumber,
      sample: byId('sample').valueAsNumber
    });
  } catch (error) {
    result.textContent = error.message;
  }
  result.hidden = false;
});

byId('debate-form').addEventListener('submit', event => {
  event.preventDefault();
  byId('invitation').value = debateInvitation(byId('category').value, byId('question').value.trim(), byId('criterion').value.trim());
  byId('debate-result').hidden = false;
});
