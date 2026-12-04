import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import HomePage from './pages/HomePage'
import MarketsPage from './pages/MarketsPage'
import TradePage from './pages/TradePage'
import FuturesPage from './pages/FuturesPage'
import EarnPage from './pages/EarnPage'
import BuyCryptoPage from './pages/BuyCryptoPage'
import P2PPage from './pages/P2PPage'
import P2POrderPage from './pages/P2POrderPage'
import WalletPage from './pages/WalletPage'
import OrdersPage from './pages/OrdersPage'
import ProfilePage from './pages/ProfilePage'
import ProfileSecurityPage from './pages/ProfileSecurityPage'
import AuthPage from './pages/AuthPage'
import RequireAuth from './components/RequireAuth'
import DepositPage from './pages/DepositPage'
import WithdrawPage from './pages/WithdrawPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route element={<RequireAuth />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/markets" element={<MarketsPage />} />
          <Route path="/trade" element={<TradePage />} />
          <Route path="/futures" element={<FuturesPage />} />
          <Route path="/earn" element={<EarnPage />} />
          <Route path="/buy-crypto" element={<BuyCryptoPage />} />
          <Route path="/p2p" element={<P2PPage />} />
          <Route path="/p2p/order" element={<P2POrderPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/wallet/deposit" element={<DepositPage />} />
          <Route path="/wallet/withdraw" element={<WithdrawPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/security" element={<ProfileSecurityPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
