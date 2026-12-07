import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { BusinessProvider } from './BusinessContext'
import { CartProvider, useCart } from './CartContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import About from './pages/About'
import Branches from './pages/Branches'
import NotFound from './pages/NotFound'
import Catalog from './pages/Catalog'
import Product from './pages/Product'
import Cart from './pages/Cart'

/* Agreed page names / routes: /, /products, /branches, /about, /cart, /checkout
   Canoy: Home, About, Branches.
   Go: Catalog (/products), Product (/products/:id), Cart (/cart), CartContext.
   Repolidon: add <Route path="checkout" .../> below. Read the cart from localStorage "cart"
   ([{ productId, name, price, quantity }]) and remove that key after a successful order. */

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
              <Route path="products" element={<Catalog />} />
              <Route path="products/:id" element={<Product />} />
              <Route path="cart" element={<Cart />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </CartProvider>
      </BusinessProvider>
    </BrowserRouter>
  )
}
