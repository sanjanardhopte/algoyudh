import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import FloatingChat from './FloatingChat.jsx';

export default function SiteLayout() {
  const { pathname } = useLocation();
  return (
    <div className="site">
      <Navbar />
      <main className="page fade-in" key={pathname}>
        <Outlet />
      </main>
      <Footer />
      <FloatingChat />
    </div>
  );
}