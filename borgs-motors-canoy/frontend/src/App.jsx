import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BusinessProvider } from './BusinessContext'
import { CartProvider, useCart } from './CartContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import About from './pages/About'
import Branches from './pages/Branches'
import Services from './pages/Services'
import BookService from './pages/BookService'
import TrackBooking from './pages/TrackBooking'
import NotFound from './pages/NotFound'
import Catalog from './pages/Catalog'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminLayout from './pages/admin/AdminLayout'
import AdminLogin from './pages/admin/Login'
import AdminOrders from './pages/admin/AdminOrders'
import AdminProducts from './pages/admin/AdminProducts'
import AdminBookings from './pages/admin/AdminBookings'
import AdminInventory from './pages/admin/AdminInventory'
import AdminReceipt from './pages/admin/AdminReceipt'
import './repolidon.css'

/* Agreed page names / routes: /, /products, /branches, /about, /cart, /checkout
   Canoy: Home, About, Branches (Contact), Services.
   Go: Catalog (/products), Product (/products/:id), Cart (/cart), CartContext.
   Repolidon: Checkout (/checkout) and the admin area (/admin/login, /admin/orders, /admin/products,
   /admin/inventory, /admin/receipts/:code).
   The admin area is NOT linked from the public navigation: admins type /admin/login. */

/** Shared layout with the real cart count in the header (Go). */
function ShopLayout() {
  const { count } = useCart()
  return <Layout cartCount={count} />
}

export default function App() {
  return (
    <BrowserRouter>
      <BusinessProvider>
        <CartProvider>
          <Routes>
            <Route element={<ShopLayout />}>
              <Route index element={<Home />} />
              <Route path="about" element={<About />} />
              <Route path="branches" element={<Branches />} />
              <Route path="services" element={<Services />} />
              <Route path="book" element={<BookService />} />
              <Route path="book/track" element={<TrackBooking />} />
              <Route path="products" element={<Catalog />} />
              <Route path="products/:id" element={<Product />} />
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            {/* Admin area: its own pages, no public header or footer */}
            <Route path="admin/login" element={<AdminLogin />} />
            <Route path="admin" element={<ProtectedRoute />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="orders" replace />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="inventory" element={<AdminInventory />} />
                <Route path="receipts/:code" element={<AdminReceipt />} />
              </Route>
            </Route>
          </Routes>
        </CartProvider>
      </BusinessProvider>
    </BrowserRouter>
  )
}
