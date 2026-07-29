import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export default function LandingLayout() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1220]">
      <Navbar />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
