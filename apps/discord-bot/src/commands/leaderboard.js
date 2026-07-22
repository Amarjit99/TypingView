const { SlashCommandBuilder } = require('discord.js');
const { getLeaderboard } = require('../api/client');
const { gameEmbed, errorEmbed } = require('../utils/embeds');
const { getMedal, formatStat, formatPercent } = require('../utils/formatting');

const CATEGORIES = {
  wpm: 'WPM',
  accuracy: 'Accuracy',
  xp: 'XP',
  gold: 'Gold',
  wins: 'Wins',
};

const PERIODS = ['all-time', 'monthly', 'weekly'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Show top 10 players')
    .addStringOption((opt) =>
      opt.setName('category').setDescription('Stat category').setRequired(false)
        .addChoices(...Object.entries(CATEGORIES).map(([k, v]) => ({ name: v, value: k }))),
    )
    .addStringOption((opt) =>
      opt.setName('period').setDescription('Time period').setRequired(false)
        .addChoices(...PERIODS.map((p) => ({ name: p, value: p }))),
    ),
  async execute(interaction) {
    const category = interaction.options.getString('category') || 'wpm';
    const period = interaction.options.getString('period') || 'all-time';
    await interaction.deferReply();

    try {
      const { data } = await getLeaderboard(category, period);
      const entries = data.slice(0, 10);
      if (!entries.length) {
        await interaction.editReply({ embeds: [errorEmbed('No leaderboard data available.')] });
        return;
      }

      const desc = entries
        .map((e, i) => {
          const medal = getMedal(i);
          let stat;
          if (category === 'accuracy') stat = formatPercent(e.value);
          else stat = formatStat(e.value, category === 'xp' || category === 'gold' || category === 'wins' ? 0 : 1);
          return `${medal} **${e.username}** — ${stat} ${CATEGORIES[category]}`;
        })
        .join('\n');

      const embed = gameEmbed({ author: `Leaderboard — ${CATEGORIES[category]}` })
        .setDescription(desc)
        .setFooter({ text: `Period: ${period} • TypeQuest` });

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Could not fetch leaderboard.')] });
    }
  },
};
