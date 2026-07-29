import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Star, ArrowRight } from 'lucide-react';

export default function Pricing() {
  const plans = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      description: 'Perfect for getting started with basic protection.',
      features: [
        '5 scans per month',
        'Basic scam detection',
        'Email verification',
        'Community support',
        'Mobile app access',
      ],
      cta: 'Get Started',
      popular: false,
    },
    {
      name: 'Pro',
      price: '—',
      period: 'coming soon',
      description: 'Advanced protection for power users and professionals.',
      features: [
        'Unlimited AI Investigations',
        'Advanced AI Reports',
        'PDF Report Export',
        'Priority AI Processing',
        'Smart Notifications',
        'Advanced Analytics',
        'Organization Features',
      ],
      cta: 'Coming Soon',
      popular: true,
      comingSoon: true,
    },
    {
      name: 'Enterprise',
      price: '—',
      period: 'coming soon',
      description: 'Tailored solutions for organizations of all sizes.',
      features: [
        'Everything in Pro',
        'Dedicated support',
        'Custom AI models',
        'On-premise deployment',
        'SLA guarantee',
        'Training & onboarding',
        'Audit logs',
        'Advanced security',
      ],
      cta: 'Coming Soon',
      popular: false,
      comingSoon: true,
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
            Simple, Transparent Pricing
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-white/90 max-w-3xl mx-auto"
          >
            Start for free. Pro and Enterprise plans are coming soon.
          </motion.p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.2 }}
                className={`relative card ${plan.popular ? 'border-2 border-primary-600 transform scale-105' : ''}`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary-600 text-white px-4 py-1 rounded-full text-sm font-semibold flex items-center">
                      <Star className="h-4 w-4 mr-1" />
                      Most Popular
                    </span>
                  </div>
                )}
                
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-2">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-gray-900 dark:text-[#F1F5F9]">
                      {plan.price}
                    </span>
                    <span className="text-gray-600 dark:text-[#64748B] ml-2">
                      /{plan.period}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-[#64748B] mt-2">
                    {plan.description}
                  </p>
                </div>

                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center text-gray-700 dark:text-[#94A3B8]">
                      <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {plan.comingSoon ? (
                  <div className="block w-full text-center py-3 px-6 rounded-lg font-semibold bg-gray-100 dark:bg-[#273449] text-gray-500 dark:text-[#64748B] cursor-default">
                    {plan.cta}
                  </div>
                ) : (
                  <Link
                    to="/register"
                    className={`block w-full text-center py-3 px-6 rounded-lg font-semibold transition-all duration-300 ${
                      plan.popular
                        ? 'bg-primary-600 text-white hover:bg-primary-700'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-[#F1F5F9] hover:bg-gray-200 dark:hover:bg-[#273449]'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Teaser */}
      <section className="py-20 bg-gray-50 dark:bg-[#1E293B]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">
            Have Questions?
          </h2>
          <p className="text-xl text-gray-600 dark:text-[#94A3B8] mb-8">
            Check out our FAQ section or contact our support team.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/faq" className="btn-secondary">
              View FAQ
            </Link>
            <Link to="/contact" className="btn-primary">
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
