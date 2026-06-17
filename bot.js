const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('./config.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

let countConfession = 1;

client.once('ready', () => {
    console.log(`🤖 Bot Confession [ ${client.user.tag} ] đã cấu hình giao diện chuẩn ảnh mẫu!`);
});

// Hàm dùng chung để tạo ra giao diện Bảng nút bấm Gửi Confession (Để tái sử dụng khi đẩy xuống dưới)
function taoBangGuiConfession() {
    const embed = new EmbedBuilder()
        .setColor('#607d8b')
        .setTitle('<:chill:1478367115944919130> Gửi Confession')
        .setDescription(
            '- Bạn có điều muốn nói nhưng ngại ngùng? Hãy gửi Confession ngay tại đây!\n' +
            '- Bạn có thể chọn gửi ẩn danh hoặc công khai.\n' +
            '- Hệ thống sẽ tự động tạo chủ đề để mọi người cùng thảo luận.'
        )
        .setFooter({ text: 'Cộng Đồng Việt - An toàn & Bảo mật' });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('cf_cong_khai')
                .setLabel('Công Khai')
                .setStyle(ButtonStyle.Success)
                .setEmoji('<:Robokek:1480564106195894466>'),
            new ButtonBuilder()
                .setCustomId('cf_an_danh')
                .setLabel('Ẩn Danh')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('<:Robosad:1480564110948175953>')
        );

    return { embeds: [embed], components: [row] };
}

// 1. TẠO BẢNG LẦN ĐẦU KHI GÕ LỆNH PREFIX
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    
    if (message.content === config.prefix) {
        // Xóa tin nhắn lệnh !setup_cf của người dùng cho sạch kênh
        await message.delete().catch(() => {});
        
        const bangGiaoDien = taoBangGuiConfession();
        await message.channel.send(bangGiaoDien);
    }
});

// 2. XỬ LÝ KHI TƯƠNG TÁC (BẤM NÚT GỬI HOẶC BẤM NÚT TRẢ LỜI)
client.on('interactionCreate', async (interaction) => {
    
    // TRƯỜNG HỢP A: KHI BẤM CÁC NÚT ĐỂ MỞ FORM ĐIỀN CHỮ
    if (interaction.isButton()) {
        
        // Nếu bấm nút "Trả lời ẩn danh" ở dưới một bài confession nào đó
        if (interaction.customId.startsWith('tl_an_danh_')) {
            const idBaiText = interaction.customId.replace('tl_an_danh_', '');
            
            const modalTL = new ModalBuilder()
                .setCustomId(`form_tl_${interaction.customId}`)
                .setTitle(`Trả Lời Confession #${idBaiText}`);

            const noiDungTLInput = new TextInputBuilder()
                .setCustomId('id_noi_dung_tl')
                .setLabel('NỘI DUNG PHẢN HỒI (ẨN DANH)')
                .setStyle(TextInputStyle.Paragraph)
                .setPlaceholder('Nhập ý kiến, câu trả lời của bạn về bài viết này...')
                .setMaxLength(2000)
                .setRequired(true);

            const rowTL = new ActionRowBuilder().addComponents(noiDungTLInput);
            modalTL.addComponents(rowTL);
            
            await interaction.showModal(modalTL);
            return;
        }

        // Nếu bấm nút tạo Confession mới (Công khai / Ẩn danh)
        const loaiForm = interaction.customId === 'cf_an_danh' ? 'Ẩn Danh' : 'Công Khai';
        
        const modal = new ModalBuilder()
            .setCustomId(`form_${interaction.customId}`)
            .setTitle(`Gửi Confession ${loaiForm}`);

        const noiDungInput = new TextInputBuilder()
            .setCustomId('id_noi_dung')
            .setLabel('NỘI DUNG CONFESSION')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Chia sẻ câu chuyện của bạn...')
            .setMaxLength(2000)
            .setRequired(true);

        const linkAnhInput = new TextInputBuilder()
            .setCustomId('id_link_anh')
            .setLabel('LINK ẢNH (KHÔNG BẮT BUỘC)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('https://...')
            .setMaxLength(4000)
            .setRequired(false);

        const row1 = new ActionRowBuilder().addComponents(noiDungInput);
        const row2 = new ActionRowBuilder().addComponents(linkAnhInput);

        modal.addComponents(row1, row2);
        await interaction.showModal(modal);
    }

    // TRƯỜNG HỢP B: KHI NGƯỜI DÙNG NHẤN "GỬI" TRÊN CÁC FORM (MODAL)
    if (interaction.isModalSubmit()) {
        
        // 1. Xử lý nếu đó là Form "Trả lời ẩn danh"
        if (interaction.customId.startsWith('form_tl_tl_an_danh_')) {
            const noiDungTraLoi = interaction.fields.getTextInputValue('id_noi_dung_tl');

            await interaction.reply({ content: '✅ Phản hồi ẩn danh của bạn đã được gửi vào Thread thảo luận!', ephemeral: true });

            const tinNhanGoc = interaction.message;
            if (tinNhanGoc && tinNhanGoc.thread) {
                await tinNhanGoc.thread.send({
                    content: `💬 **Một thành viên ẩn danh trả lời:**\n> ${noiDungTraLoi}`
                });
            }
            return;
        }

        // 2. Xử lý nếu đó là Form đăng bài Confession mới
        const noiDung = interaction.fields.getTextInputValue('id_noi_dung');
        const linkAnh = interaction.fields.getTextInputValue('id_link_anh');
        const laAnDanh = interaction.customId.includes('an_danh');

        await interaction.reply({ content: '✅ Đã gửi confession của bạn thành công!', ephemeral: true });

        const kenhDang = interaction.channel;

        // Lấy tin nhắn chứa bảng nút bấm hiện tại (nơi người dùng vừa bấm vào để mở modal)
        const bangNutBamCu = interaction.message;

        let emojiTieuDe = laAnDanh ? '<:HinataHII:1480564157068607569>' : '<:KanataPPKabayaChibi:1480564136768438274>';
        let nguoiGuiText = laAnDanh ? 'Được gửi ẩn danh' : `Được gửi bởi: ${interaction.user.username}`;
        let mauKhung = laAnDanh ? '#2f3136' : '#7289da';

        // Tạo khung Embed Confession mới
        const embedConfessionMoi = new EmbedBuilder()
            .setColor(mauKhung)
            .setTitle(`${emojiTieuDe} Confession #${countConfession}`)
            .setDescription(noiDung)
            .setFooter({ text: `${nguoiGuiText} | Hôm nay` });

        if (linkAnh && (linkAnh.startsWith('http://') || linkAnh.startsWith('https://'))) {
            embedConfessionMoi.setImage(linkAnh);
        }

        const rowNutTraLoi = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`tl_an_danh_${countConfession}`)
                    .setLabel('Trả lời ẩn danh')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('<:RushiaCry:1480564155000946712>')
            );

        // GỬI BÀI CONFESSION LÊN KÊNH CHÁT
        const messageGoc = await kenhDang.send({ 
            embeds: [embedConfessionMoi], 
            components: [rowNutTraLoi] 
        });

        // TỰ ĐỘNG MỞ THREAD THẢO LUẬN DƯỚI BÀI CONFESSION ĐÓ
        await messageGoc.startThread({
            name: `Trả lời Confession #${countConfession}`,
            autoArchiveDuration: 60,
            reason: 'Kênh bàn tán Confession',
        });

        // 🔥 BƯỚC ĐƯA BẢNG XUỐNG DƯỚI CÙNG:
        // Đầu tiên: Xóa cái bảng nút bấm cũ ở phía trên đi để tránh mem bấm nhầm bài cũ
        if (bangNutBamCu) {
            await bangNutBamCu.delete().catch(() => {});
        }

        // Tiếp theo: Gửi một bảng nút bấm mới tinh xuống ngay dưới bài Confession vừa tạo
        const bangGiaoDienMoi = taoBangGuiConfession();
        await kenhDang.send(bangGiaoDienMoi);

        countConfession++;
    }
});

client.login(config.token);