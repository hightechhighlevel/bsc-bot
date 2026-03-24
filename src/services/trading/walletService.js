const { ethers } = require('ethers');
const logger = require('../../utils/logger');

class WalletService {
    constructor(provider, privateKey) {
        this.provider = provider;
        this.wallet = new ethers.Wallet(privateKey, provider);
    }

    async getBalance() {
        try {
            const balance = await this.wallet.getBalance();
            return {
                wei: balance,
                ether: ethers.utils.formatEther(balance)
            };
        } catch (error) {
            logger.error('Error getting wallet balance:', error);
            throw new Error('Failed to get wallet balance');
        }
    }

    async checkSufficientBalance(requiredAmount) {
        try {
            const balance = await this.getBalance();
            const requiredWei = ethers.utils.parseEther(requiredAmount.toString());
            const requiredWithGas = requiredWei.mul(110).div(100);
            
            return {
                sufficient: balance.wei.gte(requiredWithGas),
                balance: balance.ether,
                required: requiredAmount,
                requiredWithGas: ethers.utils.formatEther(requiredWithGas)
            };
        } catch (error) {
            logger.error('Error checking balance:', error);
            throw new Error('Failed to check wallet balance');
        }
    }

    getAddress() {
        return this.wallet.address;
    }
}

module.exports = { WalletService };