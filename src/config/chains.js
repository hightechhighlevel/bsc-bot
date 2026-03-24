module.exports = {
    base: {
        name: 'Base',
        rpcUrl: process.env.BASE_RPC_URL,
        factoryAddress: '0x8909Dc15e40173Ff4699343b6eB8132c65e18eC6',
        routerAddress: '0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24'
    },
    bnb: {
        name: 'BNB Chain',
        rpcUrl: process.env.BSC_RPC_URL,
        factoryAddress: '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73',
        routerAddress: '0x10ED43C718714eb63d5aA57B78B54704E256024E'
    }
};