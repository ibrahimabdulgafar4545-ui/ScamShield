import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Zap, Globe, ArrowRight, CheckCircle, Users, TrendingUp, Award } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

export default function Home() {
  const { theme } = useTheme();

  const stats = [
    { label: 'Users Protected', value: '500K+', icon: Users },
    { label: 'Scams Detected', value: '2M+', icon: Shield },
    { label: 'Accuracy Rate', value: '99.9%', icon: TrendingUp },
    { label: 'Awards Won', value: '15+', icon: Award },
  ];

  const features = [
    {
      icon: Shield,
      title: 'Real-Time Protection',
      description: 'Get instant alerts when potential scams are detected. Our AI analyzes threats in milliseconds.',
    },
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Advanced algorithms process information at incredible speeds without compromising accuracy.',
    },
    {
      icon: Globe,
      title: 'Global Coverage',
      description: 'Protect yourself anywhere in the world with our comprehensive scam database.',
    },
  ];

  return (
    <div className={theme}>
      <section className="relative flex min-h-screen sm:min-h-[78vh] items-center justify-center overflow-hidden bg-slate-950 text-white">
        <div className="relative z-10 mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="mb-6 sm:mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-200">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4 text-primary-300" />
              Trusted by 500,000+ users worldwide
            </div>
            
            <h1 className="mb-4 sm:mb-6 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tight text-white">
              Protect yourself from
              <span className="block text-primary-300">scams and fraud</span>
            </h1>

            <p className="mx-auto mb-6 sm:mb-8 max-w-3xl text-base sm:text-lg text-slate-300 md:text-xl px-2">
              ScamShield AI helps detect, analyze, and block scams before they affect you. The experience stays professional, focused, and easy to trust.
            </p>
            
            <div className="flex flex-col items-center justify-center gap-3 sm:gap-4 sm:flex-row">
              <Link to="/register" className="btn-primary inline-flex items-center gap-2 text-sm sm:text-base w-full sm:w-auto justify-center">
                <span>Start Protecting Yourself</span>
                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              <Link to="/how-it-works" className="rounded-lg border border-white/20 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/5 text-sm sm:text-base w-full sm:w-auto text-center">
                Learn How It Works
              </Link>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-10 sm:mt-16 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
          >
            {stats.map((stat, index) => (
              <div key={index} className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5 text-center backdrop-blur-sm">
                <div className="mb-2 sm:mb-3 flex justify-center">
                  <stat.icon className="h-5 w-5 sm:h-7 sm:w-7 text-primary-300" />
                </div>
                <div className="mb-1 text-xl sm:text-2xl md:text-3xl font-semibold text-white">{stat.value}</div>
                <div className="text-xs sm:text-sm text-slate-300">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        <div className="absolute bottom-6 sm:bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
          <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      <section className="bg-slate-50 py-12 sm:py-20 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-14 text-center">
            <h2 className="mb-3 sm:mb-4 text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-[#F1F5F9]">
              Powerful features to keep you safe
            </h2>
            <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-600 dark:text-slate-300 px-2">
              Our platform combines clean design with practical AI protection to keep scam detection simple and reliable.
            </p>
          </div>

          <div className="grid gap-5 sm:gap-8 md:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                className="card"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-900/30">
                  <feature.icon className="h-6 w-6 text-primary-600 dark:text-primary-300" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-slate-900 dark:text-[#F1F5F9]">{feature.title}</h3>
                <p className="text-slate-600 dark:text-slate-300">{feature.description}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 sm:mt-12 text-center">
            <Link to="/features" className="btn-primary inline-flex items-center gap-2 text-sm sm:text-base">
              <span>Explore All Features</span>
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-slate-950 py-12 sm:py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-3xl md:text-4xl font-semibold">Ready to protect yourself?</h2>
          <p className="mb-6 sm:mb-8 text-base sm:text-lg text-slate-300">
            Join thousands of people who trust ScamShield AI to help them stay safe online.
          </p>
          <Link to="/register" className="btn-primary inline-flex items-center gap-2 text-sm sm:text-base">
            <span>Get Started Free</span>
            <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
