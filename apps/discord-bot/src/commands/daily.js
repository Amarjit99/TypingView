const { SlashCommandBuilder } = require('discord.js');
const { getDailyChallenges } = require('../api/client');
const { gameEmbed, errorEmbed } = require('../utils/embeds');
const { formatPercent } = require('../utils/formatting');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Show today\'s daily challenges'),
  async execute(interaction) {
    await interaction.deferReply();

    try {
      const userId = interaction.user.id;
      const { data: challenges } = await getDailyChallenges(userId);

      if (!challenges?.length) {
        const embed = gameEmbed({ author: 'Daily Challenges' })
          .setDescription('No challenges available today. Check back tomorrow!');
        await interaction.editReply({ embeds: [embed] });
        return;
      }

      const desc = challenges
        .map((c, i) => {
          const status = c.completed ? '✅' : c.started ? '🔄' : '⬜';
          const progress = c.completed ? 'Complete' : `${c.progress ?? 0}/${c.target ?? '—'}`;
          return `${i + 1}. ${status} **${c.title}** — ${progress}${c.wpm ? ` | ${c.wpm} WPM` : ''}`;
        })
        .join('\n');

      const embed = gameEmbed({ author: 'Daily Challenges' })
        .setDescription(desc);

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Could not load daily challenges.')] });
    }
  },
};
