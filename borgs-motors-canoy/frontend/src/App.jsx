import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { BusinessProvider } from './BusinessContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import About from './pages/About'
import Branches from './pages/Branches'
import NotFound from './pages/NotFound'

/* Agreed page names / routes: /, /products, /branches, /about, /cart, /checkout
   Canoy: Home, About, Branches.
   Go: add <Route path="products" .../> and <Route path="cart" .../> below.
   Repolidon: add <Route path="checkout" .../> below. */
export default function App() {
  return (
    <BrowserRouter>
      <BusinessProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="branches" element={<Branches />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BusinessProvider>
    </BrowserRouter>
  )
}
