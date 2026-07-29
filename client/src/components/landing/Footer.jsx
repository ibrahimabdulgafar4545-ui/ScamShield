import { Link } from 'react-router-dom';
import { Shield, Twitter, Facebook, Instagram, Linkedin, Github, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center space-x-2">
              <img src="/scamlogo.png" alt="ScamShield" className="h-8 w-8 brightness-0 invert" />
              <span className="text-xl font-semibold">ScamShield AI</span>
            </div>
            <p className="mb-4 max-w-sm text-sm text-slate-400">
              Protecting you from scams, phishing, and fraud with a simple, focused protection experience.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-slate-400 transition-colors hover:text-white"><Twitter className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 transition-colors hover:text-white"><Facebook className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 transition-colors hover:text-white"><Instagram className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 transition-colors hover:text-white"><Linkedin className="h-5 w-5" /></a>
              <a href="#" className="text-slate-400 transition-colors hover:text-white"><Github className="h-5 w-5" /></a>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold">Explore</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/" className="transition-colors hover:text-white">Home</Link></li>
              <li><Link to="/features" className="transition-colors hover:text-white">Features</Link></li>
              <li><Link to="/how-it-works" className="transition-colors hover:text-white">How It Works</Link></li>

              <li><Link to="/pricing" className="transition-colors hover:text-white">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold">Support</h3>
            <ul className="space-y-2 text-sm text-slate-400">

              <li><Link to="/faq" className="transition-colors hover:text-white">FAQ</Link></li>
              <li><Link to="/contact" className="transition-colors hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-lg font-semibold">Contact</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center"><Mail className="mr-2 h-4 w-4" /> support@scamshield.ai</li>
              <li className="flex items-center"><Phone className="mr-2 h-4 w-4" /> +1 (555) 123-4567</li>
              <li className="flex items-center"><MapPin className="mr-2 h-4 w-4" /> San Francisco, CA</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between text-sm text-slate-400">
          <p>© {new Date().getFullYear()} ScamShield AI. All rights reserved.</p>
          <div className="flex items-center space-x-4 mt-2 sm:mt-0">
            <Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="transition-colors hover:text-white">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
