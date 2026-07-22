const { EmbedBuilder, Colors } = require('discord.js');

const THEME = {
  primary: 0x00d4aa,
  secondary: 0x0a1628,
  accent: 0x7c3aed,
  danger: 0xef4444,
  warning: 0xf59e0b,
  success: 0x22c55e,
  muted: 0x64748b,
};

function gameEmbed(data = {}) {
  return new EmbedBuilder()
    .setColor(THEME.primary)
    .setFooter({ text: 'TypeQuest', iconURL: 'https://typingmaster.ai/favicon.png' })
    .setTimestamp()
    .setAuthor({ name: data.author || 'TypeQuest', iconURL: 'https://typingmaster.ai/favicon.png' });
}

function errorEmbed(message) {
  return new EmbedBuilder()
    .setColor(THEME.danger)
    .setTitle('Error')
    .setDescription(message)
    .setFooter({ text: 'TypeQuest', iconURL: 'https://typingmaster.ai/favicon.png' })
    .setTimestamp();
}

module.exports = { THEME, gameEmbed, errorEmbed };
