import React, { useEffect } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';

interface LegalPageProps {
  onBack: () => void;
}

export const PrivacyPolicy: React.FC<LegalPageProps> = ({ onBack }) => {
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
            <Shield className="w-3.5 h-3.5" />
            <span>Legal Documentation</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-950 mb-3">
            Privacy Policy
          </h1>
          <p className="text-sm font-mono text-gray-500">
            Effective Date: January 1, 2026 | Last Updated: November 2026
          </p>
        </div>

        {/* Notice Callout */}
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs sm:text-sm text-amber-900 mb-10 leading-relaxed">
          <strong>Review Notice:</strong> This document outlines the general privacy practices
          governing direct electronic communications with UpLoom. It reflects our initial website
          operational procedures and should be formally reviewed against applicable legal standards
          prior to formalized corporate commercial execution.
        </div>

        {/* Body content */}
        <div className="space-y-8 text-sm sm:text-base text-gray-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              1. Information We Collect
            </h2>
            <p className="mb-3">
              UpLoom collects only the information voluntarily provided by visitors when submitting
              inquiries through our contact forms, direct email communications, or phone consultations.
              This typically includes:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-gray-600">
              <li>Full Name and preferred title</li>
              <li>Corporate or personal email address</li>
              <li>Organization or institutional affiliation (where provided)</li>
              <li>Project category, scope descriptions, and estimated budget parameters</li>
              <li>Any additional technical specifications contained within your inquiry</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              2. Purpose of Information Collection
            </h2>
            <p className="mb-2">We use the submitted information strictly for the following purposes:</p>
            <ul className="list-disc pl-5 space-y-1 text-gray-600">
              <li>Evaluating technical viability and feasibility of requested technology engagements</li>
              <li>Drafting engineering estimates, proposals, and scheduling scoping conversations</li>
              <li>Direct business-to-business communications regarding requested software services</li>
              <li>Internal record-keeping for ongoing client and potential partner correspondence</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              3. How Inquiries are Handled
            </h2>
            <p>
              Inquiries initiated through this website are transmitted directly to our engineering
              and leadership mailbox at <strong>official@uploom.co.in</strong>. They are accessed solely
              by authorized engineering and business personnel evaluated under strict confidentiality
              standards. We do not sell, rent, monetize, or broker personal information to any third parties.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              4. Data Retention
            </h2>
            <p>
              Inquiry correspondence and associated technical details are retained only for the duration
              necessary to fulfill the commercial or engineering dialogue initiated by the user, or as
              required by applicable statutory record-keeping guidelines. If you wish to have your contact
              details purged from our communication records, you may notify us at any time.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              5. Third-Party Services
            </h2>
            <p>
              This website is hosted on modern static distribution infrastructure and may utilize
              standard infrastructure telemetry (such as standard web server access logs, network routing,
              and DNS resolution). We do not deploy third-party advertising cookies or cross-site tracking
              beacons. Any third-party tools linked on this website (such as Google Colab or external demo
              repositories) are governed by their respective privacy policies.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              6. Security Practices
            </h2>
            <p>
              We implement standard administrative, technical, and physical safeguards designed to
              protect transmitted inquiry data against unauthorized alteration, disclosure, or loss.
              However, no method of transmission over the public internet can be guaranteed as 100%
              impervious, and users are encouraged not to transmit confidential production credentials
              or proprietary source code via public contact forms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-950 mb-3">
              7. Your Rights & Contact Information
            </h2>
            <p className="mb-4">
              You retain the right to inquire about what personal information UpLoom retains regarding
              your correspondence, request rectifications, or request the deletion of your inquiry data.
              For all privacy inquiries, please contact:
            </p>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 font-mono text-xs sm:text-sm text-gray-800 space-y-1">
              <p className="font-bold text-gray-950">UpLoom — Data Governance</p>
              <p>Email: official@uploom.co.in</p>
              <p>Phone: +91 9582608000</p>
              <p>Address: 46 SF, The White House, Sector 57, Gurugram, Haryana 122003, India</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
