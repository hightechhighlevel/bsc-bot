const { ethers } = require("ethers");
const logger = require("../../utils/logger");
const ERC20_ABI = require("../abi/erc20.json");
// const { getHolderCount } = require("./holderAnalysis");
// const { checkLiquidity } = require("./liquidityAnalysis");
// const {
//   calculateRiskScore,
//   getRiskLevel,
//   generateRecommendations,
// } = require("./riskAnalysis");
const axios = require("axios");
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
async function analyzeToken(tokenAddress, chain, provider) {
  try {
    const token = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    console.log("Analyzing token:", tokenAddress);
    const [name, symbol, totalSupply, decimals] = await Promise.all([
      token.name(),
      token.symbol(),
      token.totalSupply(),
      token.decimals(),
      token.ids()
    ]);

    //fetch Market Data
    // Fetching additional data from CoinMarketCap
    const [marketData, tokenAnalysis] = await fetchMarketData(name);

    // const recentTransactions = formatRecentTransactions(tokenAddress.recentTransactions);
    // const holderCount = await getHolderCount(tokenAddress, chain, provider);
    // const liquidityInfo = await checkLiquidity(tokenAddress, chain, provider);
    // console.log("Liquidity info:", liquidityInfo);
    // console.log("Holder count:", holderCount);
    // const riskScore = calculateRiskScore({
    //   holderCount,
    //   liquidityAmount: liquidityInfo.liquidityAmount,
    //   tokenAge: liquidityInfo.tokenAge,
    //   ownershipRenounced: liquidityInfo.ownershipRenounced,
    //   logoUrl: marketData.logoUrl,
    //   currentPrice: marketData.currentPrice,
    //   marketCap: marketData.marketCap,
    // });
    // console.log("Risk score:", riskScore);
    return {
      basicInfo: {
        name,
        symbol,
        tokenAddress,
        totalSupply: totalSupply.toString(),
        decimals: decimals.toString(),
        // logoUrl: marketData.logoUrl,
        currentPrice: marketData.current_price,
        marketCap: marketData.market_cap,
        marketCapRank: marketData.market_cap_rank,
        fullyDliutedValuation: marketData.fully_diluted_valuation,
        totalVolume: marketData.total_volume,
      },
      analysis: {
        high24h: marketData.high_24h,
        low24h: marketData.low_24h,
        priceChange24h: marketData.price_change_24h,
        priceChangePercentage24h: marketData.price_change_percentage_24h,
        marketCapChange24h: marketData.market_cap_change_24h,
        marketCapChangePercentage24h: marketData.market_cap_change_percentage_24h,
        circulatingSupply: marketData.circulating_supply,
        totalSupply: marketData.total_supply,
        maxSupply: marketData.max_supply,
        athChangePercentage: marketData.ath_change_percentage,
        athDate:marketData.ath_date,
        contractAnalysis: [],
      },
      tokenAnalysis
    };
  } catch (error) {
    logger.error("Token analysis failed:", error);
    throw new Error(`Analysis failed: ${error.message}`);
  }
}

async function fetchMarketData(name) {
    const apiKey = 'CG-CSRZ3nthY59esvdk586rRvng'; // Replace with your CoinGecko API Key
    try {
        const response = await axios.get(`https://api.coingecko.com/api/v3/coins/markets`, {
            headers: {
                'X-CMC_PRO_API_KEY': apiKey,
            },
            params: {
                ids: name.toLowerCase(),
                vs_currency: 'usd'
            }
        });

        const data = response.data;
        console.log('data=======>', data);
        const tokenAnalysis = ""
        // const tokenAnalysis= await getStructuredOutput(data);
        // console.log('tokenAnalysis==============>', tokenAnalysis);
      return [data, tokenAnalysis];
          
      }
    catch (error) {
        logger.error('Failed to fetch market data:', error);
        return {};
    }
}
// async function fetchPriceGraph(symbol) {
//     const apiKey = 'a049ac7e-7409-4815-8f29-f7fa3f8fd559'; // Replace with your CoinMarketCap API Key
//     try {
//         const response = await axios.get(`https://pro-api.coinmarketcap.com/v1/cryptocurrency/ohlcv/historical`, {
//             headers: {
//                 'X-CMC_PRO_API_KEY': apiKey,
//             },
//             params: {
//                 symbol: symbol.toUpperCase(),
//                 time_start: '2024-12-01', // Adjust as needed
//                 time_end: new Date().toISOString().split('T')[0], // Today's date
//                 interval: 'daily'
//             }
//         });

//         return response.data.data; // Return historical price data
//     } catch (error) {
//         logger.error('Failed to fetch price graph:', error);
//         return [];
//     }
// }
async function getStructuredOutput(inputData) {
  const apiKey = OPENAI_API_KEY; // Replace with your OpenAI API key

  const responseSchema = {
      type: 'object',
      properties: {
          token: { type: 'string' },
          'Token Analysis': { type: 'string' },
          Risks: {
              type: 'array',
              items: {
                  type: 'object',
                  properties: {
                      Risk1: { type: 'string' },
                      Risk2: { type: 'string' }
                  }
              }
          },
          Opportunities: {
              type: 'array',
              items: {
                  type: 'object',
                  properties: {
                      Oppor1: { type: 'string' }
                  }
              }
          },
          'Scam/Fraud Info': { type: 'string' },
          RiskScore: {
              type: 'object',
              properties: {
                  'low liquidity': { type: 'integer' },
                  'Scam Availability': { type: 'integer' },
                  'market volatility': { type: 'integer' },
                  'growth potential': { type: 'integer' },
                  'Community Engagement': { type: 'integer' },
                  OverallSentiment: { type: 'integer' },
                  Total: { type: 'string', pattern: '^\\d+/100$' }
              }
          },
          Advice: { type: 'string' },
          Action: { type: 'string' }
      }
  };
  try {
    const response = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-4o-2024-08-06',
        messages: [{ role: 'user', content: JSON.stringify(inputData) }],
        response_format: responseSchema,
        strict: true // Ensures adherence to the schema
    }, {
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    return response.data.choices[0].message.content;
} catch (error) {
    console.error('Error calling OpenAI API:', error);
}
}

function formatRecentTransactions(transactions) {
  transactions.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);

  if (transactions.length === 0) {
    return "No recent transactions";
  }

  return transactions
    .map((tx) => `${tx.type}: ${tx.amount} @ ${tx.price} ETH`)
    .join("\n");
}
module.exports = { analyzeToken };
