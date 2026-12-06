import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { BusinessProvider } from './BusinessContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import About from './pages/About'
import Branches from './pages/Branches'
import NotFound from './pages/NotFound'
import CheckoutPage from './features/orders/CheckoutPage'
import OrderReviewPage from './features/orders/OrderReviewPage'

export default function App() {
  return (
    <BrowserRouter>
      <BusinessProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="branches" element={<Branches />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="admin/orders" element={<OrderReviewPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BusinessProvider>
    </BrowserRouter>
  )
}