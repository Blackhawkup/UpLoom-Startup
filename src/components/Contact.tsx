import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, Copy, Check, Clock } from 'lucide-react';
import { ContactFormData } from '../types';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { GlideTile } from './animations/GlideTile';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    organization: '',
    projectType: 'Custom Software Development',
    budget: '',
    message: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormData, string>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const projectTypes = [
    'Custom Software Development',
    'Management System (ERP / CRM / Dashboard)',
    'AI Automation & Intelligent Pipelines',
    'Voice Agents & Telephony',
    'Automated Receptionists & Booking',
    'Modern Website & Web Application',
    'Workflow & Process Automation',
    'Email Automation System',
    'Support & Fixes for Existing Solutions',
    'Private or Government Project',
    'Other Technical Requirement',
  ];

  const budgetRanges = [
    'Under ₹1 Lakh',
    '₹1 Lakh – ₹2 Lakhs',
    '₹2 Lakhs – ₹3 Lakhs',
    'Institutional Scope',
    'Flexible / Undetermined',
  ];

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ContactFormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Please provide your full name.';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Please provide your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!formData.projectType) {
      newErrors.projectType = 'Please select a project type.';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Please provide a brief description of your project or requirements.';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Please provide at least 10 characters so we can understand your requirement.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const generateMailtoUrl = () => {
    const subject = encodeURIComponent(
      `[UpLoom Project Inquiry] ${formData.projectType} - ${formData.name}${
        formData.organization ? ` (${formData.organization})` : ''
      }`
    );

    const body = encodeURIComponent(
      `Hello UpLoom Team,\n\n` +
        `I would like to discuss a technology requirement with UpLoom:\n\n` +
        `• Name: ${formData.name}\n` +
        `• Email: ${formData.email}\n` +
        `• Organization: ${formData.organization || 'Not specified'}\n` +
        `• Project Type: ${formData.projectType}\n` +
        `• Estimated Budget: ${formData.budget || 'To be discussed'}\n\n` +
        `Project Summary:\n${formData.message}\n\n` +
        `Looking forward to hearing from you.\n\n` +
        `Best regards,\n${formData.name}`
    );

    return `mailto:official@uploom.co.in?subject=${subject}&body=${body}`;
  };

  const getFormattedEmailText = () => {
    return (
      `To: official@uploom.co.in\n` +
      `Subject: [UpLoom Project Inquiry] ${formData.projectType} - ${formData.name}\n\n` +
      `Name: ${formData.name}\n` +
      `Email: ${formData.email}\n` +
      `Organization: ${formData.organization || 'N/A'}\n` +
      `Project Type: ${formData.projectType}\n` +
      `Budget: ${formData.budget || 'Flexible'}\n\n` +
      `Message:\n${formData.message}`
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Trigger mailto fallback client link
    const mailtoUrl = generateMailtoUrl();
    window.location.href = mailtoUrl;

    setIsSubmitted(true);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getFormattedEmailText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="contact" className="py-24 sm:py-32 bg-white relative border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start lg:items-center">
          {/* Left Column: Contact Information & Direct Channels */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-4">
              <span>Initiate Collaboration</span>
            </div>

            {/* Blurry Glide Section Title */}
            <BlurGlideTitle
              text="Have a problem worth solving?"
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950 leading-tight mb-6"
            />

            <p className="text-base sm:text-lg text-gray-600 leading-relaxed mb-10 text-pretty">
              Whether you need custom software, an operational management system, an AI voice agent,
              an automated receptionist, a high-performance website, automated workflows & email pipelines,
              or dedicated engineering support to fix and improve an existing solution, we'd like to hear from you.
            </p>

            <div className="space-y-6">
              {/* Email */}
              <GlideTile delay={0.1} yOffset={16}>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAFAFB] border border-gray-200/80 hover:border-uploom-400 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-uploom-600 shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-gray-500 block">
                      Direct Email
                    </span>
                    <a
                      href="mailto:official@uploom.co.in"
                      className="text-base font-semibold text-gray-950 hover:text-uploom-700 transition-colors"
                    >
                      official@uploom.co.in
                    </a>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Guaranteed response within 24 business hours.
                    </p>
                  </div>
                </div>
              </GlideTile>

              {/* Telephone */}
              <GlideTile delay={0.2} yOffset={16}>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAFAFB] border border-gray-200/80 hover:border-uploom-400 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-uploom-600 shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-gray-500 block">
                      Telephone
                    </span>
                    <a
                      href="tel:+919878727800"
                      className="text-base font-semibold text-gray-950 hover:text-uploom-700 transition-colors"
                    >
                      +91 9878727800
                    </a>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Direct engineering & business inquiry line.
                    </p>
                  </div>
                </div>
              </GlideTile>

              {/* Address */}
              <GlideTile delay={0.3} yOffset={16}>
                <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAFAFB] border border-gray-200/80">
                  <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-700 shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-gray-500 block">
                      Corporate Office
                    </span>
                    <p className="text-sm font-medium text-gray-900 leading-snug">
                      46 SF, The White House, Sector 57,
                      <br />
                      Gurugram, Haryana 122003, India.
                    </p>
                  </div>
                </div>
              </GlideTile>
            </div>

            {/* Availability Note */}
            <div className="mt-8 flex items-center gap-2.5 text-xs text-gray-500 font-mono">
              <Clock className="w-4 h-4 text-emerald-500" />
              <span>Open for Q1/Q2 2026 enterprise engineering engagements</span>
            </div>
          </div>

          {/* Right Column: Interactive Contact Form */}
          <div className="lg:col-span-7">
            <GlideTile delay={0.25} yOffset={24}>
              <div className="bg-[#FAFAFB] border border-gray-200/90 rounded-3xl p-6 sm:p-10 shadow-card">
                {isSubmitted ? (
                  <div className="text-center py-8">
                    <div className="w-14 h-14 bg-uploom-100 text-uploom-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-950 mb-2">
                      Inquiry Prepared & Ready to Send
                    </h3>
                    <p className="text-sm text-gray-600 max-w-md mx-auto mb-6 leading-relaxed">
                      Your email client should have opened automatically with your inquiry pre-filled.
                      If it didn't, you can copy the inquiry details below and send directly to{' '}
                      <span className="font-semibold text-gray-900">official@uploom.co.in</span>.
                    </p>

                    <div className="p-4 rounded-xl bg-white border border-gray-200 text-left font-mono text-xs text-gray-700 mb-6 max-h-48 overflow-y-auto whitespace-pre-wrap">
                      {getFormattedEmailText()}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-gray-900 text-white hover:bg-gray-800 transition-colors"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Copied to Clipboard' : 'Copy Inquiry Text'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsSubmitted(false)}
                        className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
                      >
                        Edit Submission
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-6">
                    {/* Name & Email Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-xs font-semibold text-gray-900 mb-2">
                          Your Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Sarah Jenkins"
                          className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all ${
                            errors.name ? 'border-rose-400 focus:ring-rose-400' : 'border-gray-200'
                          }`}
                        />
                        {errors.name && (
                          <p className="mt-1.5 text-xs text-rose-500">{errors.name}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-xs font-semibold text-gray-900 mb-2">
                          Email Address <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          id="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="e.g. sarah@company.com"
                          className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all ${
                            errors.email ? 'border-rose-400 focus:ring-rose-400' : 'border-gray-200'
                          }`}
                        />
                        {errors.email && (
                          <p className="mt-1.5 text-xs text-rose-500">{errors.email}</p>
                        )}
                      </div>
                    </div>

                    {/* Organization & Project Type Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="organization" className="block text-xs font-semibold text-gray-900 mb-2">
                          Organization / Company <span className="text-gray-400 font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          id="organization"
                          value={formData.organization}
                          onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                          placeholder="e.g. Acme Corp or Government Entity"
                          className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all"
                        />
                      </div>

                      <div>
                        <label htmlFor="projectType" className="block text-xs font-semibold text-gray-900 mb-2">
                          Project Type <span className="text-rose-500">*</span>
                        </label>
                        <select
                          id="projectType"
                          value={formData.projectType}
                          onChange={(e) => setFormData({ ...formData, projectType: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all"
                        >
                          {projectTypes.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Estimated Budget */}
                    <div>
                      <label htmlFor="budget" className="block text-xs font-semibold text-gray-900 mb-2">
                        Estimated Budget Range <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <select
                        id="budget"
                        value={formData.budget}
                        onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all"
                      >
                        <option value="">Select an approximate scope</option>
                        {budgetRanges.map((range) => (
                          <option key={range} value={range}>
                            {range}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Message */}
                    <div>
                      <label htmlFor="message" className="block text-xs font-semibold text-gray-900 mb-2">
                        Project Details & Objectives <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        id="message"
                        rows={4}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Briefly describe what you are looking to build, optimize, or deploy..."
                        className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-uploom-500 transition-all ${
                          errors.message ? 'border-rose-400 focus:ring-rose-400' : 'border-gray-200'
                        }`}
                      />
                      {errors.message && (
                        <p className="mt-1.5 text-xs text-rose-500">{errors.message}</p>
                      )}
                    </div>

                    {/* Submit Button */}
                    <div>
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 active:scale-[0.99] transition-all shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)] hover:shadow-[0_6px_20px_-2px_rgba(0,209,178,0.5)] cursor-pointer"
                      >
                        <span>Send Project Inquiry</span>
                        <Send className="w-4 h-4" />
                      </button>
                      <p className="text-[11px] text-gray-500 text-center text-balance mt-3 font-mono">
                        Submitting initiates a secure direct email dispatch to official@uploom.co.in. No spam, ever.
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </GlideTile>
          </div>
        </div>
      </div>
    </section>
  );
};
