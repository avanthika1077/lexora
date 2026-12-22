import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileDiff,
  FileSearch,
  GitBranch,
  MessageSquareText,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onTryDemo: () => void;
  demoLoading: boolean;
}

const FEATURES = [
  {
    num: '01',
    icon: CalendarClock,
    title: 'Deadline Radar',
    description:
      'Extracts rent due dates, notice windows, renewal triggers, lock-in periods, and deposit timelines into a visual calendar.',
  },
  {
    num: '02',
    icon: AlertTriangle,
    title: 'Risk Heatmap',
    description:
      'Separates clauses into High, Medium, and Low apparent risk with plain-language explanations and exact source quotations.',
  },
  {
    num: '03',
    icon: GitBranch,
    title: 'What-If Simulator',
    description:
      'Ask real tenant scenarios like late rent or early exit and receive a cited flowchart tracing contract conditions.',
  },
  {
    num: '04',
    icon: FileSearch,
    title: 'Missing Clause Detector',
    description:
      'Checks your agreement against a practical 10-point rental checklist to surface missing or unclear terms before signing.',
  },
  {
    num: '05',
    icon: Scale,
    title: 'Fairness Check',
    description:
      'Flags potentially one-sided notice periods, unannounced entry rights, and broad deductions with questions to ask.',
  },
  {
    num: '06',
    icon: FileDiff,
    title: 'Version Diff',
    description:
      'Compares an original draft against a revised agreement side by side, highlighting rent, deposit, and penalty changes.',
  },
  {
    num: '07',
    icon: MessageSquareText,
    title: 'Negotiation Helper',
    description:
      'Turns confusing terms into calm discussion questions and draft alternative wording you can share with your landlord.',
  },
  {
    num: '08',
    icon: ShieldCheck,
    title: 'Trust Meter',
    description:
      'Grounds every finding directly in your document—showing whether claims are supported, partially supported, or not found.',
  },
];

const STEPS = [
  {
    number: '1',
    title: 'Create an account',
    detail: 'Sign up privately in seconds or explore immediately with the sample demo account.',
  },
  {
    number: '2',
    title: 'Upload rental agreement',
    detail: 'Drop a PDF, DOCX, TXT file, or scanned lease photo and pick English, Hindi, or Telugu.',
  },
  {
    number: '3',
    title: 'AI extracts and analyzes clauses',
    detail: 'ClauseClear parses text with OCR where needed, isolates clauses, and cites page numbers.',
  },
  {
    number: '4',
    title: 'Review risks and deadlines',
    detail: 'Explore the heatmap, test What-If scenarios, check fairness, and save calendar reminders.',
  },
  {
    number: '5',
    title: 'Download your report',
    detail: 'Export a structured PDF summary covering risks, dates, checklists, and negotiation drafts.',
  },
];

type LegalModalType = 'about' | 'contact' | 'privacy' | 'terms' | null;

export function LandingPage({
  onNavigateAuth,
  onTryDemo,
  demoLoading,
}: LandingPageProps) {
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-[#F8FAFC] text-[#0F1D3A]">
      {/* Clean 3-zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="text-lg font-display font-bold tracking-tight text-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            ClauseClear
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#home"
              className="hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#features"
              className="hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#about"
              className="hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#6D28D9] mb-4">
              Understand Before You Sign.
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[#0F1D3A] leading-[1.08] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)', textWrap: 'balance' }}
            >
              Don&apos;t Sign What You Don&apos;t Understand.
            </h1>
            <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              Upload your rental agreement and let AI identify hidden risks,
              deadlines, penalties and confusing legal terms in seconds — with
              exact quotes and page citations in English, Hindi, or Telugu.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateAuth('signup')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Analyze My Agreement
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center px-5 py-3 text-sm font-semibold text-[#0F1D3A] bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors whitespace-nowrap"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>PDF, DOCX, TXT &amp; Scanned Images</span>
              <span aria-hidden="true">·</span>
              <span>Grounded Source Citations</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onTryDemo}
                disabled={demoLoading}
                className="text-[#6D28D9] font-medium hover:underline cursor-pointer disabled:opacity-60"
              >
                {demoLoading ? 'Opening demo...' : 'Try live demo account'}
              </button>
            </div>
          </div>

          {/* Right Column: Editorial visual + crisp preview overlay card */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white flex-1 min-h-[300px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_lease_review_1797932042482.jpg"
                  alt="Printed rental agreement folder resting beside a navy notebook on a sunlit oak desk"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0F1D3A] to-[#233B6E] flex items-center justify-center p-10">
                  <p className="text-white/80 font-display text-lg">
                    ClauseClear Agreement Workspace
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091224]/90 via-[#091224]/60 to-transparent p-5 sm:p-6">
                <p className="text-xs font-medium text-purple-200 mb-1">
                  Sample Analysis Preview · Meridian Heights Apt 4B
                </p>
                <p className="text-sm sm:text-base font-medium text-white">
                  &ldquo;Landlord may terminate with 15 days notice; Tenant faces 60 days notice and full deposit forfeiture during lock-in.&rdquo;
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200 tabular-nums">
                  <span>4 High-Risk Clauses</span>
                  <span aria-hidden="true">·</span>
                  <span>3 Medium Risk</span>
                  <span aria-hidden="true">·</span>
                  <span>Page 2 Cited</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column sample dashboard preview strip */}
        <div className="mt-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0F1D3A]">
                Sample Agreement Analysis Dashboard
              </h2>
              <p className="text-xs text-slate-500">
                Meridian Heights Residential Lease · 3 pages · Analyzed in English
              </p>
            </div>
            <button
              type="button"
              onClick={onTryDemo}
              disabled={demoLoading}
              className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Open interactive workspace
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1">Monthly Rent</p>
              <p className="text-xl font-display font-bold text-[#0F1D3A] tabular-nums">
                INR 38,000
              </p>
              <p className="text-xs text-slate-500 mt-1">Due 5th · No grace period</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1">Security Deposit</p>
              <p className="text-xl font-display font-bold text-[#0F1D3A] tabular-nums">
                INR 1,52,000
              </p>
              <p className="text-xs text-red-700 mt-1">No refund deadline found</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1">High-Risk Clauses</p>
              <p className="text-xl font-display font-bold text-red-700 tabular-nums">
                4 Flagged
              </p>
              <p className="text-xs text-slate-500 mt-1">Entry, repair &amp; lock-in terms</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1">Checklist Gaps</p>
              <p className="text-xl font-display font-bold text-[#6D28D9] tabular-nums">
                1 Missing · 3 Unclear
              </p>
              <p className="text-xs text-slate-500 mt-1">Dispute resolution omitted</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white border-y border-slate-200 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#6D28D9] mb-2">Core Capabilities</p>
            <h2
              className="font-display font-bold text-[#0F1D3A] tracking-tight mb-3"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
            >
              Eight focused tools for reading every lease line clearly
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Every insight is tied back to an exact clause quote and page number—never
              guesses or hidden scores.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.num}
                  className="pt-5 border-t border-slate-200 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-9 h-9 rounded-lg bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {feat.num}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0F1D3A] mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#6D28D9] mb-2">How It Works</p>
            <h2
              className="font-display font-bold text-[#0F1D3A] tracking-tight mb-4"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', textWrap: 'balance' }}
            >
              From raw PDF to clear checklist in five steps
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
              Upload digital agreements or photographed pages. ClauseClear runs text
              extraction and OCR securely on the server before structuring every date,
              clause, and question in your chosen language.
            </p>
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer"
            >
              Start Analyzing Now
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-xl overflow-hidden">
            {STEPS.map((step) => (
              <div key={step.number} className="p-5 sm:p-6 flex items-start gap-5">
                <span className="font-mono text-sm font-semibold text-[#6D28D9] tabular-nums w-6 shrink-0 pt-0.5">
                  0{step.number}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[#0F1D3A] mb-1">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About / Trust Principles */}
      <section id="about" className="bg-[#0F1D3A] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-purple-300 mb-2">About ClauseClear</p>
            <h2
              className="font-display font-bold tracking-tight mb-4"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', textWrap: 'balance' }}
            >
              Built for transparency, grounded quotes, and informed conversations
            </h2>
            <p className="text-slate-300 text-base leading-relaxed max-w-2xl">
              Tenants often sign dense multi-page leases under time pressure. ClauseClear
              translates legal wording into plain English, Hindi, or Telugu while
              explicitly flagging what is supported by the document versus what is missing.
              Uploaded text is treated strictly as untrusted data, and API keys stay
              exclusively on the server.
            </p>
          </div>
          <div className="lg:col-span-5 space-y-4">
            {[
              'No fabricated dates, names, amounts, or clauses',
              'Informational assistance — never replaces legal counsel',
              'Draft negotiation suggestions clearly marked for discussion',
            ].map((point) => (
              <div key={point} className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
                <p className="text-sm text-slate-200 leading-relaxed">{point}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-[#0F1D3A]">ClauseClear</p>
            <p className="text-xs text-slate-500 mt-1">
              Understand Before You Sign. · Informational rental agreement analysis only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button
              type="button"
              onClick={() => setLegalModal('about')}
              className="hover:text-[#0F1D3A] cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('contact')}
              className="hover:text-[#0F1D3A] cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-[#0F1D3A] cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-[#0F1D3A] cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-[#091224]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-bold text-[#0F1D3A] capitalize">
                {legalModal === 'privacy'
                  ? 'Privacy Policy'
                  : legalModal === 'terms'
                    ? 'Terms of Use'
                    : legalModal}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3">
              {legalModal === 'about' && (
                <p>
                  ClauseClear helps tenants understand residential rental agreements before
                  signing by identifying deadlines, risk clauses, missing checklist items,
                  and discussion drafts with verbatim source citations.
                </p>
              )}
              {legalModal === 'contact' && (
                <p>
                  For questions or feedback regarding ClauseClear, reach out via
                  support@clauseclear.app. Please avoid emailing unredacted sensitive ID
                  numbers or signed legal originals.
                </p>
              )}
              {legalModal === 'privacy' && (
                <>
                  <p>
                    Documents you upload are tied exclusively to your account ID and
                    processed server-side with private API credentials. Uploaded text is
                    sent strictly for the requested analysis without retaining server-side
                    AI interaction logs.
                  </p>
                  <p>
                    You can delete any uploaded agreement or your entire account at any
                    time from My Documents or Settings.
                  </p>
                </>
              )}
              {legalModal === 'terms' && (
                <>
                  <p>
                    ClauseClear provides informational assistance only and does not offer
                    legal advice, representation, or binding legal opinions. Always verify
                    clauses with a qualified legal professional in your jurisdiction.
                  </p>
                  <p>
                    Negotiation wording generated by ClauseClear is a discussion draft
                    intended to help frame questions with landlords or property managers.
                  </p>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 text-sm font-medium bg-[#0F1D3A] text-white rounded-lg hover:bg-[#172A52] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
