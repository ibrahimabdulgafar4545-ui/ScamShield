import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1220]">
      <section className="bg-slate-950 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Shield className="h-12 w-12 text-primary-400 mx-auto mb-4" />
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Privacy Policy</h1>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              How we collect, use, and protect your data
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-8 text-gray-700 dark:text-[#94A3B8] leading-relaxed">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Information We Collect</h2>
              <p>We collect information you provide when creating an account, submitting scans, filing reports, or contacting us. This includes your name, email address, and any content you submit for scam analysis.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">How We Use Your Data</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>To provide and improve our scam detection services</li>
                <li>To send security alerts and notifications</li>
                <li>To analyze trends and enhance our AI models</li>
                <li>To communicate with you about your account</li>
              </ul>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Data Protection</h2>
              <p>We implement industry-standard security measures including encryption at rest and in transit, regular security audits, and strict access controls to protect your personal information.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Data Retention</h2>
              <p>We retain your data only as long as necessary to provide our services. Scan results and reports are stored for analysis and improvement purposes. You can request deletion of your data at any time.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Third-Party Services</h2>
              <p>We use trusted third-party services for AI analysis (Groq), email delivery (Brevo), and map visualization (Mapbox). These services comply with applicable data protection regulations.</p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9] mb-4">Your Rights</h2>
              <p>You have the right to access, correct, or delete your personal data. You can manage your account settings or contact us for assistance at any time.</p>
            </div>

            <div className="text-sm text-gray-500 dark:text-[#64748B] pt-8 border-t border-gray-200 dark:border-[#334155]">
              <p>Last updated: July 2026</p>
              <p className="mt-2">If you have questions about this policy, contact us at support@scamshield.ai</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
