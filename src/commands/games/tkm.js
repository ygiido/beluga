const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN } = require('../../utils/embedHelper');

const CHOICES = {
  tas: { name: 'Taş', emoji: '🪨', beats: 'makas' },
  kagit: { name: 'Kağıt', emoji: '📄', beats: 'tas' },
  makas: { name: 'Makas', emoji: '✂️', beats: 'kagit' }
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tkm')
    .setDescription('Taş, Kağıt, Makas oyna (Bota karşı veya bir arkadaşına meydan oku)!')
    .addUserOption(opt =>
      opt.setName('rakip')
        .setDescription('Meydan okumak istediğiniz kullanıcı (Boş bırakırsanız botla oynarsınız)')
    ),

  async execute(interaction) {
    const challenger = interaction.user;
    const opponent = interaction.options.getUser('rakip');

    // 1. Durum: Bota karşı tek kişilik oyun
    if (!opponent || opponent.id === interaction.client.user.id) {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('tkm_tas').setLabel('Taş').setEmoji('🪨').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('tkm_kagit').setLabel('Kağıt').setEmoji('📄').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('tkm_makas').setLabel('Makas').setEmoji('✂️').setStyle(ButtonStyle.Danger)
      );

      const embed = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle('✂️ Taş - Kağıt - Makas (Bota Karşı)')
        .setDescription('Aşağıdaki butonlardan birine basarak hamleni yap!')
        .setTimestamp();

      const response = await interaction.reply({ embeds: [embed], components: [row] });

      const collector = response.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 30000
      });

      collector.on('collect', async i => {
        if (i.user.id !== challenger.id) {
          return i.reply({ content: 'Bu oyunu sen başlatmadın!', ephemeral: true });
        }

        const userPick = i.customId.replace('tkm_', '');
        const botOptions = ['tas', 'kagit', 'makas'];
        const botPick = botOptions[Math.floor(Math.random() * botOptions.length)];

        let resultTitle = '';
        let resultColor = COLORS.PRIMARY;
        let rewardText = '';

        if (userPick === botPick) {
          resultTitle = '🤝 Berabere!';
          resultColor = COLORS.WARNING;
          rewardText = 'İkiniz de aynı hamleyi yaptınız!';
        } else if (CHOICES[userPick].beats === botPick) {
          resultTitle = '🎉 Tebrikler, Kazandın!';
          resultColor = COLORS.SUCCESS;
          await userModel.addMoney(challenger.id, 100, 'wallet');
          await userModel.addXp(challenger.id, 15);
          rewardText = `**+100** ${COIN} ve **+15 XP** kazandın!`;
        } else {
          resultTitle = '💀 Bot Kazandı!';
          resultColor = COLORS.ERROR;
          rewardText = 'Bir dahaki sefere daha iyi şanslar!';
        }

        const resEmbed = new EmbedBuilder()
          .setColor(resultColor)
          .setTitle(resultTitle)
          .setDescription(`
**Senin Seçimin:** ${CHOICES[userPick].emoji} ${CHOICES[userPick].name}
**Botun Seçimi:** ${CHOICES[botPick].emoji} ${CHOICES[botPick].name}

${rewardText}
          `)
          .setTimestamp();

        collector.stop();
        await i.update({ embeds: [resEmbed], components: [] });
      });

      collector.on('end', async (_, reason) => {
        if (reason === 'time') {
          await interaction.editReply({ content: '⏰ Hamle yapma süresi doldu!', embeds: [], components: [] }).catch(() => null);
        }
      });
      return;
    }

    // 2. Durum: Başka bir kullanıcıya karşı düello
    if (opponent.bot) {
      return interaction.reply({ content: 'Diğer botlarla düello yapamazsın!', ephemeral: true });
    }

    if (opponent.id === challenger.id) {
      return interaction.reply({ content: 'Kendine meydan okuyamazsın!', ephemeral: true });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('pvp_tas').setLabel('Taş').setEmoji('🪨').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('pvp_kagit').setLabel('Kağıt').setEmoji('📄').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('pvp_makas').setLabel('Makas').setEmoji('✂️').setStyle(ButtonStyle.Danger)
    );

    const duelEmbed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('⚔️ Taş - Kağıt - Makas Düellosu!')
      .setDescription(`
<@${challenger.id}> vs <@${opponent.id}>

İki oyuncu da aşağıdaki butonlara tıklayarak **gizlice** seçimini yapmalıdır!
Hamleleriniz diğer oyuncudan gizlenecektir.
      `)
      .setFooter({ text: 'Her iki oyuncunun seçmesi için 45 saniyesi var' })
      .setTimestamp();

    const response = await interaction.reply({
      content: `<@${challenger.id}> ve <@${opponent.id}>`,
      embeds: [duelEmbed],
      components: [row]
    });

    let challengerChoice = null;
    let opponentChoice = null;

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 45000
    });

    collector.on('collect', async i => {
      if (i.user.id !== challenger.id && i.user.id !== opponent.id) {
        return i.reply({ content: 'Bu düello senin için değil!', ephemeral: true });
      }

      const pick = i.customId.replace('pvp_', '');

      if (i.user.id === challenger.id) {
        if (challengerChoice) return i.reply({ content: 'Zaten bir seçim yaptın!', ephemeral: true });
        challengerChoice = pick;
        await i.reply({ content: `✅ Seçimin kaydedildi: ${CHOICES[pick].emoji} ${CHOICES[pick].name}`, ephemeral: true });
      } else if (i.user.id === opponent.id) {
        if (opponentChoice) return i.reply({ content: 'Zaten bir seçim yaptın!', ephemeral: true });
        opponentChoice = pick;
        await i.reply({ content: `✅ Seçimin kaydedildi: ${CHOICES[pick].emoji} ${CHOICES[pick].name}`, ephemeral: true });
      }

      if (challengerChoice && opponentChoice) {
        collector.stop('both_picked');
      }
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'both_picked') {
        let winnerText = '';
        let color = COLORS.SUCCESS;

        if (challengerChoice === opponentChoice) {
          winnerText = '🤝 Dostluk kazandı, berabere!';
          color = COLORS.WARNING;
        } else if (CHOICES[challengerChoice].beats === opponentChoice) {
          winnerText = `👑 **Kazanan:** <@${challenger.id}>!`;
          await userModel.addMoney(challenger.id, 200, 'wallet');
          await userModel.addXp(challenger.id, 25);
        } else {
          winnerText = `👑 **Kazanan:** <@${opponent.id}>!`;
          await userModel.addMoney(opponent.id, 200, 'wallet');
          await userModel.addXp(opponent.id, 25);
        }

        const finishEmbed = new EmbedBuilder()
          .setColor(color)
          .setTitle('⚔️ Düello Sona Erdi!')
          .setDescription(`
<@${challenger.id}>: ${CHOICES[challengerChoice].emoji} **${CHOICES[challengerChoice].name}**
<@${opponent.id}>: ${CHOICES[opponentChoice].emoji} **${CHOICES[opponentChoice].name}**

${winnerText}
          `)
          .setTimestamp();

        await interaction.editReply({ content: null, embeds: [finishEmbed], components: [] });
      } else {
        await interaction.editReply({ content: '⏰ Oyuncular zamanında seçim yapmadı, düello iptal edildi.', embeds: [], components: [] }).catch(() => null);
      }
    });
  }
};
