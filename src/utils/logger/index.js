const winston = require('winston');
const { logLevels } = require('./config');
const { fileTransports, consoleTransport } = require('./transports');

const logger = winston.createLogger({
    levels: logLevels,
    transports: fileTransports
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
    logger.add(consoleTransport);
}

// Add specialized logging methods
logger.logPair = (chain, pairData) => {
    logger.info('New pair detected', {
        chain,
        ...pairData,
        type: 'PAIR_CREATED'
    });
};

logger.logTrade = (chain, tradeData) => {
    logger.info('Trade executed', {
        chain,
        ...tradeData,
        type: 'TRADE_EXECUTED'
    });
};

module.exports = logger;