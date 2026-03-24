require('dotenv').config();
const bot = require('./src/bot');

process.on('unhandledRejection', (error) => {
    console.error('Unhandled promise rejection:', error);
});

bot.launch()
    .then(() => console.log('Bot started successfully'))
    .catch(error => console.error('Error starting bot:', error));

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));