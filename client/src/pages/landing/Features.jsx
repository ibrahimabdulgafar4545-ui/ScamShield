import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Scan, AlertTriangle, FileCheck, Users, Globe, Zap, Lock, CheckCircle } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

export default function Features() {
  const { theme } = useTheme();

  const features = [
    {
      icon: Scan,
      title: 'URL Scanning',
      description: 'Analyze any URL instantly to detect phishing sites, malware distribution, and scam attempts before you visit.',
      benefits: ['Real-time analysis', 'Detailed risk reports', 'Safe browsing recommendations'],
    },
    {
      icon: AlertTriangle,
      title: 'Email Detection',
      description: 'Identify suspicious emails, phishing attempts, and social engineering attacks with AI-powered analysis.',
      benefits: ['Sender verification', 'Content analysis', 'Attachment scanning'],
    },
    {
      icon: FileCheck,
      title: 'Scam Reporting',
      description: 'Report scams you encounter to help protect the community. Build a safer internet together.',
      benefits: ['Easy reporting', 'Community alerts', 'Authority notification'],
    },
    {
      icon: Shield,
      title: 'AI Protection',
      description: 'Advanced machine learning models continuously learn from new scam patterns to provide superior protection.',
      benefits: ['Pattern recognition', 'Behavioral analysis', 'Threat intelligence'],
    },
    {
      icon: Users,
      title: 'Community Shield',
      description: 'Join a community of vigilant users sharing scam intelligence to keep everyone protected.',
      benefits: ['Community reports', 'Shared intelligence', 'Collective defense'],
    },
    {
      icon: Globe,
      title: 'Global Coverage',
      description: 'Access our comprehensive scam database covering threats from around the world.',
      benefits: ['Multilingual support', 'Regional threats', 'Worldwide updates'],
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1220]">
      {/* Hero */}
      <section className="bg-slate-950 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-white mb-4"
          >
            Powerful Features for Complete Protection
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-white/90 max-w-3xl mx-auto"
          >
            Discover how ScamShield AI's advanced features work together to keep you safe from scams, phishing, and fraud.
          </motion.p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card hover:transform hover:scale-105"
              >
                <div className="flex items-center justify-center w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-lg mb-4">
                  <feature.icon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-[#94A3B8] mb-4">
                  {feature.description}
                </p>
                <ul className="space-y-2">
                  {feature.benefits.map((benefit, i) => (
                    <li key={i} className="flex items-center text-sm text-gray-600 dark:text-[#64748B]">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gray-50 dark:bg-[#1E293B]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">
            Ready to Experience These Features?
          </h2>
          <p className="text-xl text-gray-600 dark:text-[#94A3B8] mb-8">
            Sign up today and start protecting yourself from scams.
          </p>
          <Link to="/register" className="btn-primary">
            Get Started Now
          </Link>
        </div>
      </section>
    </div>
  );
}
