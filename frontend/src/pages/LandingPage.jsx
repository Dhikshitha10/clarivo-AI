import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Eye,
  FileCheck2,
  Fingerprint,
  Layers,
  Lock,
  Mail,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AbstractTrustVisual from '../components/AbstractTrustVisual';

const CORE_FEATURES = [
  {
    icon: FileCheck2,
    title: 'Evidence-First Verification',
    description:
      'Analyze documents, claims, and digital artifacts through structured verification pipelines built for clarity.',
    accent: 'text-clarivo-cyan',
  },
  {
    icon: ShieldAlert,
    title: 'Suspicious Signal Detection',
    description:
      'Surface inconsistencies, metadata anomalies, and deceptive patterns before they impact critical decisions.',
    accent: 'text-clarivo-violet',
  },
  {
    icon: Eye,
    title: 'Transparent Trust Reports',
    description:
      'Every assessment is structured around explainable findings so teams can audit why a signal was flagged.',
    accent: 'text-clarivo-cyan',
  },
  {
    icon: Layers,
    title: 'Unified Audit Workspace',
    description:
      'Manage submissions, review verification history, and organize trust reports from a single focused console.',
    accent: 'text-clarivo-violet',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit Digital Evidence',
    description:
      'Provide the claim, file, or interaction record you need evaluated inside a secure workspace.',
  },
  {
    step: '02',
    title: 'Structured AI Inspection',
    description:
      'CLARIVO inspects linguistic cues, structural integrity, and contextual consistency across signals.',
  },
  {
    step: '03',
    title: 'Transparent Trust Report',
    description:
      'Receive a clear, auditable breakdown highlighting verified indicators and areas requiring human review.',
  },
];

const WHY_CHOOSE = [
  {
    icon: Sparkles,
    title: 'Explainable by Design',
    description:
      'No opaque black-box verdicts. Findings are structured for human comprehension and accountability.',
  },
  {
    icon: Cpu,
    title: 'Scalable Architecture',
    description:
      'Built on a modular React, Express, and MongoDB foundation ready for enterprise verification workflows.',
  },
  {
    icon: Fingerprint,
    title: 'Consistent Integrity',
    description:
      'Standardized verification records ensure repeatable reviews across analysts and organizations.',
  },
];

const LandingPage = () => {
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-clarivo-bg text-clarivo-text">
      <Navbar />

      <main>
        {/* Hero Section */}
        <section
          id="home"
          className="relative overflow-hidden border-b border-clarivo-border/70 py-16 sm:py-24 lg:py-28"
        >
          <div
            className="pointer-events-none absolute top-0 left-1/3 h-80 w-80 rounded-full bg-clarivo-royal/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-clarivo-cyan/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-clarivo-border bg-clarivo-surface/90 px-3.5 py-1.5 text-xs font-medium text-clarivo-cyan">
                <span className="h-1.5 w-1.5 rounded-full bg-clarivo-cyan" />
                CLARIVO &middot; Trust through Transparency
              </div>

              <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.12] tracking-tight text-clarivo-text sm:text-5xl lg:text-6xl">
                Trust Begins With Verification.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-clarivo-muted sm:text-lg">
                An intelligent digital trust platform designed to analyze
                evidence, identify suspicious information and bring transparency
                to digital interactions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/register" className="btn-primary px-6 py-3 text-sm">
                  Start Verification
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#features"
                  className="btn-secondary px-6 py-3 text-sm"
                >
                  Explore Platform
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-clarivo-border/70 pt-6 text-xs text-clarivo-muted">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-clarivo-violet" />
                  <span>Zero-Trust Architecture</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-clarivo-cyan" />
                  <span>Privacy-First Handling</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AbstractTrustVisual />
            </div>
          </div>
        </section>

        {/* 1. About Clarivo */}
        <section
          id="about"
          className="border-b border-clarivo-border/70 bg-clarivo-surface/35 py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-cyan">
                  About Clarivo
                </p>
                <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text sm:text-4xl">
                  Built for Clarity in an Era of Synthetic Noise.
                </h2>
              </div>
              <div className="lg:col-span-7">
                <div className="glass-card p-6 sm:p-8">
                  <p className="text-sm leading-relaxed text-clarivo-muted sm:text-base">
                    Digital interactions increasingly rely on unverified claims,
                    altered media, and opaque communications. CLARIVO
                    provides a disciplined verification environment where
                    evidence is examined systematically, suspicious anomalies
                    are surfaced clearly, and every conclusion is backed by
                    transparent reasoning.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Core Features */}
        <section id="features" className="border-b border-clarivo-border/70 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-violet">
                Core Features
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text sm:text-4xl">
                Precision Tools for Digital Trust
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-clarivo-muted sm:text-base">
                Designed to support analysts, organizations, and everyday users
                with verifiable, human-readable evidence inspection.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="glass-card neon-border-hover p-6"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-clarivo-darkPurple/70 border border-clarivo-border">
                      <Icon className={`h-5 w-5 ${feature.accent}`} />
                    </div>
                    <h3 className="mt-5 text-base font-semibold text-clarivo-text">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-clarivo-muted">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. How Clarivo Works */}
        <section
          id="how-it-works"
          className="border-b border-clarivo-border/70 bg-clarivo-surface/35 py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-cyan">
                How Clarivo Works
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text sm:text-4xl">
                A Transparent Three-Stage Flow
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="glass-card relative p-6 sm:p-7"
                >
                  <span className="font-serif text-3xl font-semibold text-clarivo-cyan/90">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-clarivo-text">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-clarivo-muted">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Why Choose Clarivo */}
        <section className="border-b border-clarivo-border/70 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-violet">
                Why Choose Clarivo
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text sm:text-4xl">
                Engineered for Real-World Accountability
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {WHY_CHOOSE.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="glass-card neon-border-hover p-6"
                  >
                    <Icon className="h-5 w-5 text-clarivo-cyan" />
                    <h3 className="mt-4 text-base font-semibold text-clarivo-text">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-clarivo-muted">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Security & Privacy */}
        <section className="border-b border-clarivo-border/70 bg-clarivo-surface/35 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="glass-card p-8 sm:p-10 border-clarivo-border">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-cyan">
                    Security &amp; Privacy
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text">
                    Protected Evidence Handling by Default
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-clarivo-muted sm:text-base">
                    CLARIVO is architected with strict separation between
                    client presentation, API orchestration, and database
                    storage. Environment-isolated configuration ensures no
                    credentials or sensitive keys are exposed.
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <ul className="space-y-3 text-sm text-clarivo-text">
                    <li className="flex items-center gap-3 rounded-xl bg-clarivo-bg/80 px-4 py-3 border border-clarivo-border">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-clarivo-cyan" />
                      <span>Strict environment-variable secret isolation</span>
                    </li>
                    <li className="flex items-center gap-3 rounded-xl bg-clarivo-bg/80 px-4 py-3 border border-clarivo-border">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-clarivo-violet" />
                      <span>Helmet security headers &amp; scoped CORS policy</span>
                    </li>
                    <li className="flex items-center gap-3 rounded-xl bg-clarivo-bg/80 px-4 py-3 border border-clarivo-border">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-clarivo-cyan" />
                      <span>Auditable verification history foundation</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Contact Section */}
        <section id="contact" className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clarivo-violet">
                  Contact
                </p>
                <h2 className="mt-3 font-serif text-3xl font-semibold text-clarivo-text sm:text-4xl">
                  Connect With the CLARIVO Team
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-clarivo-muted sm:text-base">
                  Have questions about our verification architecture or
                  upcoming enterprise integrations? Reach out to our team.
                </p>
                <div className="mt-6 flex items-center gap-3 text-sm text-clarivo-muted">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-clarivo-surface border border-clarivo-border">
                    <Mail className="h-4 w-4 text-clarivo-cyan" />
                  </div>
                  <span>contact@clarivo.ai</span>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="glass-card p-6 sm:p-8">
                  {contactSubmitted ? (
                    <div className="py-6 text-center">
                      <CheckCircle2 className="mx-auto h-10 w-10 text-clarivo-cyan" />
                      <h3 className="mt-4 text-lg font-semibold text-clarivo-text">
                        Inquiry Recorded Locally
                      </h3>
                      <p className="mt-2 text-sm text-clarivo-muted">
                        Thank you, {contactForm.name || 'visitor'}. Messaging
                        delivery will be connected in the upcoming backend
                        communications module.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setContactSubmitted(false);
                          setContactForm({ name: '', email: '', message: '' });
                        }}
                        className="btn-secondary mt-6"
                      >
                        Send Another Note
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="contact-name"
                            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
                          >
                            Full Name
                          </label>
                          <input
                            id="contact-name"
                            name="name"
                            type="text"
                            required
                            value={contactForm.name}
                            onChange={handleContactChange}
                            placeholder="Your name"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="contact-email"
                            className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
                          >
                            Email Address
                          </label>
                          <input
                            id="contact-email"
                            name="email"
                            type="email"
                            required
                            value={contactForm.email}
                            onChange={handleContactChange}
                            placeholder="you@domain.com"
                            className="input-field"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="contact-message"
                          className="mb-2 block text-xs font-semibold uppercase tracking-wider text-clarivo-muted"
                        >
                          Message
                        </label>
                        <textarea
                          id="contact-message"
                          name="message"
                          rows={4}
                          required
                          value={contactForm.message}
                          onChange={handleContactChange}
                          placeholder="Tell us about your verification needs..."
                          className="input-field resize-none"
                        />
                      </div>
                      <button type="submit" className="btn-primary">
                        Send Message
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default LandingPage;
