const { SlashCommandBuilder } = require('discord.js');
const { getGuild } = require('../api/client');
const { gameEmbed, errorEmbed } = require('../utils/embeds');
const { formatStat, formatNumber } = require('../utils/formatting');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('guild')
    .setDescription('Show guild stats')
    .addStringOption((opt) =>
      opt.setName('name').setDescription('Guild name').setRequired(true),
    ),
  async execute(interaction) {
    const name = interaction.options.getString('name');
    await interaction.deferReply();

    try {
      const { data: guild } = await getGuild(name);
      const embed = gameEmbed({ author: `${guild.name} — Guild Stats` })
        .setThumbnail(guild.icon || null)
        .addFields(
          { name: 'Level', value: String(guild.level ?? '—'), inline: true },
          { name: 'Members', value: String(guild.memberCount ?? '—'), inline: true },
          { name: 'Rank', value: guild.rank ? `#${guild.rank}` : '—', inline: true },
          { name: 'Wins', value: formatStat(guild.wins, 0), inline: true },
          { name: 'Losses', value: formatStat(guild.losses, 0), inline: true },
          { name: 'Win Rate', value: guild.wins && guild.losses ? `${((guild.wins / (guild.wins + guild.losses)) * 100).toFixed(1)}%` : '—', inline: true },
        );

      if (guild.topMembers?.length) {
        const top = guild.topMembers
          .slice(0, 5)
          .map((m, i) => `${i + 1}. **${m.username}** — Lv.${m.level} | ${m.wpm} WPM`)
          .join('\n');
        embed.addFields({ name: 'Top Members', value: top });
      }

      if (guild.battleRecord) {
        embed.addFields({ name: 'Battle Record', value: `W${guild.battleRecord.wins} / L${guild.battleRecord.losses} / D${guild.battleRecord.draws}` });
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Guild not found.')] });
    }
  },
};
