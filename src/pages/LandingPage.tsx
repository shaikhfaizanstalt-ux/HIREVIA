import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  ShieldCheck,
  Users,
  Workflow,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';

const learningFeatures = [
  {
    icon: BookOpenCheck,
    title: 'Interview question library',
    description: 'Practise technical, HR, aptitude and programming questions with clear explanations and suggested answers.',
    detail: 'Four focused categories',
  },
  {
    icon: ClipboardList,
    title: 'Structured practice',
    description: 'Search by topic, choose a difficulty level, reveal answers when ready and mark questions you have reviewed.',
    detail: 'Learn at your own pace',
  },
  {
    icon: Workflow,
    title: 'Progress that stays yours',
    description: 'Keep track of reviewed questions and bookmarks in your student account, so your preparation has continuity.',
    detail: 'Account-linked progress',
  },
];

const steps = [
  {
    number: '01',
    title: 'Create your student account',
    description: 'Set up your profile with your education, skills and career interests. Keep your information accurate and current.',
  },
  {
    number: '02',
    title: 'Choose what to practise',
    description: 'Explore technical, HR, aptitude and programming topics. Search for a question or filter by difficulty.',
  },
  {
    number: '03',
    title: 'Practise before revealing',
    description: 'Think through each question first. Reveal the suggested answer, read the explanation and mark it reviewed.',
  },
  {
    number: '04',
    title: 'Track your preparation',
    description: 'Use your progress and bookmarks to identify what you have covered and what you want to revisit.',
  },
];

const supportingWorkspaces = [
  {
    icon: BriefcaseBusiness,
    title: 'Recruiters',
    description: 'Manage an organisation profile, publish opportunities and review applications from a dedicated workspace.',
  },
  {
    icon: Building2,
    title: 'College placement teams',
    description: 'Coordinate placement information and keep institution-related activity organised in one place.',
  },
  {
    icon: ShieldCheck,
    title: 'Platform administration',
    description: 'Review organisation verification and job submissions through role-restricted administrative tools.',
  },
];

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = () => setMobileMenuOpen(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileMenuOpen]);

  return (
    <div id="home" className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <header className="sticky top-0 z-40 border-b backdrop-blur-md" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" onClick={closeMenu} className="focus-visible:outline-2 rounded"><BrandLogo /></Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            <a href="#preparation" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">Preparation tools</a>
            <a href="#how-it-works" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">How it works</a>
            <a href="#workspaces" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">For organisations</a>
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="px-3.5 py-2 rounded-lg text-sm font-medium">Log in</Link>
            <Link to="/register" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create account</Link>
          </div>
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="hirevia-public-mobile-menu" className="p-2 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div id="hirevia-public-mobile-menu" className="md:hidden border-t px-4 py-4 space-y-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
            <div className="flex flex-col gap-3 text-sm">
              <a href="#preparation" onClick={closeMenu}>Preparation tools</a>
              <a href="#how-it-works" onClick={closeMenu}>How it works</a>
              <a href="#workspaces" onClick={closeMenu}>For organisations</a>
            </div>
            <div className="pt-3 border-t flex gap-3" style={{ borderColor: 'var(--border-color)' }}>
              <Link to="/login" onClick={closeMenu} className="flex-1 text-center py-2.5 rounded-lg border text-sm" style={{ borderColor: 'var(--border-color)' }}>Log in</Link>
              <Link to="/register" onClick={closeMenu} className="flex-1 text-center py-2.5 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create account</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true" style={{ background: 'radial-gradient(ellipse at 78% 34%, color-mix(in srgb, var(--accent-primary) 18%, transparent), transparent 43%), radial-gradient(ellipse at 8% 0%, color-mix(in srgb, var(--accent-secondary) 12%, transparent), transparent 36%)' }} />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-[1.08fr_0.92fr] gap-12 lg:gap-16 items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold mb-6" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--accent-primary)' }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent-primary)' }} />
                Your interview preparation workspace
              </div>
              <h1 className="headline-balance font-extrabold tracking-tight leading-[1.04]" style={{ fontSize: 'clamp(2.8rem, 6vw, 5.1rem)' }}>
                Prepare with purpose.<br />
                <span style={{ color: 'var(--accent-primary)' }}>Show up with confidence.</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
                HireVia helps students prepare for interviews through focused question practice, clear explanations, saved questions and progress tracking — with career opportunities and campus workflows connected when they are needed.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className="inline-flex items-center gap-2 rounded-lg px-6 py-3.5 text-sm font-semibold transition-transform hover:-translate-y-0.5" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)', boxShadow: '0 10px 24px color-mix(in srgb, var(--accent-primary) 22%, transparent)' }}>
                  Start preparing <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#preparation" className="inline-flex items-center gap-2 rounded-lg border px-6 py-3.5 text-sm font-semibold" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                  Explore the tools
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} /> Personal account-based progress</span>
                <span className="inline-flex items-center gap-2"><BookOpenCheck className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} /> Four practice categories</span>
              </div>
            </div>

            <div className="relative max-w-xl w-full mx-auto lg:ml-auto">
              <div className="absolute -inset-5 rounded-[2rem] blur-2xl opacity-60" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent-primary) 22%, transparent), transparent 65%)' }} />
              <div className="relative rounded-3xl border p-5 sm:p-7" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                <div className="flex items-center justify-between gap-4 mb-7">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--text-secondary)' }}>A practical learning loop</p>
                    <h2 className="text-xl font-bold mt-1">Learn. Practise. Review.</h2>
                  </div>
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--accent-primary) 13%, var(--bg-card))', color: 'var(--accent-primary)' }}>
                    <GraduationCap className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-3">
                  {[
                    { icon: ClipboardList, title: 'Choose a question', subtitle: 'Find a topic and difficulty that fits your goal.' },
                    { icon: BookOpenCheck, title: 'Think before you reveal', subtitle: 'Practise recalling the answer in your own words.' },
                    { icon: CheckCircle2, title: 'Save your progress', subtitle: 'Bookmark useful questions and mark topics reviewed.' },
                  ].map(({ icon: Icon, title, subtitle }, index) => (
                    <div key={title} className="rounded-2xl border p-4 flex items-center gap-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                      <div className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--accent-primary) 13%, var(--bg-card))', color: 'var(--accent-primary)' }}><Icon className="w-5 h-5" /></div>
                      <div className="min-w-0 flex-1"><p className="font-bold text-sm">{title}</p><p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p></div>
                      <span className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>0{index + 1}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl px-4 py-3 flex items-start gap-3" style={{ backgroundColor: 'color-mix(in srgb, var(--accent-primary) 8%, var(--bg-card))' }}>
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Suggested answers are study references. Your own interview responses should reflect your real experience and understanding.</p>
                </div>
              </div>
              <div className="absolute -z-10 -bottom-7 -right-5 w-28 h-28 rounded-full border" style={{ borderColor: 'var(--border-color)' }} />
            </div>
          </div>
        </section>

        <section id="preparation" className="border-y py-16 lg:py-20" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Built for deliberate practice</p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">Tools that make preparation easier to organise</h2>
              <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>A focused study space for the work that happens before an interview — not just another list of job openings.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {learningFeatures.map(({ icon: Icon, title, description, detail }) => (
                <article key={title} className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'color-mix(in srgb, var(--accent-primary) 13%, var(--bg-card))', color: 'var(--accent-primary)' }}><Icon className="w-5 h-5" /></div>
                  <h3 className="text-base font-bold mt-4">{title}</h3>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{description}</p>
                  <p className="text-xs font-semibold mt-5" style={{ color: 'var(--accent-primary)' }}>{detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>A simple routine</p>
            <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">Turn preparation into a repeatable habit</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step) => (
              <article key={step.number} className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                <span className="font-mono text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>{step.number}</span>
                <h3 className="text-base font-bold mt-3">{step.title}</h3>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="workspaces" className="border-y py-16 lg:py-20" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Connected career workflows</p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">More than preparation, when you need it</h2>
              <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>HireVia also includes separate workspaces for organisations and placement teams. These support the student journey without taking focus away from interview readiness.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {supportingWorkspaces.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                  <Icon className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-base font-bold mt-4">{title}</h3>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 lg:py-20 text-center">
          <Users className="w-8 h-8 mx-auto" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-4">Make your next interview count</h2>
          <p className="text-sm sm:text-base max-w-2xl mx-auto mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Build your student profile, practise consistently and keep your preparation organised in one place.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg px-6 py-3.5 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create your account <ArrowRight className="w-4 h-4" /></Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border px-6 py-3.5 text-sm font-semibold" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>I already have an account</Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-6" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <BrandLogo size="sm" />
          <p>© {new Date().getFullYear()} HireVia. Career preparation, built around real progress.</p>
          <div className="flex items-center gap-4"><Link to="/login" className="hover:underline">Log in</Link><Link to="/register" className="hover:underline">Register</Link></div>
        </div>
      </footer>
    </div>
  );
};
