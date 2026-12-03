type MarketRow = {
  pair: string
  name: string
  price: string
  change: string
  volume: string
  cap: string
  high: string
  low: string
  trend: number[]
  color: 'emerald' | 'rose'
}

export const navItems = [
  { label: 'Home', path: '/', icon: 'Home' },
  { label: 'Markets', path: '/markets', icon: 'ChartCandlestick' },
  { label: 'Trade', path: '/trade', icon: 'TrendingUp' },
  { label: 'Futures', path: '/futures', icon: 'Activity' },
  { label: 'Earn', path: '/earn', icon: 'PiggyBank' },
  { label: 'Buy Crypto', path: '/buy-crypto', icon: 'CreditCard' },
  { label: 'P2P Trading', path: '/p2p', icon: 'Users' },
  { label: 'Wallet', path: '/wallet', icon: 'Wallet' },
  { label: 'Orders', path: '/orders', icon: 'ListOrdered' },
  { label: 'Profile', path: '/profile', icon: 'UserRound' },
] as const

export const marketRows: MarketRow[] = [
  { pair: 'BTC/USDT', name: 'Bitcoin', price: '$68,420.90', change: '+2.84%', volume: '$31.2B', cap: '$1.34T', high: '$68,900.15', low: '$66,320.40', trend: [62, 68, 64, 70, 83, 79, 88, 96, 92, 101], color: 'emerald' },
  { pair: 'ETH/USDT', name: 'Ethereum', price: '$3,540.12', change: '+1.64%', volume: '$18.9B', cap: '$425.6B', high: '$3,590.25', low: '$3,420.80', trend: [42, 46, 50, 48, 58, 57, 61, 66, 64, 72], color: 'emerald' },
  { pair: 'SOL/USDT', name: 'Solana', price: '$174.12', change: '+5.21%', volume: '$4.6B', cap: '$81.2B', high: '$176.85', low: '$161.33', trend: [12, 18, 22, 26, 31, 29, 35, 42, 47, 55], color: 'emerald' },
  { pair: 'BNB/USDT', name: 'BNB', price: '$603.74', change: '+0.88%', volume: '$1.9B', cap: '$89.4B', high: '$610.92', low: '$591.44', trend: [30, 34, 33, 37, 40, 45, 48, 53, 58, 60], color: 'emerald' },
  { pair: 'XRP/USDT', name: 'XRP', price: '$0.63', change: '-1.12%', volume: '$2.1B', cap: '$36.9B', high: '$0.66', low: '$0.61', trend: [45, 48, 44, 41, 39, 36, 34, 32, 30, 28], color: 'rose' },
  { pair: 'ADA/USDT', name: 'Cardano', price: '$0.74', change: '+2.31%', volume: '$990M', cap: '$26.4B', high: '$0.78', low: '$0.72', trend: [18, 20, 19, 24, 28, 26, 30, 33, 36, 41], color: 'emerald' },
]

export const topGainers = [
  { name: 'DOGE', price: '$0.183', change: '+12.4%' },
  { name: 'PEPE', price: '$0.000016', change: '+9.7%' },
  { name: 'ARB', price: '$1.04', change: '+8.9%' },
  { name: 'RUNE', price: '$4.12', change: '+8.1%' },
]

export const topLosers = [
  { name: 'NEAR', price: '$6.94', change: '-4.2%' },
  { name: 'AVAX', price: '$32.44', change: '-3.7%' },
  { name: 'MATIC', price: '$0.82', change: '-3.4%' },
  { name: 'APT', price: '$8.76', change: '-2.9%' },
]

export const announcements = [
  'Whales Exchange v3.4 is live with a redesigned portfolio dashboard.',
  'New futures liquidity boosts for BTC, ETH, and SOL pairs.',
  'Earn campaigns expanded with ETH staking and dual investment products.',
]

export const priceCards = [
  { name: 'Bitcoin', symbol: 'BTC', price: '$68,420.90', change: '+2.84%', volume: '$31.2B' },
  { name: 'Ethereum', symbol: 'ETH', price: '$3,540.12', change: '+1.64%', volume: '$18.9B' },
  { name: 'Solana', symbol: 'SOL', price: '$174.12', change: '+5.21%', volume: '$4.6B' },
]

export const orderBook = [
  { price: '68,450.00', size: '2.15', total: '13.60', side: 'sell' },
  { price: '68,440.00', size: '1.89', total: '11.45', side: 'sell' },
  { price: '68,420.00', size: '2.42', total: '9.80', side: 'sell' },
  { price: '68,410.00', size: '1.27', total: '6.40', side: 'sell' },
  { price: '68,394.00', size: '0.96', total: '4.80', side: 'buy' },
  { price: '68,392.00', size: '1.14', total: '5.90', side: 'buy' },
  { price: '68,389.00', size: '1.53', total: '7.42', side: 'buy' },
  { price: '68,385.00', size: '2.09', total: '9.32', side: 'buy' },
]

export const recentTrades = [
  { time: '10:42:14', price: '68,421.20', side: 'buy' },
  { time: '10:42:10', price: '68,419.80', side: 'sell' },
  { time: '10:42:07', price: '68,418.95', side: 'buy' },
  { time: '10:41:59', price: '68,418.12', side: 'sell' },
  { time: '10:41:55', price: '68,417.40', side: 'buy' },
]

export const walletBalances = [
  { asset: 'USDT', balance: '18,450.25', value: '$18,450.25', change: '+1.2%' },
  { asset: 'BTC', balance: '1.8242', value: '$125,000.00', change: '+2.8%' },
  { asset: 'ETH', balance: '12.348', value: '$43,730.00', change: '+1.7%' },
  { asset: 'SOL', balance: '265.84', value: '$46,289.00', change: '+5.1%' },
]

export const earnProducts = [
  { asset: 'USDT', apr: '4.8%', duration: 'Flexible', min: '$10', quota: '9.5M', status: 'Available' },
  { asset: 'ETH', apr: '3.9%', duration: '30 Days', min: '0.1 ETH', quota: '2.1M', status: 'Hot' },
  { asset: 'BTC', apr: '2.6%', duration: '90 Days', min: '0.001 BTC', quota: '480 BTC', status: 'New' },
  { asset: 'BNB', apr: '5.2%', duration: 'Flexible', min: '0.2 BNB', quota: '1.3M', status: 'Trending' },
]

export const p2pAds = [
  { name: 'ApexTrade', verified: true, completion: '99.6%', orders: '12.8K', price: 1590.2, currency: 'NGN', limit: '₦1,500 - ₦1,500,000', methods: ['Bank Transfer', 'Mobile Money'], side: 'Buy', asset: 'USDT' },
  { name: 'NairaHub', verified: true, completion: '98.8%', orders: '8.5K', price: 1588.5, currency: 'NGN', limit: '₦2,000 - ₦900,000', methods: ['Bank Transfer', 'Cash'], side: 'Sell', asset: 'BTC' },
  { name: 'MarketFlow', verified: false, completion: '96.9%', orders: '4.6K', price: 1720.4, currency: 'USD', limit: '$100 - $20,000', methods: ['Bank Transfer', 'Wise'], side: 'Buy', asset: 'ETH' },
]

export const transactionHistory = [
  { type: 'Deposit', asset: 'USDT', amount: '+$3,500.00', status: 'Completed', date: '2026-11-16' },
  { type: 'Trade', asset: 'BTC/USDT', amount: '-0.12 BTC', status: 'Completed', date: '2026-11-15' },
  { type: 'Withdraw', asset: 'ETH', amount: '-2.15 ETH', status: 'Pending', date: '2026-11-14' },
  { type: 'Earn', asset: 'BNB', amount: '+0.42 BNB', status: 'Completed', date: '2026-11-12' },
]

export const profileInfo = {
  name: 'Adewale Johnson',
  email: 'adewale.johnson@whales.exchange',
  phone: '+234 808 555 8472',
  country: 'Nigeria',
  accountId: 'WA-482918',
  memberSince: 'June 2024',
  verification: 'Verified',
  level: 'VIP II',
}

export const supportFaq = [
  {
    question: 'How do I verify my account?',
    answer: 'Complete KYC identity verification under Profile > Verification and ensure your documents are clear and up to date.',
  },
  {
    question: 'How long do deposits take?',
    answer: 'Most crypto deposits are credited automatically after network confirmations. Fiat deposits depend on the selected method.',
  },
  {
    question: 'Are P2P trades protected?',
    answer: 'Escrow is held during the transaction period and released after buyer confirmation and payment verification.',
  },
]

export const securityChecklist = [
  { label: 'Two-factor authentication', status: 'Enabled', strength: 'Strong' },
  { label: 'Withdrawal whitelist', status: 'Enabled', strength: 'Protected' },
  { label: 'Login alerts', status: 'Enabled', strength: 'Active' },
  { label: 'Passkeys', status: 'Not configured', strength: 'Recommended' },
]

export const kycSteps = [
  { label: 'Personal verification', status: 'Verified' },
  { label: 'Document verification', status: 'Reviewing' },
  { label: 'Facial verification', status: 'Pending' },
  { label: 'Address verification', status: 'Verified' },
]

export const notificationItems = [
  { title: 'Market alert', detail: 'BTC crossed $69,000 resistance.', time: '2 minutes ago' },
  { title: 'P2P order update', detail: 'USDT transfer confirmation received.', time: '18 minutes ago' },
  { title: 'Security notice', detail: 'A new device signed in from Lagos.', time: '1 hour ago' },
]

export const walletTabs = ['Overview', 'Deposit', 'Withdraw', 'Transfer', 'History'] as const

export const p2pOrder = {
  orderId: 'P2P-482910',
  asset: 'USDT',
  quantity: '5,000 USDT',
  fiat: 'NGN 7,950,000',
  exchangeRate: '₦1,590 / USDT',
  paymentMethod: 'Bank transfer',
  counterparty: 'ApexTrade',
  expiresIn: '14:26',
}
