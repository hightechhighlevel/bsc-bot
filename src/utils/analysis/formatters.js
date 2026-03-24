const { ethers } = require("ethers");
const { format } = require("path");
function formatError(error) {
    return `❌ Error: ${error.message}`;
}
function formatAnalysis(analysis) {
  const formatNumber = (num) => {
    return num ? Number(num).toLocaleString() : "N/A";
  };
  return `
<b>Token Analysis:</b>


Name: ${analysis.basicInfo.name}
Symbol: ${analysis.basicInfo.symbol}
Address: ${analysis.basicInfo.tokenAddress}
Current Price: $${analysis.basicInfo.currentPrice}
Market Cap: $${formatNumber(analysis.basicInfo.marketCap)}
Circulating Supply: ${formatNumber(analysis.basicInfo.circulatingSupply)}
Max Supply: ${formatNumber(analysis.basicInfo.maxSupply)}
CMC Rank: ${analysis.basicInfo.cmcRank || "N/A"}
Tags: ${analysis.basicInfo.tags ? analysis.basicInfo.tags.join(", ") : "N/A"}


<b>Key Metrics:</b>
Total Supply: ${formatNumber(ethers.utils.formatEther(analysis.basicInfo.totalSupply))} ${
    analysis.basicInfo.symbol
  }
24h Volume: $${formatNumber(analysis.analysis.volume24h)}
24h Volume Change: ${analysis.analysis.volumeChange24h}%
Fully Diluted Market Cap: $${formatNumber(
    analysis.analysis.fullyDilutedMarketCap
  )}
Number of Market Pairs: ${analysis.analysis.numMarketPairs}

<b>Contract Analysis:</b>
${
  analysis.analysis.contractAnalysis.length > 0
    ? analysis.analysis.contractAnalysis.join("\n")
    : "No contract analysis available."
}
    `;
}
module.exports = {
  formatAnalysis,formatError
};
