const { SlashCommandBuilder } = require('discord.js');
const { createChallenge } = require('../api/client');
const { gameEmbed, errorEmbed, THEME } = require('../utils/embeds');

const TYPES = [
  { name: 'Standard', value: 'standard' },
  { name: 'Speed', value: 'speed' },
  { name: 'Accuracy', value: 'accuracy' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('challenge')
    .setDescription('Challenge another user to a typing duel')
    .addUserOption((opt) => opt.setName('opponent').setDescription('User to challenge').setRequired(true))
    .addStringOption((opt) =>
      opt.setName('type').setDescription('Challenge type').setRequired(false)
        .addChoices(...TYPES),
    )
    .addIntegerOption((opt) =>
      opt.setName('wager').setDescription('Gold wager amount').setRequired(false).setMinValue(0),
    ),
  async execute(interaction) {
    const opponent = interaction.options.getUser('opponent');
    const type = interaction.options.getString('type') || 'standard';
    const wager = interaction.options.getInteger('wager') || 0;

    if (opponent.id === interaction.user.id) {
      await interaction.reply({ embeds: [errorEmbed('You cannot challenge yourself.')], ephemeral: true });
      return;
    }

    await interaction.deferReply();

    try {
      const { data: result } = await createChallenge({
        challengerId: interaction.user.id,
        opponentId: opponent.id,
        type,
        wager,
      });

      const embed = gameEmbed({ author: 'Challenge Created' })
        .setDescription(`<@${interaction.user.id}> challenged <@${opponent.id}> to a **${type}** duel${wager > 0 ? ` for **${wager}** gold` : ''}!`)
        .addFields(
          { name: 'Challenge ID', value: result.id || '—', inline: true },
          { name: 'Status', value: result.status || 'Pending', inline: true },
        );

      await interaction.editReply({ embeds: [embed] });

      try {
        await opponent.send({
          embeds: [gameEmbed({ author: 'You\'ve Been Challenged!' })
            .setDescription(`<@${interaction.user.id}> challenged you to a **${type}** typing duel${wager > 0 ? ` for **${wager}** gold` : ''}!`)
            .setColor(THEME.warning)],
        });
      } catch {
        // DM blocked — silently continue
      }
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed('Could not create challenge.')] });
    }
  },
};
