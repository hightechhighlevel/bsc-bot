const { ethers } = require('ethers');
const logger = require('../../utils/logger');
const FACTORY_ABI = require('../../abi/factory');
const { analyzePair } = require('./pairAnalyzer');

class PairMonitor {
    constructor() {
        this.activeMonitors = new Map();
    }

    async startMonitoring(chain, provider, factoryAddress, callback) {
        if (this.activeMonitors.has(chain)) {
            throw new Error(`Already monitoring ${chain}`);
        }

        const factory = new ethers.Contract(factoryAddress, FACTORY_ABI, provider);
        
        const monitor = factory.on('PairCreated', async (token0, token1, pairAddress, event) => {
            logger.info(`New pair detected on ${chain}:`, {
                token0,
                token1,
                pairAddress,
                blockNumber: event.blockNumber
            });
            
            try {
                const pairAnalysis = await analyzePair(chain, provider, token0, token1, pairAddress);
                if (callback) {
                    await callback(chain, pairAnalysis);
                }
            } catch (error) {
                logger.error('Error analyzing new pair:', error);
            }
        });

        this.activeMonitors.set(chain, monitor);
        logger.info(`Started monitoring ${chain} for new pairs`);
    }

    stopMonitoring(chain) {
        const monitor = this.activeMonitors.get(chain);
        if (monitor) {
            monitor.removeAllListeners();
            this.activeMonitors.delete(chain);
            logger.info(`Stopped monitoring ${chain}`);
        }
    }

    stopAll() {
        for (const chain of this.activeMonitors.keys()) {
            this.stopMonitoring(chain);
        }
        logger.info('Stopped all chain monitoring');
    }
}

module.exports = new PairMonitor();