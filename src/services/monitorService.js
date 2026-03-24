const { ethers } = require('ethers');
const logger = require('../utils/logger');
const FACTORY_ABI = require('../services/abi/factory');
const { analyzeToken } = require('../services/token/tokenAnalyzer');
const {
  fetchTokenPriceHistory,
  fetchRecentTransactions,
} = require('./marketData');

class MonitorService {
  constructor() {
    this.activeMonitors = new Map();
  }

  async startMonitoring(chain, provider, factoryAddress, callback) {
    if (this.activeMonitors.has(chain)) {
      throw new Error(`Already monitoring ${chain}`);
    }

    const factory = new ethers.Contract(factoryAddress, FACTORY_ABI, provider);

    const monitor = factory.on(
      'PairCreated',
      async (token0, token1, pairAddress, event) => {
        logger.info(`New pair detected on ${chain}:`, {
          token0,
          token1,
          pairAddress,
          blockNumber: event.blockNumber,
        });

        try {
          const [token0Analysis, token1Analysis] = await Promise.all([
            analyzeToken(token0, chain, provider),
            analyzeToken(token1, chain, provider),
          ]);

          const [token0PriceHistory, token1PriceHistory] = await Promise.all([
            fetchTokenPriceHistory(token0, chain),
            fetchTokenPriceHistory(token1, chain),
          ]);

          const [token0Transactions, token1Transactions] = await Promise.all([
            fetchRecentTransactions(token0, chain),
            fetchRecentTransactions(token1, chain),
          ]);

          if (callback) {
            await callback(chain, {
              token0: {
                address: token0,
                analysis: token0Analysis,
                priceHistory: token0PriceHistory,
                recentTransactions: token0Transactions,
              },
              token1: {
                address: token1,
                analysis: token1Analysis,
                priceHistory: token1PriceHistory,
                recentTransactions: token1Transactions,
              },
              pairAddress,
            });
          }
        } catch (error) {
          logger.error('Error analyzing new pair:', error);
        }
      }
    );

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

module.exports = new MonitorService();
