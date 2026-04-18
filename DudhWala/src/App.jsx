import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Subscribe from './pages/Subscribe';
import BuyNow from './pages/BuyNow';
import Admin from './pages/Admin';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-wrapper">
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

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/buy-now" element={<BuyNow />} />
            <Route path="/subscribe" element={<Subscribe />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>

        <footer className="footer">
          <div className="footer-container">
            <div className="footer-section">
              <h3>DudhWala</h3>
              <p>Fresh milk delivered to your doorstep daily. Quality you can trust, service you can rely on.</p>
              <div className="trust-badges">
                <span className="badge">✓ 100% Pure</span>
                <span className="badge">✓ Farm Fresh</span>
                <span className="badge">✓ Daily Delivery</span>
              </div>
            </div>

            <div className="footer-section">
              <h4>Quick Links</h4>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/buy-now">Buy Now</Link></li>
                <li><Link to="/subscribe">Subscribe</Link></li>
              </ul>
            </div>

            <div className="footer-section">
              <h4>Contact Us</h4>
              <ul>
                <li>📞 +91 98765 43210</li>
                <li>📧 support@dudhwala.com</li>
                <li>📍 Pimpri, Maharashtra</li>
              </ul>
            </div>

            <div className="footer-section">
              <h4>Business Hours</h4>
              <ul>
                <li>Monday - Saturday</li>
                <li>6:00 AM - 8:00 PM</li>
                <li>Sunday: 6:00 AM - 12:00 PM</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <p>&copy; 2026 DudhWala. All rights reserved.</p>
            <div className="footer-links">
              <a href="#privacy">Privacy Policy</a>
              <a href="#terms">Terms of Service</a>
              <a href="#refund">Refund Policy</a>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
