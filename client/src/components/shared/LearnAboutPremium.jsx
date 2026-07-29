import { motion, AnimatePresence } from 'framer-motion';
import { X, Crown, Sparkles } from 'lucide-react';

export default function LearnAboutPremium({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative bg-white dark:bg-[#1E293B] rounded-2xl shadow-2xl max-w-lg w-full"
          >
            <div className="p-6">
              <button onClick={onClose} className="absolute top-4 right-4 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-[#273449] text-gray-500">
                <X className="h-5 w-5" />
              </button>

              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mx-auto mb-4">
                  <Crown className="h-8 w-8 text-yellow-500" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-[#F1F5F9]">
                  Upgrade to ScamShield Pro
                </h2>
              </div>

              <p className="text-center text-gray-600 dark:text-[#94A3B8] mb-6">
                ScamShield Pro is planned for a future release.
              </p>

              <div className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 mb-6">
                <h3 className="text-sm font-semibold text-yellow-800 dark:text-yellow-300 flex items-center gap-2 mb-3">
                  <Sparkles className="h-4 w-4" />
                  Future Pro features include:
                </h3>
                <ul className="space-y-2 text-sm text-yellow-700 dark:text-yellow-400">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Unlimited AI Investigations
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Advanced AI Reports
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    PDF Report Export
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Priority AI Processing
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Smart Notifications
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Advanced Analytics
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    Organization Features
                  </li>
                </ul>
              </div>

              <div className="text-center mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-[#273449] text-gray-600 dark:text-[#94A3B8] rounded-full text-sm font-medium">
                  <Crown className="h-3.5 w-3.5" />
                  Coming Soon
                </span>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-gray-700 dark:text-[#F1F5F9] bg-gray-100 dark:bg-[#273449] hover:bg-gray-200 dark:hover:bg-[#334155] transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 transition-colors"
                >
                  Learn More
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
