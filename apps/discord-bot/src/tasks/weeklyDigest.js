const { getLeaderboard } = require('../api/client');
const { gameEmbed } = require('../utils/embeds');
const { getMedal, formatStat } = require('../utils/formatting');

const CHANNEL_ID = process.env.WEEKLY_DIGEST_CHANNEL_ID;

async function weeklyDigest(client) {
  if (!CHANNEL_ID) return;

  try {
    const channel = await client.channels.fetch(CHANNEL_ID);
    if (!channel) return;

    const { data } = await getLeaderboard('wpm', 'weekly');
    const top = data?.slice(0, 10);
    if (!top?.length) return;

    const desc = top
      .map((e, i) => `${getMedal(i)} **${e.username}** — ${formatStat(e.value, 1)} WPM`)
      .join('\n');

    const embed = gameEmbed({ author: 'Weekly Digest — Top WPM' })
      .setDescription(desc)
      .setFooter({ text: 'Another week of typing greatness! • TypeQuest' });

    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error('Weekly digest task failed:', err.message);
  }
}

module.exports = { weeklyDigest };
