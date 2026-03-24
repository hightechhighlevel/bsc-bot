const { analyzeToken } = require('../token/tokenAnalyzer');
const { fetchTokenPriceHistory, fetchRecentTransactions } = require('../market/marketData');

async function analyzePair(chain, provider, token0Address, token1Address, pairAddress) {
    const [token0Analysis, token1Analysis] = await Promise.all([
        analyzeToken(token0Address, chain, provider),
        analyzeToken(token1Address, chain, provider)
    ]);

    const [token0PriceHistory, token1PriceHistory] = await Promise.all([
        fetchTokenPriceHistory(token0Address, chain),
        fetchTokenPriceHistory(token1Address, chain)
    ]);

    const [token0Transactions, token1Transactions] = await Promise.all([
        fetchRecentTransactions(token0Address, chain),
        fetchRecentTransactions(token1Address, chain)
    ]);

    return {
        token0: {
            address: token0Address,
            analysis: token0Analysis,
            priceHistory: token0PriceHistory,
            recentTransactions: token0Transactions
        },
        token1: {
            address: token1Address,
            analysis: token1Analysis,
            priceHistory: token1PriceHistory,
            recentTransactions: token1Transactions
        },
        pairAddress
    };
}

module.exports = { analyzePair };