import { Outlet } from 'react-router';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { CarpetAssistant } from '../components/CarpetAssistant';
import { FloatingContact } from '../components/FloatingContact';
import { FloatingLocation } from '../components/FloatingLocation';
import { PublicSeo } from '../components/PublicSeo';

export function RootLayout() {
  return (
    <div className="app-shell editorial-site">
      <PublicSeo />
      <Navbar />
      <Outlet />
      <Footer />
      <CarpetAssistant />
      <FloatingContact />
      <FloatingLocation />
    </div>
  );
}
