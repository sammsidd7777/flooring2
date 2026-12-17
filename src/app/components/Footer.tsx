
import { ArrowUpRight, Clock3, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import krishnaLogo from '../../assets/krishna-logo.png';

export function Footer() {
  return (
    <footer className="site-footer" id="contact">
      <div className="section-shell">

        {/* Showroom Visit */}
       

        {/* Main Footer */}
        <div className="footer-main">

          {/* Brand */}
          <div className="footer-brand">
            <Link
              className="brand-lockup"
              to="/"
              aria-label="Krishna Enterprises home"
            >
              <img
                src={krishnaLogo}
                alt="Krishna Enterprises logo"
                className="brand-lockup__logo"
              />
            </Link>

            <p>
              Carpets and flooring, thoughtfully selected
              and professionally installed since 2010.
            </p>

            <a
              className="footer-indiamart"
              href="https://showroom.indiamart.com/D0073_2448_krishnaenterprises-193393399/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="/productImg/logoIndia.webp"
                alt="Find Krishna Enterprises on IndiaMART"
                loading="lazy"
              />
              <span>
                Visit our IndiaMART page
                <ArrowUpRight size={14} />
              </span>
            </a>
          </div>

          {/* Navigation */}
          <div className="footer-column">
            <h3>Explore</h3>

            <Link to="/collections">Collections</Link>
            <Link to="/services">Services</Link>
            <Link to="/portfolio">Projects</Link>
            <Link to="/visualize">Room Visualizer</Link>
            <Link to="/carpet-calculator">Carpet Calculator</Link>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
          </div>

          {/* Contact Information */}
          <div className="footer-column footer-contact">
            <h3>Visit or enquire</h3>

            <a
              href="https://maps.google.com/?q=Sangam+Vihar+New+Delhi+110062"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MapPin size={16} />
              <span>
                G/F, House No. I Ii-311/8,
                Sangam Vihar,
                <br />
                New Delhi - 110062
              </span>
            </a>

            <a href="tel:+919625852201">
              <Phone size={16} />
              <span>+91 96258 52201</span>
            </a>

            <a href="mailto:jhakrishna2711@gmail.com">
              <span
                className="footer-contact__at"
                aria-hidden="true"
              >
                @
              </span>
              <span>jhakrishna2711@gmail.com</span>
            </a>

            <span className="footer-contact__hours">
              <Clock3 size={16} />
              <span>Mon - Sat: 9AM - 6PM</span>
            </span>

            <a
              className="footer-whatsapp"
              href="https://wa.me/919319106111?text=Hello%2C%20I%27d%20like%20to%20enquire%20about%20carpets%20and%20flooring."
              target="_blank"
              rel="noopener noreferrer"
            >
              Enquire on WhatsApp
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Krishna Enterprises
          </span>
          <span>Made for living.</span>
        </div>

      </div>
    </footer>
  );
}
