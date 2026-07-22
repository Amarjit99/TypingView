const { SlashCommandBuilder } = require('discord.js');
const { getProfile } = require('../api/client');
const { gameEmbed, errorEmbed } = require('../utils/embeds');
const { formatStat, formatPercent, getMedal } = require('../utils/formatting');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Show TypeQuest profile stats')
    .addUserOption((opt) => opt.setName('user').setDescription('Discord user (defaults to you)')),
  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    await interaction.deferReply();

    try {
      const { data: profile } = await getProfile(target.id);
      const embed = gameEmbed({ author: `${target.username}'s Profile` })
        .setThumbnail(target.displayAvatarURL())
        .addFields(
          { name: 'Level', value: String(profile.level ?? '—'), inline: true },
          { name: 'Class', value: profile.class || '—', inline: true },
          { name: 'Rank', value: profile.rank ? `${getMedal(profile.rank - 1)} #${profile.rank}` : 'Unranked', inline: true },
          { name: 'WPM', value: formatStat(profile.wpm), inline: true },
          { name: 'Accuracy', value: formatPercent(profile.accuracy), inline: true },
          { name: 'XP', value: formatStat(profile.xp, 0), inline: true },
          { name: 'Gold', value: formatStat(profile.gold, 0), inline: true },
          { name: 'Wins', value: formatStat(profile.wins, 0), inline: true },
        );

      if (profile.webUrl) {
        embed.setURL(profile.webUrl);
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Could not load profile. Is your account linked?')] });
    }
  },
};
