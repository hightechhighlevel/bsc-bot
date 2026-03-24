const { ethers } = require("ethers");

function calculateRiskScore(metrics) {
    let score = 100;
    
    if (metrics.holderCount < 50) score -= 20;
    if (metrics.holderCount < 10) score -= 20;
    if (metrics.liquidityAmount < ethers.utils.parseEther("10")) score -= 20;
    if (metrics.liquidityAmount < ethers.utils.parseEther("1")) score -= 20;
    if (metrics.ownershipRenounced) score += 10;
    
    return Math.max(0, Math.min(100, score));
}

function getRiskLevel(score) {
    if (score >= 80) return "LOW";
    if (score >= 50) return "MEDIUM";
    return "HIGH";
}

function generateRecommendations(riskScore) {
    if (riskScore >= 80) {
        return [
            "✅ Token appears safe for trading",
            "👉 Consider starting with a small position",
            "🔍 Monitor trading volume and price action"
        ];
    } else if (riskScore >= 50) {
        return [
            "⚠️ Exercise caution when trading",
            "💡 Use strict stop losses",
            "❗ Only trade with funds you can afford to lose"
        ];
    } else {
        return [
            "🚫 High-risk token - Trading not recommended",
            "⚠️ Multiple red flags detected",
            "❌ Consider avoiding this token"
        ];
    }
}

module.exports = {
    calculateRiskScore,
    getRiskLevel,
    generateRecommendations
};