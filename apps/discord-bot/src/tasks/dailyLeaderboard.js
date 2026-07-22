const { getLeaderboard } = require('../api/client');
const { gameEmbed } = require('../utils/embeds');
const { getMedal, formatStat, formatPercent } = require('../utils/formatting');

const CHANNEL_ID = process.env.LEADERBOARD_CHANNEL_ID;

async function dailyLeaderboard(client) {
  if (!CHANNEL_ID) return;

  try {
    const channel = await client.channels.fetch(CHANNEL_ID);
    if (!channel) return;

    const categories = [
      { key: 'wpm', label: 'WPM', fmt: (v) => formatStat(v, 1) },
      { key: 'xp', label: 'XP', fmt: (v) => formatStat(v, 0) },
      { key: 'accuracy', label: 'Accuracy', fmt: (v) => formatPercent(v) },
    ];

    for (const cat of categories) {
      const { data } = await getLeaderboard(cat.key, 'all-time');
      const top = data?.slice(0, 10);
      if (!top?.length) continue;

      const desc = top
        .map((e, i) => `${getMedal(i)} **${e.username}** — ${cat.fmt(e.value)}`)
        .join('\n');

      const embed = gameEmbed({ author: `Daily Leaderboard — ${cat.label}` })
        .setDescription(desc);

      await channel.send({ embeds: [embed] });
    }
  } catch (err) {
    console.error('Daily leaderboard task failed:', err.message);
  }
}

module.exports = { dailyLeaderboard };
