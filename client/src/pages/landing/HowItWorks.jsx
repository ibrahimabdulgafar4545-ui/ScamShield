import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, Search, AlertTriangle, Shield, CheckCircle, ArrowRight } from 'lucide-react';

export default function HowItWorks() {
  const steps = [
    {
      number: 1,
      icon: Upload,
      title: 'Submit Content',
      description: 'Upload or paste any URL, email, phone number, or address you want to verify. Our system accepts multiple input formats.',
      color: 'bg-blue-500',
    },
    {
      number: 2,
      icon: Search,
      title: 'AI Analysis',
      description: 'Our advanced AI engine analyzes the content against millions of known scam patterns, checking for suspicious indicators.',
      color: 'bg-purple-500',
    },
    {
      number: 3,
      icon: AlertTriangle,
      title: 'Risk Detection',
      description: 'The system identifies potential threats, assigns a risk score, and provides detailed information about any suspicious elements found.',
      color: 'bg-yellow-500',
    },
    {
      number: 4,
      icon: Shield,
      title: 'Protection Action',
      description: 'Receive actionable recommendations and take immediate steps to protect yourself based on the analysis results.',
      color: 'bg-green-500',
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
            How ScamShield AI Works
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-white/90 max-w-3xl mx-auto"
          >
            Our four-step process uses advanced AI to protect you from scams in seconds.
          </motion.p>
        </div>
      </section>

      {/* Steps */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.2 }}
                className="relative"
              >
                <div className="card h-full flex flex-col items-center text-center">
                  <div className={`w-16 h-16 ${step.color} rounded-full flex items-center justify-center mb-4 text-white text-2xl font-bold`}>
                    {step.number}
                  </div>
                  <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-4">
                    <step.icon className="h-6 w-6 text-gray-700 dark:text-[#94A3B8]" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 dark:text-[#94A3B8]">
                    {step.description}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ArrowRight className="h-8 w-8 text-gray-300" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Process Details */}
      <section className="py-20 bg-gray-50 dark:bg-[#1E293B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">
              Powered by Advanced Technology
            </h2>
            <p className="text-xl text-gray-600 dark:text-[#94A3B8] max-w-3xl mx-auto">
              Our platform leverages state-of-the-art AI and machine learning to provide accurate scam detection.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">99.9%</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">Accuracy Rate</div>
              <p className="text-gray-600 dark:text-[#94A3B8]">Industry-leading detection accuracy powered by continuously trained AI models.</p>
            </div>
            <div className="card text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">&lt;2s</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">Analysis Time</div>
              <p className="text-gray-600 dark:text-[#94A3B8]">Lightning-fast analysis without compromising on thoroughness or accuracy.</p>
            </div>
            <div className="card text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">24/7</div>
              <div className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] mb-2">Protection</div>
              <p className="text-gray-600 dark:text-[#94A3B8]">Round-the-clock monitoring and protection against evolving scam tactics.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">
            See It In Action
          </h2>
          <p className="text-xl text-gray-600 dark:text-[#94A3B8] mb-8">
            Try ScamShield AI today and experience the future of scam protection.
          </p>
          <Link to="/register" className="btn-primary inline-flex items-center space-x-2">
            <span>Get Started</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
