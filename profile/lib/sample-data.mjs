function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates deterministic sample GitHub data when profile/data/github.json
 * has not been fetched yet. Cards using this data display a "Sample data" label.
 */
export function buildSampleData(username = 'kauxync') {
  const rand = seededRandom(
    username.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // Align start to Sunday 52 weeks ago (53 weeks total)
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 364 - start.getUTCDay());

  const weeks = [];
  let totalContributions = 0;
  let cursor = new Date(start);

  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > today) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        continue;
      }
      // Create a realistic 14-day longest streak around week 32-33
      const inHighlightStreak = (w === 32 && d >= 1) || (w === 33) || (w === 34 && d <= 2);
      const r = rand();
      let count = 0;
      if (inHighlightStreak) {
        count = 3 + Math.floor(rand() * 7);
      } else if (r > 0.38) {
        count = 1 + Math.floor(Math.pow(rand(), 1.8) * 10);
      }

      totalContributions += count;
      contributionDays.push({
        contributionCount: count,
        date: cursor.toISOString().slice(0, 10),
        weekday: d,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    if (contributionDays.length > 0) {
      weeks.push({ contributionDays });
    }
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 418,
      prs: 29,
      issues: 14,
      stars: 24,
      repos: 18,
      followers: 12,
    },
    languages: [
      { name: 'TypeScript', color: '#3178c6', size: 42000, percentage: 42 },
      { name: 'JavaScript', color: '#f1e05a', size: 28000, percentage: 28 },
      { name: 'CSS', color: '#663399', size: 15000, percentage: 15 },
      { name: 'HTML', color: '#e34c26', size: 9000, percentage: 9 },
      { name: 'Python', color: '#3572A5', size: 6000, percentage: 6 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}
