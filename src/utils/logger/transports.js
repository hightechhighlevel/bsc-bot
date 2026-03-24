const winston = require('winston');
const { logPaths, logFormats } = require('./config');

const fileTransports = [
    new winston.transports.File({
        filename: logPaths.error,
        level: 'error',
        format: logFormats.file
    }),
    new winston.transports.File({
        filename: logPaths.combined,
        format: logFormats.file
    }),
    new winston.transports.File({
        filename: logPaths.pairs,
        format: logFormats.file
    }),
    new winston.transports.File({
        filename: logPaths.trades,
        format: logFormats.file
    })
];

const consoleTransport = new winston.transports.Console({
    format: logFormats.console
});

module.exports = {
    fileTransports,
    consoleTransport
};