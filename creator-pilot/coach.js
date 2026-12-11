export function scriptFor(topic, audience, style) {
  const openings = {
    talk: `Today, let's talk about ${topic}.`,
    demonstrate: `Let me show you something useful about ${topic}.`,
    interview: `Let's ask someone about their experience with ${topic}.`,
    avatar: `Here's a thought about ${topic}.`
  };
  return `Opening: ${openings[style] || openings.talk}\n\nFor: ${audience}\n\nMy perspective: [Add a specific experience or useful point in your own words.]\n\nWhy it matters: [Explain what your audience can take away.]\n\nConversation: [Ask an honest question you would like to hear answered.]`;
}

export function metricReview({ platform, metric, period, current, baseline, sample }) {
  const definitions = {
    views: 'Views count plays or displays according to the platform; repeat views may be included.',
    reach: 'Reach or unique viewers estimates distinct accounts reached, where available.',
    watch: 'Average watch time is the average viewing duration reported by the platform.',
    retention: 'Retention is the percentage retained as defined by the platform and report.',
    shares: 'Shares are the number of shares reported by the platform.',
    comments: 'Meaningful comments are a manual count of substantive responses, not all comments.',
    clicks: 'Link clicks are the clicks reported by the platform or link provider.',
    inquiries: 'Inquiries are the relevant messages or leads you counted.'
  };
  if (!definitions[metric] || !platform.trim() || !period.trim() ||
      !Number.isFinite(current) || !Number.isFinite(baseline) ||
      current < 0 || baseline < 0 || !Number.isInteger(sample) || sample < 1 ||
      (metric === 'retention' && (current > 100 || baseline > 100))) {
    throw new Error('Check your inputs. Numbers must be non-negative, and retention cannot exceed 100%.');
  }
  const change = baseline === 0
    ? 'A percentage change is not meaningful when the baseline is zero.'
    : `The current result is ${Math.abs((current - baseline) / baseline * 100).toFixed(1)}% ${current >= baseline ? 'above' : 'below'} your baseline.`;
  const suggestion = metric === 'watch' || metric === 'retention'
    ? 'Try stating the main point earlier in your next comparable video.'
    : 'Try one change to the topic or opening in your next comparable post.';
  return `${platform} · ${period}\n${definitions[metric]}\nCurrent: ${current}; baseline: ${baseline} across ${sample} post${sample === 1 ? '' : 's'}.\n${change}\n${sample < 5 ? 'This is a small sample; avoid firm conclusions. ' : ''}${suggestion} This is a hypothesis, not a guarantee.`;
}

export function debateInvitation(category, question, criterion) {
  return `Would you like to collaborate on a ${category.toLowerCase()} debate?\n\nQuestion: ${question}\nSuggested voting criterion: ${criterion}\n\nWe can each record an original response and review any shared material before publishing. Participation and publication require both of our independent agreement. We can link to each other's posts and keep the discussion respectful.`;
}
