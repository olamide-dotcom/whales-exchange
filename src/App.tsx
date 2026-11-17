import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import HomePage from './pages/HomePage'
import MarketsPage from './pages/MarketsPage'
import TradePage from './pages/TradePage'
import FuturesPage from './pages/FuturesPage'
import EarnPage from './pages/EarnPage'
import BuyCryptoPage from './pages/BuyCryptoPage'
import P2PPage from './pages/P2PPage'
import WalletPage from './pages/WalletPage'
import OrdersPage from './pages/OrdersPage'
import ProfilePage from './pages/ProfilePage'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/markets" element={<MarketsPage />} />
        <Route path="/trade" element={<TradePage />} />
        <Route path="/futures" element={<FuturesPage />} />
        <Route path="/earn" element={<EarnPage />} />
        <Route path="/buy-crypto" element={<BuyCryptoPage />} />
        <Route path="/p2p" element={<P2PPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
