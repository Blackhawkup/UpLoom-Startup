import React, { useEffect } from 'react';
import { ArrowLeft, FileText } from 'lucide-react';

interface LegalPageProps {
  onBack: () => void;
}

export const TermsOfService: React.FC<LegalPageProps> = ({ onBack }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <div className="min-h-screen bg-white text-gray-900 pt-28 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-uploom-700 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Homepage</span>
        </button>

        {/* Header */}
        <div className="pb-8 border-b border-gray-200 mb-10">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-3">
            <FileText className="w-3.5 h-3.5" />
            <span>Legal Documentation</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-950 mb-3">
            Terms of Service
          </h1>
          <p className="text-sm font-mono text-gray-500">
            Effective Date: January 1, 2026 | Last Updated: November 2026
          </p>
        </div>

        {/* Notice Callout */}
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs sm:text-sm text-amber-900 mb-10 leading-relaxed">
          <strong>Review Notice:</strong> These Terms of Service set forth the preliminary conditions
          governing the use of the UpLoom digital web presence. Formal software engineering contracts,
          Service Level Agreements (SLAs), Statements of Work (SOWs), and non-disclosure obligations
          are negotiated independently for each client engagement.
        </div>

        {/* Body content */}
        <div className="space-y-8 text-sm sm:text-base text-gray-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              1. Acceptance & Website Usage
            </h2>
            <p>
              By accessing and navigating this website, you acknowledge that you have read, understood,
              and agree to be bound by these Terms of Service. You agree to use this site strictly for
              lawful informational and business inquiry purposes and will not engage in any activity
              that disrupts, degrades, or circumvents the security infrastructure of UpLoom.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              2. Intellectual Property Rights
            </h2>
            <p>
              All proprietary brand identifiers, logos, designs, typography compositions, code samples,
              architecture graphics, and descriptive materials featured on this website are the intellectual
              property of UpLoom, unless otherwise stated (such as open-source references or third-party
              trademarks cited descriptively). You may not reproduce, redistribute, or mirror this content
              without prior written authorization.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              3. Project Inquiries & Communications
            </h2>
            <p>
              Submitting a project inquiry or contact request through this website does not constitute
              a binding contractual agreement or create an attorney-client, agency, or employment
              relationship. An official contractual relationship is established only upon the formal
              bilateral execution of a Master Services Agreement (MSA) or Statement of Work (SOW).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              4. Scope of Technology Services
            </h2>
            <p>
              Descriptions of capabilities — including custom software development, AI automation,
              systems enhancement, deployment infrastructure, and public/private sector solutions —
              are presented as representative illustrations of engineering capabilities. Specific
              milestones, technical deliverables, architectural warranties, and pricing schedules
              are defined exclusively in dedicated engagement documentation.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              5. Third-Party Services & External Links
            </h2>
            <p>
              This website may contain hyperlinks to external resources, research papers, video demos,
              or technical repositories hosted on third-party services (such as Google Drive, Google Colab,
              or external certification portals). UpLoom does not operate, control, or endorse these
              external hosts and accepts no responsibility for their availability, uptime, or privacy standards.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              6. Limitation of Liability
            </h2>
            <p>
              This website and its contents are provided on an "as-is" and "as-available" basis without
              warranties of any kind, whether express or implied. In no event shall UpLoom or its engineers
              be liable for any indirect, incidental, special, consequential, or punitive damages arising
              from your access to or reliance on any technical materials presented on this informational website.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              7. Inquiries & Contact Information
            </h2>
            <p className="mb-4">
              If you have any questions or require clarification regarding these terms, please contact our
              engineering and corporate office:
            </p>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 font-mono text-xs sm:text-sm text-gray-800 space-y-1">
              <p className="font-bold text-gray-950">UpLoom Legal & Operations</p>
              <p>Email: official@uploom.co.in</p>
              <p>Phone: +91 9878727800</p>
              <p>Address: 46 SF, The White House, Sector 57, Gurugram, Haryana 122003, India</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
