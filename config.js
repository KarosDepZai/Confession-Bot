require('dotenv').config();

module.exports = {
    token: process.env.DISCORD_TOKEN,
    channelId: process.env.CONFESSION_CHANNEL_ID,
    prefix: '!setup_cf'
};