const winston = require('winston');

const logLevels = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3
};

const logFormats = {
    console: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
            return `${timestamp} [${level}]: ${message}`;
        })
    ),
    file: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    )
};

const logPaths = {
    error: 'logs/error.log',
    combined: 'logs/combined.log',
    pairs: 'logs/pairs.log',
    trades: 'logs/trades.log'
};

module.exports = {
    logLevels,
    logFormats,
    logPaths
};