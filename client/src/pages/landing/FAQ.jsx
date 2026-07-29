import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null);

  const faqs = [
    {
      question: 'What is ScamShield AI?',
      answer: 'ScamShield AI is an advanced platform that uses artificial intelligence to detect, analyze, and prevent scams, phishing attempts, and fraudulent activities. It provides real-time protection for URLs, emails, phone numbers, and more.',
    },
    {
      question: 'How does the AI detection work?',
      answer: 'Our AI models are trained on millions of scam patterns and continuously learn from new threats. When you submit content for analysis, our system checks it against known scam indicators, analyzes patterns, and provides a detailed risk assessment with recommendations.',
    },
    {
      question: 'Is my data secure?',
      answer: 'Absolutely. We use industry-standard encryption and security practices. Your data is never shared with third parties without your consent. We also offer privacy-preserving AI features that protect your information while providing accurate analysis.',
    },
    {
      question: 'What types of scams can you detect?',
      answer: 'ScamShield AI can detect various types of scams including phishing, fake websites, fraudulent emails, scam phone numbers, investment fraud, romance scams, tech support scams, and many more. Our database is continuously updated with new scam patterns.',
    },
    {
      question: 'How accurate is the detection?',
      answer: 'Our platform boasts a 99.9% accuracy rate. We continuously train our AI models with new data and feedback from our community to maintain and improve this high level of accuracy.',
    },
    {
      question: 'Can I use ScamShield AI for free?',
      answer: 'Yes! We offer a free tier that includes basic protection features. Advanced features are planned for a future Pro release.',
    },
    {
      question: 'How do I report a scam?',
      answer: 'You can report scams directly through our platform. Simply navigate to the Reports section, fill out the form with details about the scam, and our team will review it. Your reports help protect the entire community.',
    },
    {
      question: 'Is there a mobile app?',
      answer: 'Yes, ScamShield AI is available on iOS and Android. You can download it from the App Store or Google Play Store to get protection on the go.',
    },
  ];

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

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
            Frequently Asked Questions
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-white/90 max-w-3xl mx-auto"
          >
            Find answers to common questions about ScamShield AI.
          </motion.p>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card"
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9] pr-4">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 text-gray-500 flex-shrink-0 transition-transform ${
                      openIndex === index ? 'transform rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openIndex === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <p className="text-gray-600 dark:text-[#94A3B8] mt-4 pt-4 border-t border-gray-200 dark:border-[#334155]">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-20 bg-gray-50 dark:bg-[#1E293B]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <HelpCircle className="h-16 w-16 text-primary-600 mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">
            Still Have Questions?
          </h2>
          <p className="text-xl text-gray-600 dark:text-[#94A3B8] mb-8">
            Our support team is here to help you with any questions you may have.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact" className="btn-primary inline-flex items-center justify-center space-x-2">
              <MessageCircle className="h-5 w-5" />
              <span>Contact Support</span>
            </Link>
            <Link to="/register" className="btn-secondary">
              Get Started
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
