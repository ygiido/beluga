const {
  Events,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder
} = require('discord.js');
const userModel = require('../database/userModel');
const guildModel = require('../database/guildModel');
const { COLORS } = require('../utils/embedHelper');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    // 1. Slash Komutları
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) {
        console.error(`Komut bulunamadı: ${interaction.commandName}`);
        return;
      }

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(`[Komut Hatası] /${interaction.commandName}:`, error);
        const replyPayload = {
          content: '❌ Bu komut çalıştırılırken bir hata oluştu.',
          ephemeral: true
        };

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(replyPayload).catch(() => null);
        } else {
          await interaction.reply(replyPayload).catch(() => null);
        }
      }
      return;
    }

    // 2. Global Buton Tetikleyicileri
    if (interaction.isButton()) {
      if (interaction.customId === 'btn_edit_bio') {
        const userData = await userModel.getUser(interaction.user.id);
        const modal = new ModalBuilder()
          .setCustomId('modal_edit_bio')
          .setTitle('✏️ Biyografini Düzenle');

        const bioInput = new TextInputBuilder()
          .setCustomId('bio_text')
          .setLabel('Profil Biyografiniz')
          .setStyle(TextInputStyle.Paragraph)
          .setPlaceholder('Kendinden bahset...')
          .setValue(userData.bio && userData.bio !== 'Henüz bir biyografi yazılmadı.' ? userData.bio : '')
          .setMaxLength(150)
          .setRequired(true);

        const row = new ActionRowBuilder().addComponents(bioInput);
        modal.addComponents(row);

        return interaction.showModal(modal);
      }
      return;
    }

    // 3. Modal Form Gönderimleri
    if (interaction.isModalSubmit()) {
      // Biyografi Güncelleme
      if (interaction.customId === 'modal_edit_bio') {
        const newBio = interaction.fields.getTextInputValue('bio_text').trim();
        await userModel.setBio(interaction.user.id, newBio);

        return interaction.reply({
          content: `✅ Biyografiniz başarıyla güncellendi:\n> *"${newBio}"*`,
          ephemeral: true
        });
      }

      // Anonim İtiraf Gönderimi
      if (interaction.customId === 'modal_itiraf') {
        const confession = interaction.fields.getTextInputValue('confession_text').trim();
        const guildData = await guildModel.getGuild(interaction.guild.id);
        
        let targetChannel = interaction.channel;
        if (guildData && guildData.confession_channel) {
          const found = interaction.guild.channels.cache.get(guildData.confession_channel);
          if (found) targetChannel = found;
        }

        const embed = new EmbedBuilder()
          .setColor(COLORS.PURPLE)
          .setTitle('🤫 Yeni Anonim İtiraf!')
          .setDescription(`>>> "${confession}"`)
          .setFooter({ text: 'Gizli İtiraf Kutusu • Gönderenin kimliği gizlidir' })
          .setTimestamp();

        try {
          await targetChannel.send({ embeds: [embed] });
          return interaction.reply({
            content: `✅ İtirafınız tamamen anonim olarak ${targetChannel.id === interaction.channel.id ? 'bu kanala' : `<#${targetChannel.id}> kanalına`} iletildi!`,
            ephemeral: true
          });
        } catch (err) {
          return interaction.reply({
            content: '❌ İtiraf gönderilirken bir hata oluştu. Kanal izinlerini kontrol edin.',
            ephemeral: true
          });
        }
      }
    }
  }
};
