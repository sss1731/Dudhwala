import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Subscribe from './pages/Subscribe';
import BuyNow from './pages/BuyNow';
import Admin from './pages/Admin';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/" className="nav-brand">DudhWala</Link>
          <div className="nav-links">
            <Link to="/">Home</Link>
            <Link to="/buy-now">Buy Now</Link>
            <Link to="/subscribe">Subscribe</Link>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/buy-now" element={<BuyNow />} />
        <Route path="/subscribe" element={<Subscribe />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
