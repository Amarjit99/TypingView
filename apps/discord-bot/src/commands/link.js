const { SlashCommandBuilder } = require('discord.js');
const { gameEmbed, errorEmbed } = require('../utils/embeds');
const axios = require('axios');
const API_URL = process.env.API_URL || 'http://localhost:3001';
const API_KEY = process.env.API_KEY;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('link')
    .setDescription('Link your Discord account to TypeQuest')
    .addStringOption((opt) =>
      opt.setName('code').setDescription('Linking code from TypeQuest website').setRequired(true),
    ),
  async execute(interaction) {
    const code = interaction.options.getString('code');
    await interaction.deferReply({ ephemeral: true });

    try {
      const { data } = await axios.post(`${API_URL}/discord/link`, {
        discordId: interaction.user.id,
        code,
      }, { headers: { 'x-api-key': API_KEY } });

      const embed = gameEmbed({ author: 'Account Linked' })
        .setDescription(`Successfully linked <@${interaction.user.id}> to **${data.username}**.\nYou can now use all personalized commands.`)
        .setColor(0x22c55e);

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired linking code.';
      await interaction.editReply({ embeds: [errorEmbed(msg)] });
    }
  },
};
