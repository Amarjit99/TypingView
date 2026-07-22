const { SlashCommandBuilder } = require('discord.js');
const { getTournaments } = require('../api/client');
const { gameEmbed, errorEmbed } = require('../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tournament')
    .setDescription('Show active tournaments and brackets')
    .addStringOption((opt) =>
      opt.setName('status').setDescription('Filter by status').setRequired(false)
        .addChoices(
          { name: 'Active', value: 'active' },
          { name: 'Upcoming', value: 'upcoming' },
          { name: 'Completed', value: 'completed' },
        ),
    ),
  async execute(interaction) {
    const status = interaction.options.getString('status') || 'active';
    await interaction.deferReply();

    try {
      const { data: tournaments } = await getTournaments();
      const filtered = tournaments.filter((t) => !status || t.status === status);

      if (!filtered.length) {
        const embed = gameEmbed({ author: 'Tournaments' })
          .setDescription(`No ${status} tournaments found.`);
        await interaction.editReply({ embeds: [embed] });
        return;
      }

      const desc = filtered
        .slice(0, 10)
        .map((t) => {
          const badge = t.status === 'active' ? '🟢' : t.status === 'upcoming' ? '🟡' : '🔴';
          return `${badge} **${t.name}**\n└ Type: ${t.type} | Players: ${t.playerCount ?? '—'} | ${t.status}`;
        })
        .join('\n\n');

      const embed = gameEmbed({ author: `Tournaments — ${status.charAt(0).toUpperCase() + status.slice(1)}` })
        .setDescription(desc)
        .setFooter({ text: 'Use /tournament on a specific tournament for bracket details • TypeQuest' });

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Could not fetch tournaments.')] });
    }
  },
};
