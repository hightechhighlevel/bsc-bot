const pairMonitor = require('../../services/monitoring/pairMonitor');
const { formatPairCreationMessage } = require('../formatters/pairFormatter');
const chains = require('../../config/chains');

function setupMonitorCommands(bot) {
    bot.command('monitor', async (ctx) => {
        const chain = ctx.message.text.split(' ')[1]?.toLowerCase();
        if (!chains[chain]) {
            return ctx.reply('Invalid chain. Supported chains: bnb, base');
        }

        try {
            await pairMonitor.startMonitoring(
                chain,
                providers[chain],
                chains[chain].factoryAddress,
                async (chain, data) => {
                    const message = formatPairCreationMessage(chain, data);
                    await ctx.reply(message, { parse_mode: 'HTML' });
                }
            );
            ctx.reply(`Started monitoring ${chains[chain].name} 🚀`);
        } catch (error) {
            ctx.reply(`Error starting monitoring: ${error.message}`);
        }
    });

    bot.command('stop', (ctx) => {
        pairMonitor.stopAll();
        ctx.reply('Stopped all chain monitoring 🛑');
    });
}

module.exports = { setupMonitorCommands };