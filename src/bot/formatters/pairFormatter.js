const chains = require('../../config/chains');

function formatPairCreationMessage(chain, data) {
    const { token0, token1, pairAddress } = data;
    
    return `
🔥 New pair detected on ${chains[chain].name}!

<b>Token 0:</b>
Name: ${token0.analysis.basicInfo.name}
Symbol: ${token0.analysis.basicInfo.symbol}
Risk Score: ${token0.analysis.analysis.riskScore}/100
Risk Level: ${token0.analysis.analysis.riskLevel}
Holders: ${token0.analysis.analysis.holderCount}
Liquidity: ${ethers.utils.formatEther(token0.analysis.analysis.liquidityInfo.liquidityAmount)} ETH

<b>Token 1:</b>
Name: ${token1.analysis.basicInfo.name}
Symbol: ${token1.analysis.basicInfo.symbol}
Risk Score: ${token1.analysis.analysis.riskScore}/100
Risk Level: ${token1.analysis.analysis.riskLevel}
Holders: ${token1.analysis.analysis.holderCount}
Liquidity: ${ethers.utils.formatEther(token1.analysis.analysis.liquidityInfo.liquidityAmount)} ETH

<b>Pair Address:</b> ${pairAddress}

<b>Recent Transactions:</b>
${formatRecentTransactions(token0.recentTransactions, token1.recentTransactions)}
`;
}

function formatRecentTransactions(token0Txs, token1Txs) {
    const transactions = [...token0Txs, ...token1Txs]
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 5);

    if (transactions.length === 0) {
        return 'No recent transactions';
    }

    return transactions
        .map(tx => `${tx.type}: ${tx.amount} @ ${tx.price} ETH`)
        .join('\n');
}

module.exports = {
    formatPairCreationMessage,
    formatRecentTransactions
};