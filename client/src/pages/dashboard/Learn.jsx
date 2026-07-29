import { BookOpen, Shield, Mail, Smartphone, DollarSign, QrCode, AlertTriangle, Lightbulb } from 'lucide-react';

const ARTICLES = [
  {
    icon: Mail,
    title: 'Phishing Awareness',
    description: 'Phishing attacks use deceptive emails and messages to trick you into revealing sensitive information. Always verify the sender\'s address, look for grammatical errors, and never click suspicious links. Legitimate organizations will never ask for passwords or financial details via email.',
    color: 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  },
  {
    icon: DollarSign,
    title: 'Investment Scam Awareness',
    description: 'Investment scams promise high returns with little or no risk. Be wary of unsolicited investment opportunities, "guaranteed" returns, and pressure to invest quickly. Always research the company, check regulatory registrations, and consult a financial advisor before investing.',
    color: 'bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
  },
  {
    icon: QrCode,
    title: 'QR Code Scam Awareness',
    description: 'Scammers place fake QR codes over legitimate ones on parking meters, restaurants, and public spaces. Always inspect QR codes for tampering, avoid scanning codes that look like stickers placed over originals, and never enter personal information after scanning an unknown QR code.',
    color: 'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  },
  {
    icon: Mail,
    title: 'Email Scam Awareness',
    description: 'Email scams include phishing, business email compromise (BEC), and invoice fraud. Watch for urgent language, mismatched sender addresses, unexpected attachments, and requests for wire transfers. Enable two-factor authentication and use email filtering tools.',
    color: 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  },
  {
    icon: Smartphone,
    title: 'AI Safety Tips',
    description: 'AI-generated content can be used to create convincing deepfakes, voice clones, and fake messages. Verify unusual requests through a second channel, be skeptical of AI-generated calls from known contacts, and use ScamShield AI to analyze suspicious content before acting on it.',
    color: 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  },
  {
    icon: AlertTriangle,
    title: 'Latest Scam Techniques',
    description: 'Stay informed about emerging scams including AI voice cloning, romance scams, fake tech support, cryptocurrency rug pulls, and SIM swapping. Scammers constantly adapt their methods. Regularly update your knowledge and use ScamShield AI to investigate suspicious activity.',
    color: 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
  },
  {
    icon: Lightbulb,
    title: 'General Prevention Tips',
    description: 'Use strong unique passwords with a password manager, enable two-factor authentication on all accounts, keep software updated, avoid public Wi-Fi for sensitive transactions, regularly monitor financial statements, and always pause before sharing personal information online.',
    color: 'bg-indigo-100 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400',
  },
];

export default function Learn() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-[#F1F5F9] flex items-center">
          <BookOpen className="h-7 w-7 text-primary-600 mr-3" />
          Learn
        </h1>
        <p className="text-gray-600 dark:text-[#64748B] mt-1">
          Educate yourself about online threats and stay protected with these security guides.
        </p>
      </div>

      <div className="grid gap-6">
        {ARTICLES.map((article) => {
          const Icon = article.icon;
          return (
            <div key={article.title} className="card p-4 sm:p-6">
              <div className="flex items-start space-x-3 sm:space-x-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${article.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-[#F1F5F9]">{article.title}</h2>
                  <p className="mt-2 text-sm text-gray-600 dark:text-[#64748B] leading-relaxed">
                    {article.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card p-4 sm:p-6 bg-primary-50 dark:bg-primary-900/10 border border-primary-100 dark:border-primary-800">
        <div className="flex items-start space-x-3">
          <Shield className="h-6 w-6 text-primary-600 flex-shrink-0 mt-0.5" />
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-[#F1F5F9]">Stay Protected with ScamShield AI</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-[#64748B]">
              Use the Investigation page to analyze suspicious URLs, emails, messages, and images with our AI-powered scanner.
              Report scams to help protect the community, and check the Community Map to see active threats in your area.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
