const axios = require("axios");

const { Telegraf, Markup } = require("telegraf");
const { ethers } = require("ethers");
const { analyzeToken } = require("./services/token/tokenAnalyzer");
const { TradingService } = require("./services/trading/tradingService");
const { formatAnalysis, formatError } = require("./utils/analysis/formatters");
const logger = require("./utils/logger");
const chains = require("./config/chains");
const monitorService = require("./services/monitorService");
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
const PRIVATE_KEY = process.env.PRIVATE_KEY;

const providers = {
  bnb: new ethers.providers.JsonRpcProvider(chains.bnb.rpcUrl),
  base: new ethers.providers.JsonRpcProvider(chains.base.rpcUrl),
};


const tradingServices = {
  bnb: new TradingService("bnb", providers.bnb, PRIVATE_KEY),
  base: new TradingService("base", providers.base, PRIVATE_KEY),
};

const userSettings = new Map();

console.log("Initializing bot service...");

bot.command("start", (ctx) => {
  const welcomeMessage = `
<b>🚀 Welcome to <i>Base & BSC Trading Bot Pro</i></b> - Your ultimate automated trading assistant!

<code>✨ This powerful bot helps you dominate the fast-paced world of token trading with:</code>
• <b>Real-time</b> token monitoring ⚡
• <b>Smart</b> analysis tools 🔍
• <b>Instant</b> trade execution 💰

<b>📋 Available Commands:</b>
  
🔹 <b>/monitor</b> <i>&lt;chain&gt;</i> - Track new token launches with alerts 🔔
🔹 <b>/analyzeToken</b> <i>&lt;chain&gt; &lt;tokenAddress&gt;</i> - Full token analysis 📊
🔹 <b>/settings</b> - Configure trading preferences ⚙️
🔹 <b>/help</b> - Command reference & guides ❓
🔹 <b>/stop</b> - Pause bot operations ⏸️

<code>💎 Ready to snipe your next 100x opportunity?</code> <b>Let's begin!</b>
  `.trim();

  ctx.replyWithHTML(welcomeMessage);
});

bot.command("settings", (ctx) => {
  const userId = ctx.from.id;
  const currentSettings = userSettings.get(userId) || {
    autoTrade: false,
    maxInvestment: 0.1,
    stopLoss: 20,
    takeProfit: 50,
  };

  ctx.reply(
    "Current Settings:\n" +
      `Auto-trade: ${currentSettings.autoTrade}\n` +
      `Max Investment: ${currentSettings.maxInvestment} ETH\n` +
      `Stop Loss: ${currentSettings.stopLoss}%\n` +
      `Take Profit: ${currentSettings.takeProfit}%\n\n` +
      "Use these commands to update:\n" +
      "/autotrade <on/off>\n" +
      "/setmax <amount>\n" +
      "/setstop <percentage>\n" +
      "/setprofit <percentage>"
  );
});

bot.command("stop", (ctx) => {
  monitorService.stopAll();
  ctx.reply("Stopped all chain monitoring 🛑");
});
bot.command("monitor", async (ctx) => {
  const chain = ctx.message.text.split(" ")[1]?.toLowerCase();
  if (!chains[chain]) {
    return ctx.reply("Invalid chain. Supported chains: bnb, base");
  }
  try {
    await monitorService.startMonitoring(
      chain,
      providers[chain],
      chains[chain].factoryAddress,
      async (chain, data) => {
        const { message, keyboard } = formatPairCreationMessage(chain, data);
        await ctx.reply(message, {
          parse_mode: "HTML",
          ...keyboard,
        });
        if (data.token0.priceHistory?.prices?.length > 0) {
        }
      }
    );
    ctx.reply(`Started monitoring ${chains[chain].name} 🚀`);
  } catch (error) {
    ctx.reply(`Error starting monitoring: ${error.message}`);
  }
});

function formatPairCreationMessage(chain, data) {
  const { token0, token1, pairAddress } = data;
  let tokenAddress = token0.address;
  let token=token0
  if (token0.address == "0x4200000000000000000000000000000000000006") {
    tokenAddress = token1.address;
    token=token1;
    console.log("token0.address", token0.address);
  }
  const message = `
🔥 New pair detected on ${chains[chain].name}!

<b>Token </b>
Name: ${token.analysis.basicInfo.name}
Symbol: ${token.analysis.basicInfo.symbol}
Address: ${tokenAddress}
<b>Pair Address:</b> ${pairAddress}

<b>Recent Transactions:</b>
${formatRecentTransactions(
  token0.recentTransactions,
  token1.recentTransactions
)}
`;

  const keyboard = Markup.inlineKeyboard([
    [
      Markup.button.callback("🟢 Buy Token ", `buy_${chain}_${tokenAddress}`),
      Markup.button.callback("🔴 Sell Token ", `sell_${chain}_${tokenAddress}`),
    ],
  ]);

  return { message, keyboard };
}
bot.command("analyzeToken", async (ctx) => {
  const args = ctx.message.text.split(" ").slice(1);
  if (args.length !== 2) {
    return ctx.reply("Usage: /analyzeToken <chain> <tokenAddress>");
  }

  const [chain, tokenAddress] = args;
  if (!chains[chain]) {
    return ctx.reply("Invalid chain. Supported chains: bnb, base");
  }

  try {
    const analysis = await analyzeToken(tokenAddress, chain, providers[chain]);
    const message = formatAnalysis(analysis);
    console.log("Message:", message);
    await ctx.reply(message, {
      parse_mode: "HTML",
      ...Markup.inlineKeyboard([
        [
          Markup.button.callback("🟢 Buy", `buy_${chain}_${tokenAddress}`),
          Markup.button.callback("🔴 Sell", `sell_${chain}_${tokenAddress}`),
        ],
      ]),
    });
  } catch (error) {
    logger.error("Analysis error:", error);
    ctx.reply(`Error analyzing token: ${error.message}`);
  }
});
function formatTokenMonitoringMessage(chain, data) {
  const { token0, token1 } = data;

  const totalSupply = ethers.utils.formatEther(token0.totalSupply);
  const marketCap = ethers.utils.formatEther(token0.marketCap);
  const recentTransactions = formatRecentTransactions(
    token0.recentTransactions
  );

  const message = `
      🔥 Monitoring Token on ${chains[chain].name}!
      <b>Token Name:</b> ${token0.analysis.basicInfo.name}
      <b>Symbol:</b> ${token0.analysis.basicInfo.symbol}
      <b>Total Supply:</b> ${totalSupply} ${token0.analysis.basicInfo.symbol}
      <b>Market Cap:</b> ${marketCap} ETH
      <b>Recent Transactions:</b>
      ${recentTransactions}
  `;

  const keyboard = Markup.inlineKeyboard([
    [Markup.button.callback("🟢 Buy", `buy_${chain}_${token0.address}`)],
    [Markup.button.callback("🔴 Sell", `sell_${chain}_${token0.address}`)],
  ]);

  return { message, keyboard };
}

function formatRecentTransactions(token0Txs, token1Txs) {
  const transactions = [...token0Txs, ...token1Txs]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  if (transactions.length === 0) {
    return "No recent transactions";
  }

  return transactions
    .map((tx) => `${tx.type}: ${tx.amount} @ ${tx.price} ETH`)
    .join("\n");
}
bot.action(/buy_(.+)_(.+)/, async (ctx) => {
  const [chain, tokenAddress] = ctx.match.slice(1);
  await ctx.reply(
    "Enter amount to buy (in ETH):",
    Markup.inlineKeyboard([
      [
        Markup.button.callback(
          "0.0001 ETH",
          `buyAmount_${chain}_${tokenAddress}_0.0001`
        ),
      ],
      [
        Markup.button.callback(
          "0.5 ETH",
          `buyAmount_${chain}_${tokenAddress}_0.5`
        ),
      ],
      [
        Markup.button.callback(
          "1.0 ETH",
          `buyAmount_${chain}_${tokenAddress}_1.0`
        ),
      ],
    ])
  );
});
bot.action(/sell_(.+)_(.+)/, async (ctx) => {
  const [chain, tokenAddress] = ctx.match.slice(1);
  await ctx.reply(
    "Enter amount to sell (in ETH):",
    Markup.inlineKeyboard([
      [
        Markup.button.callback(
          "10 %",
          `sellAmount_${chain}_${tokenAddress}_10`
        ),
      ],
      [
        Markup.button.callback(
          "25 %",
          `sellAmount_${chain}_${tokenAddress}_25`
        ),
      ],
      [
        Markup.button.callback(
          "50 %",
          `sellAmount_${chain}_${tokenAddress}_50`
        ),
      ],
      [
        Markup.button.callback(
          "100 %",
          `sellAmount_${chain}_${tokenAddress}_100`
        ),
      ],
    ])
  );
});

bot.action(/buyAmount_(.+)_(.+)_(.+)/, async (ctx) => {
  const [chain, tokenAddress, ethAmount] = ctx.match.slice(1);

  try {
    // Execute the buy order
    const result = await tradingServices[chain].buy(
      tokenAddress,
      parseFloat(ethAmount)
    );

    if (result.success) {
      await ctx.reply(
        `Buy order executed!\nTransaction: ${result.transaction}`
      );
    } else {
      await ctx.reply(`❌ Buy order failed: ${result.error}`);
    }
  } catch (error) {
    logger.error("Buy error:", error);
    await ctx.reply(formatError(error));
  }
});

bot.action(/sellAmount_(.+)_(.+)_(.+)/, async (ctx) => {
  const [chain, tokenAddress, amount] = ctx.match.slice(1);
  try {
    const result = await tradingServices[chain].sell(
      tokenAddress,
      parseFloat(amount)
    );
    if (result.success) {
      await ctx.reply(
        `Sell order executed!\nTransaction: ${result.transaction}`
      );
    } else {
      await ctx.reply(`Sell order failed: ${result.error}`);
    }
  } catch (error) {
    logger.error("Sell error:", error);
    await ctx.reply(formatError(error));
  }
});

module.exports = bot;