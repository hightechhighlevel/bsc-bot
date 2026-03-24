const { ethers } = require("ethers");
const logger = require("../../utils/logger");
const RouterABI = require("../abi/router");
const { WalletService } = require("./walletService");
// const { estimateGas } = require('./gasEstimator');
// const { executeSwap } = require('');
const MAX_FEE_PER_GAS_THRESHOLD = ethers.utils.parseUnits("0.01", "gwei"); // 100 gwei
const MAX_PRIORITY_FEE_PER_GAS_THRESHOLD = ethers.utils.parseUnits("0.01", "gwei"); // 3 gwei
async function getDecimals(tokenContract) {
  try {
    return await tokenContract.decimals();
  } catch (error) {
    console.warn("Decimals function not found, using default of 18.");
    return 18; // Default fallback
  }
}
class TradingService {
  constructor(chain, provider, privateKey) {
    this.chain = chain;
    this.provider = provider;
    this.walletService = new WalletService(provider, privateKey);
    this.router = new ethers.Contract(
      chain === "base"
        ? "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24"
        : "0x10ED43C718714eb63d5aA57B78B54704E256024E",
      RouterABI,
      this.walletService.wallet
    );
  }
  async estimateGas(tokenAddress, amountETH) {
    try {
      const wethAddress = await this.router.WETH();
      const path = [wethAddress, tokenAddress];

      const value = ethers.utils.parseEther(amountETH.toString());
      const gasEstimate = await this.router.estimateGas.swapExactETHForTokens(
        0, // Accept any amount of tokens
        path,
        this.walletService.getAddress(),
        Math.floor(Date.now() / 1000) + 300,
        { value }
      );

      // Add 2% buffer to gas estimate
      return gasEstimate.mul(102).div(100);
    } catch (error) {
      logger.error("Gas estimation failed:", error);
      throw new Error("Failed to estimate gas");
    }
  }
  async buy(tokenAddress, amountETH, slippage = 0.05) {
    try {
      // Check wallet balance first
      const balanceCheck = await this.walletService.checkSufficientBalance(
        amountETH
      );
      if (!balanceCheck.sufficient) {
        return {
          success: false,
          error: `Insufficient balance. Required with gas: ${balanceCheck.requiredWithGas} ETH, Available: ${balanceCheck.balance} ETH`,
        };
      }

      const wethAddress = await this.router.WETH();
      const path = [wethAddress, tokenAddress];

      // Get expected output amount
      const amounts = await this.router.getAmountsOut(
        ethers.utils.parseEther(amountETH.toString()),
        path
      );

      const minOutput = amounts[1]
        .mul(ethers.BigNumber.from(100 - slippage * 100))
        .div(ethers.BigNumber.from(100));

      // Estimate gas and get current gas prices
      const gasEstimate = await this.estimateGas(tokenAddress, amountETH);
      const feeData = await this.provider.getFeeData();
      const maxFeePerGas = feeData.maxFeePerGas.gt(MAX_FEE_PER_GAS_THRESHOLD)
        ? MAX_FEE_PER_GAS_THRESHOLD
        : feeData.maxFeePerGas;

      const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas.gt(
        MAX_PRIORITY_FEE_PER_GAS_THRESHOLD
      )
        ? MAX_PRIORITY_FEE_PER_GAS_THRESHOLD
        : feeData.maxPriorityFeePerGas;
      const tx = await this.router.swapExactETHForTokens(
        minOutput,
        path,
        this.walletService.getAddress(),
        Math.floor(Date.now() / 1000) + 300,
        {
          value: ethers.utils.parseEther(amountETH.toString()),
          maxFeePerGas: maxFeePerGas,
          maxPriorityFeePerGas: maxPriorityFeePerGas,
          gasLimit: gasEstimate,
        }
      );

      logger.info(`Buy order executed on ${this.chain}`, {
        tokenAddress,
        amount: amountETH,
        txHash: tx.hash,
      });

      const receipt = await tx.wait();

      return {
        success: true,
        transaction: tx.hash,
        expectedOutput: ethers.utils.formatEther(amounts[1]),
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: ethers.utils.formatUnits(
          receipt.effectiveGasPrice,
          "gwei"
        ),
      };
    } catch (error) {
      logger.error(`Buy order failed on ${this.chain}:`, error);

      // Format user-friendly error message
      let errorMessage = "Transaction failed";
      if (error.code === "INSUFFICIENT_FUNDS") {
        errorMessage = "Insufficient funds for transaction";
      } else if (error.reason) {
        errorMessage = error.reason;
      }

      return {
        success: false,
        error: errorMessage,
        details: error.message,
      };
    }
  }

  async sell(tokenAddress, percentage, slippage = 0.05) {
    try {
      const wethAddress = await this.router.WETH();
      const path = [tokenAddress, wethAddress];

      const tokenContract = new ethers.Contract(
        tokenAddress,
        [
          "function balanceOf(address) view returns (uint256)",
          "function approve(address spender, uint256 amount) external returns (bool)",
          "function allowance(address owner, address spender) external view returns (uint256)",
          "function decimals() view returns (uint8)",
        ],
        this.walletService.wallet
      );

      // Get user token balance
      const tokenBalance = await tokenContract.balanceOf(
        this.walletService.getAddress()
      );
      const tokenDecimals = await tokenContract.decimals();
      console.log("Token decimals:", tokenDecimals);
      console.log(
        "User token balance:",
        ethers.utils.formatUnits(tokenBalance, tokenDecimals)
      );

      // Calculate the amount to sell based on percentage
      const amountToSell = tokenBalance
        .mul(ethers.BigNumber.from(Math.round(percentage * 1000)))
        .div(10000);
      if (amountToSell.isZero()) {
        throw new Error("Calculated sell amount is zero.");
      }
      console.log(
        "Amount to sell:",
        ethers.utils.formatUnits(amountToSell, tokenDecimals)
      );

      // Check current allowance
      const currentAllowance = await tokenContract.allowance(
        this.walletService.getAddress(),
        this.router.address
      );
      console.log(
        "Current allowance:",
        ethers.utils.formatUnits(currentAllowance, tokenDecimals)
      );

      if (currentAllowance.lt(amountToSell)) {
        // Approve tokens for transfer if allowance is insufficient
        const approveTx = await tokenContract.approve(
          this.router.address,
          amountToSell
        );
        await approveTx.wait();
        console.log("Approval successful");
      } else {
        logger.info("Sufficient allowance already set, skipping approval.");
      }

      // Get expected output amount
      const amounts = await this.router.getAmountsOut(amountToSell, path);
      console.log(
        "Expected output amounts:",
        amounts.map((a) => ethers.utils.formatUnits(a, tokenDecimals))
      );

      const minOutput = amounts[1]
        .mul(ethers.BigNumber.from(100 - Math.floor(slippage * 100)))
        .div(ethers.BigNumber.from(100));
      console.log(
        "Min output:",
        ethers.utils.formatUnits(minOutput, tokenDecimals)
      );

      // Get current gas prices
      const feeData = await this.provider.getFeeData();
      if (!feeData || !feeData.maxFeePerGas || !feeData.maxPriorityFeePerGas) {
        throw new Error("Failed to retrieve fee data.");
      }
      console.log("maxFeePerGas", feeData.maxFeePerGas);
      console.log("maxPriorityFeePerGas", feeData.maxPriorityFeePerGas);
      console.log("Gas prices in gwei:", {
        maxFeePerGas: ethers.utils.formatUnits(feeData.maxFeePerGas, "gwei"),
        maxPriorityFeePerGas: ethers.utils.formatUnits(
          feeData.maxPriorityFeePerGas,
          "gwei"
        ),
      });
      
      const maxFeePerGas = feeData.maxFeePerGas.gt(MAX_FEE_PER_GAS_THRESHOLD)
        ? MAX_FEE_PER_GAS_THRESHOLD
        : feeData.maxFeePerGas;

      const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas.gt(
        MAX_PRIORITY_FEE_PER_GAS_THRESHOLD
      )
        ? MAX_PRIORITY_FEE_PER_GAS_THRESHOLD
        : feeData.maxPriorityFeePerGas;
      // Estimate gas for the transaction
      const gasEstimate = await this.router.estimateGas.swapExactTokensForETH(
        amountToSell,
        minOutput,
        path,
        this.walletService.getAddress(),
        Math.floor(Date.now() / 1000) + 300
      );

      // Execute swap
      const tx = await this.router.swapExactTokensForETH(
        amountToSell,
        minOutput,
        path,
        this.walletService.getAddress(),
        Math.floor(Date.now() / 1000) + 300,
        {
          maxFeePerGas: BigInt(maxFeePerGas) ,
          maxPriorityFeePerGas:
            BigInt(maxPriorityFeePerGas) ,
          gasLimit: gasEstimate.mul(102).div(100), // Adding a 2% buffer
        }
      );

      logger.info(`Sell order executed on ${this.chain}`, {
        tokenAddress,
        amount: ethers.utils.formatUnits(amountToSell, tokenDecimals),
        txHash: tx.hash,
      });

      const receipt = await tx.wait();

      return {
        success: true,
        transaction: tx.hash,
        expectedOutput: ethers.utils.formatEther(amounts[1]),
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: ethers.utils.formatUnits(
          receipt.effectiveGasPrice,
          "gwei"
        ),
      };
    } catch (error) {
      logger.error(`Sell order failed on ${this.chain}:`, error);

      // Format user-friendly error message
      let errorMessage = "Transaction failed";
      if (error.code === "INSUFFICIENT_FUNDS") {
        errorMessage = "Insufficient funds for transaction";
      } else if (error.reason) {
        errorMessage = error.reason;
      }

      return {
        success: false,
        error: errorMessage,
        details: error.message,
      };
    }
  }
}

module.exports = { TradingService };
