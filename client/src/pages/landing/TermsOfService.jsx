import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1220]">
      <section className="bg-slate-950 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <FileText className="h-12 w-12 text-primary-400 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Terms of Service</h1>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              Please read these terms carefully before using ScamShield AI
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-8 text-gray-700 dark:text-[#94A3B8] leading-relaxed">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Acceptance of Terms</h2>
              <p>By accessing or using ScamShield AI, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you may not use our services.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Service Description</h2>
              <p>ScamShield AI provides AI-powered scam detection, threat monitoring, and educational resources to help users identify and protect themselves from scams, phishing, and fraud.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">User Responsibilities</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide accurate information when creating an account</li>
                <li>Maintain the confidentiality of your account credentials</li>
                <li>Use the service in compliance with all applicable laws</li>
                <li>Not misuse the service for any illegal or unauthorized purpose</li>
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Limitation of Liability</h2>
              <p>ScamShield AI provides scam detection as a helpful tool but does not guarantee 100% accuracy. Users should exercise judgment and verify important information through multiple sources. We are not liable for any damages arising from the use or inability to use our service.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Intellectual Property</h2>
              <p>All content, trademarks, and intellectual property on this platform are owned by ScamShield AI. You may not reproduce, distribute, or create derivative works without our express permission.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Termination</h2>
              <p>We reserve the right to suspend or terminate accounts that violate these terms or engage in abusive behavior. You may terminate your account at any time by contacting us.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Changes to Terms</h2>
              <p>We may update these terms from time to time. Users will be notified of material changes via email or platform notification. Continued use after changes constitutes acceptance of the new terms.</p>
            </div>

            <div className="text-sm text-gray-500 dark:text-[#64748B] pt-8 border-t border-gray-200 dark:border-[#334155]">
              <p>Last updated: July 2026</p>
              <p className="mt-2">For questions about these terms, contact us at support@scamshield.ai</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
