import React, { useState } from 'react';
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

const audiences = [
  {
    icon: GraduationCap,
    title: 'Students',
    description: 'Create a career profile, explore relevant openings, complete skill assessments, and follow the progress of your applications.',
    points: ['Build and maintain your profile', 'Discover and apply for opportunities', 'Prepare with structured assessments'],
  },
  {
    icon: BriefcaseBusiness,
    title: 'Recruiters',
    description: 'Represent your organisation, publish opportunities, review applicants, and manage the hiring process from one workspace.',
    points: ['Register your company once', 'Create and manage job listings', 'Review applicants and update stages'],
  },
  {
    icon: Building2,
    title: 'College placement cells',
    description: 'Keep student and employer activity organised and coordinate placement-related work through a dedicated college workspace.',
    points: ['Maintain college information', 'Coordinate placement activities', 'Follow student and drive information'],
  },
];

const steps = [
  {
    number: '01',
    title: 'Create an account',
    description: 'Choose the account type that matches your role: student, recruiter, or college. Complete the information requested during registration.',
  },
  {
    number: '02',
    title: 'Set up your workspace',
    description: 'Students complete their profiles, recruiters connect to their organisation, and college representatives provide their institution details.',
  },
  {
    number: '03',
    title: 'Use the relevant tools',
    description: 'Students explore jobs and assessments. Recruiters manage openings and applicants. College teams coordinate placement information.',
  },
  {
    number: '04',
    title: 'Keep progress in one place',
    description: 'As real users add information and take actions, their permitted dashboards show the records and updates associated with their accounts.',
  },
];

const principles = [
  {
    icon: ShieldCheck,
    title: 'Verified information matters',
    description: 'Company and college verification is handled through the platform’s administrative process. A registered organisation is not automatically a verified partner.',
  },
  {
    icon: Workflow,
    title: 'Role-based access',
    description: 'Students, recruiters, college representatives, and platform administrators have separate workspaces and permissions.',
  },
  {
    icon: ClipboardList,
    title: 'Records, not made-up numbers',
    description: 'HireVia does not publish invented user counts, partner totals, placement rates, or testimonials. Information should come from actual platform activity.',
  },
];

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div id="home" className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <header className="sticky top-0 z-40 border-b backdrop-blur-md" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" onClick={closeMenu} className="focus-visible:outline-2 rounded"><BrandLogo /></Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            <a href="#how-it-works" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">How it works</a>
            <a href="#for-whom" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">Who it's for</a>
            <a href="#principles" style={{ color: 'var(--text-secondary)' }} className="hover:underline underline-offset-4">Our approach</a>
          </nav>
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="px-3.5 py-2 rounded-lg text-sm font-medium">Log in</Link>
            <Link to="/register" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create account</Link>
          </div>
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Toggle menu" className="p-2 rounded-lg border" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t px-4 py-4 space-y-3" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
            <div className="flex flex-col gap-3 text-sm">
              <a href="#how-it-works" onClick={closeMenu}>How it works</a>
              <a href="#for-whom" onClick={closeMenu}>Who it's for</a>
              <a href="#principles" onClick={closeMenu}>Our approach</a>
            </div>
            <div className="pt-3 border-t flex gap-3" style={{ borderColor: 'var(--border-color)' }}>
              <Link to="/login" onClick={closeMenu} className="flex-1 text-center py-2.5 rounded-lg border text-sm" style={{ borderColor: 'var(--border-color)' }}>Log in</Link>
              <Link to="/register" onClick={closeMenu} className="flex-1 text-center py-2.5 rounded-lg text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create account</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="max-w-4xl">
            <p className="text-sm font-semibold mb-4" style={{ color: 'var(--accent-primary)' }}>A shared space for campus hiring</p>
            <h1 className="headline-balance font-extrabold tracking-tight leading-[1.06]" style={{ fontSize: 'clamp(2.6rem, 6vw, 5rem)' }}>
              Bring students, recruiters, and colleges onto the same page.
            </h1>
            <p className="mt-6 text-base sm:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
              HireVia is a role-based campus recruitment platform. It brings career preparation, job opportunities, applicant workflows, and placement coordination into connected workspaces.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
                Create your account <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border px-6 py-3 text-sm font-semibold" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                Sign in
              </Link>
            </div>
            <p className="mt-5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              New to HireVia? Register with your actual details. Your dashboard starts with your account’s own information—not a pre-filled sample persona.
            </p>
          </div>
        </section>

        <section id="how-it-works" className="border-y py-16 lg:py-20" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>The process</p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">How HireVia works</h2>
              <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Each person gets a workspace for their role. The platform becomes useful as real students, organisations, and colleges register and use it.
              </p>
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
          </div>
        </section>

        <section id="for-whom" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>One platform, distinct roles</p>
            <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">What each workspace is for</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {audiences.map(({ icon: Icon, title, description, points }) => (
              <article key={title} className="rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                <Icon className="w-7 h-7" style={{ color: 'var(--accent-primary)' }} />
                <h3 className="text-lg font-bold mt-4">{title}</h3>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{description}</p>
                <ul className="mt-5 space-y-2.5">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="principles" className="border-y py-16 lg:py-20" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Built around trust</p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">A clearer, more honest platform experience</h2>
              <p className="text-sm sm:text-base mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                We would rather show what is actually happening than decorate the homepage with impressive-looking numbers that have no real source.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {principles.map(({ icon: Icon, title, description }) => (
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
          <BookOpenCheck className="w-8 h-8 mx-auto" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-4">Start with your real account</h2>
          <p className="text-sm sm:text-base max-w-2xl mx-auto mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            HireVia is being developed as a practical campus hiring workspace. Register using accurate information, explore the tools available to your role, and help build a platform whose records reflect real activity.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>Create account <ArrowRight className="w-4 h-4" /></Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border px-6 py-3 text-sm font-semibold" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>Log in</Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-8" style={{ backgroundColor: 'var(--bg-main)', borderColor: 'var(--border-color)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <BrandLogo size="sm" />
            <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>A campus recruitment and career preparation platform.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <a href="#how-it-works" style={{ color: 'var(--text-secondary)' }}>How it works</a>
            <a href="#for-whom" style={{ color: 'var(--text-secondary)' }}>Who it's for</a>
            <Link to="/login" style={{ color: 'var(--text-secondary)' }}>Log in</Link>
            <Link to="/register" style={{ color: 'var(--text-secondary)' }}>Register</Link>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>© 2026 HireVia</p>
        </div>
      </footer>
    </div>
  );
};
