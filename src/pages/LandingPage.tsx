import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Mail,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';
import {
  CAMPUS_DRIVE_IMAGE,
  DEMO_AVATAR_RECRUITER,
  DEMO_AVATAR_STUDENT,
  HERO_BANNER_IMAGE,
  RECRUITER_REVIEW_IMAGE,
} from '../data/mockData';
import { UserRole } from '../types';

export const LandingPage: React.FC = () => {
  const { loginAsRole, pushToast } = useApp();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactRole, setContactRole] = useState('College Placement Cell');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleDemoLaunch = (role: UserRole) => {
    loginAsRole(role);
    navigate(`/${role}`);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      setContactError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactSubmitted(true);
    pushToast('Demo inquiry received. Our team will respond shortly.');
  };

  return (
    <div
      id="home"
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}
    >
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <Link to="/" className="focus-visible:outline-2 rounded">
            <BrandLogo />
          </Link>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary">
            <a
              href="#home"
              className="whitespace-nowrap shrink-0 hover:underline underline-offset-4 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              Home
            </a>
            <a
              href="#about"
              className="whitespace-nowrap shrink-0 hover:underline underline-offset-4 transition-colors"
              style={{ color: 'var(--text-secondary)' }}
            >
              About
            </a>
            <a
              href="#features"
              className="whitespace-nowrap shrink-0 hover:underline underline-offset-4 transition-colors"
              style={{ color: 'var(--text-secondary)' }}
            >
              Features
            </a>
            <a
              href="#contact"
              className="whitespace-nowrap shrink-0 hover:underline underline-offset-4 transition-colors"
              style={{ color: 'var(--text-secondary)' }}
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: Theme Toggle + Login + Primary CTA */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              Login
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="p-2 rounded-lg border cursor-pointer"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
              }}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t px-4 py-4 space-y-3"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="flex flex-col gap-2 text-sm font-medium">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Home
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Contact
              </a>
            </div>
            <div
              className="pt-3 border-t flex items-center gap-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg border text-sm font-medium"
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--bg-card)',
                }}
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2.5 rounded-lg text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p
                className="text-sm font-semibold mb-4"
                style={{ color: 'var(--accent-primary)' }}
              >
                Build Skills · Discover Opportunities · Get Career Ready
              </p>
              <h1
                className="headline-balance font-extrabold tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Your Career Journey Starts Here.
              </h1>
              <p
                className="mt-5 text-base sm:text-lg leading-relaxed max-w-xl"
                style={{ color: 'var(--text-secondary)' }}
              >
                HireReady brings students, technical recruiters, and college placement cells into one unified operating system—combining verified skill assessments, structured job pipelines, and live campus placement analytics.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#demo-portals"
                  className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>Explore Demo Portals</span>
                </a>
              </div>

              <div
                className="mt-8 pt-6 border-t flex flex-wrap items-center gap-x-5 gap-y-2 text-xs"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
              >
                <span>Role-based dashboards</span>
                <span aria-hidden="true">·</span>
                <span>Interactive assessment engine</span>
                <span aria-hidden="true">·</span>
                <span>Cross-portal live sync (demo)</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div
                className="relative w-full rounded-2xl overflow-hidden border min-h-[280px] lg:min-h-[420px]"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-elevated)',
                }}
              >
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Graduating engineers collaborating at a modern career workspace"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white"
                >
                  <p className="text-xs font-medium text-white/80">
                    Unified Career & Placement Prototype
                  </p>
                  <p className="text-sm sm:text-base font-semibold mt-0.5">
                    Real-time application tracking from assessment readiness to final offer.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Platform Demo Statistics Strip */}
          <div
            className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-xl border p-6"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {[
              { label: 'Demo Student Profiles', value: '12,400+', note: 'Across 5 STEM disciplines' },
              { label: 'Hiring Partners', value: '380+', note: 'Verified tech & engineering teams' },
              { label: 'Partner Colleges', value: '85+', note: 'Active campus placement cells' },
              { label: 'Cohort Placement Rate', value: '91.4%', note: 'Fictional 2026 demo benchmark' },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                className={`px-2 sm:px-4 ${
                  idx > 0 ? 'lg:border-l' : ''
                }`}
                style={{ borderColor: 'var(--border-color)' }}
              >
                <p
                  className="font-display font-extrabold text-2xl sm:text-3xl tabular-nums"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {stat.value}
                </p>
                <p className="text-sm font-semibold mt-1">{stat.label}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {stat.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Demo Portals Quick-Access Band */}
        <section
          id="demo-portals"
          className="border-y py-12"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Explore Every Role in One Click
                </h2>
                <p className="text-sm mt-1.5 max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
                  Test live cross-module workflows immediately using demonstration accounts—post a job as a recruiter, apply as a student, or approve drives as a coordinator.
                </p>
              </div>
              <Link
                to="/login"
                className="text-sm font-semibold whitespace-nowrap hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                Open full login view
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  role: 'student' as UserRole,
                  title: 'Student Portal',
                  persona: 'Maya Lin · B.Tech CS 2026',
                  desc: 'Profile builder, job portal, live application tracking, and timed assessments.',
                  icon: GraduationCap,
                },
                {
                  role: 'recruiter' as UserRole,
                  title: 'Recruiter Portal',
                  persona: 'Daniel Mercer · Velora Cloud',
                  desc: 'Publish openings, inspect candidate resumes, and update shortlist stages.',
                  icon: Briefcase,
                },
                {
                  role: 'college' as UserRole,
                  title: 'College Placement Cell',
                  persona: 'Dr. Elena Rostova · Northbridge Tech',
                  desc: 'Manage eligible cohorts, launch campus drives, and inspect placement analytics.',
                  icon: Building2,
                },
                {
                  role: 'admin' as UserRole,
                  title: 'Platform Admin',
                  persona: 'Operations & Trust Desk',
                  desc: 'Verify recruiters, approve job listings, manage assessments, and moderate reports.',
                  icon: ShieldCheck,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleDemoLaunch(item.role)}
                    className="text-left rounded-xl border p-5 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Icon className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Launch Demo
                        </span>
                      </div>
                      <h3 className="text-base font-bold mt-4">{item.title}</h3>
                      <p
                        className="text-xs font-medium mt-0.5"
                        style={{ color: 'var(--accent-secondary)' }}
                      >
                        {item.persona}
                      </p>
                      <p
                        className="text-xs mt-2.5 leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.desc}
                      </p>
                    </div>
                    <div
                      className="mt-4 pt-3 border-t flex items-center justify-between text-xs font-semibold"
                      style={{
                        borderColor: 'var(--border-color)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      <span>Enter Dashboard</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div
                className="rounded-xl overflow-hidden border aspect-[4/3]"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
              >
                <img
                  src={CAMPUS_DRIVE_IMAGE}
                  alt="Students preparing portfolios at university career placement hub"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                className="rounded-xl overflow-hidden border aspect-[4/3] mt-6"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
              >
                <img
                  src={RECRUITER_REVIEW_IMAGE}
                  alt="Technical hiring managers reviewing candidate analytics"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                About HireReady
              </p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight">
                Replacing fragmented spreadsheets with one shared placement record.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Campus recruitment often breaks down across disconnected email threads, static PDF resumes, and isolated tracking sheets. HireReady connects student skill preparation directly to employer shortlists and university placement reporting.
              </p>

              <div
                className="pt-4 border-t grid grid-cols-1 sm:grid-cols-3 gap-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <h3 className="text-sm font-bold">For Students</h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Build structured profiles, benchmark aptitude and technical skills, and follow every application stage.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-bold">For Recruiters</h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Publish eligibility-checked roles, review candidate resumes, and advance shortlists in seconds.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-bold">For Colleges</h3>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Coordinate multi-company campus drives and monitor department-wise placement outcomes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section — Asymmetric Bento Grid */}
        <section
          id="features"
          className="border-t py-16 lg:py-20"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Platform Capabilities
              </p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight mt-2">
                Engineered for every stage of campus and early-career hiring.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Wide Feature 1 */}
              <div
                className="md:col-span-2 rounded-xl border p-6 sm:p-7 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <ClipboardCheck className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Assessment Centre
                    </span>
                  </div>
                  <h3 className="text-xl font-bold mt-4">
                    Timed Aptitude, Technical MCQ & Programming Benchmarks
                  </h3>
                  <p className="text-sm mt-2 max-w-xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Students practice with realistic countdown timers, question navigation grids, automatic scoring, detailed answer explanations, and topic-wise performance charts.
                  </p>
                </div>
                <div
                  className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>
                    15 curated demo questions · Instant grading & explanations
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDemoLaunch('student')}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Try an assessment
                  </button>
                </div>
              </div>

              {/* Feature 2 */}
              <div
                className="rounded-xl border p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <Briefcase className="w-6 h-6" style={{ color: 'var(--accent-secondary)' }} />
                  <h3 className="text-lg font-bold mt-4">Live Job & Applicant Sync</h3>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Jobs created by recruiters appear directly in the student portal. Status changes propagate back to student trackers and notifications instantly.
                  </p>
                </div>
                <div
                  className="mt-6 pt-4 border-t text-xs font-semibold"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--accent-secondary)' }}
                >
                  6 status stages · Eligibility verification
                </div>
              </div>

              {/* Feature 3 */}
              <div
                className="rounded-xl border p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <BarChart3 className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="text-lg font-bold mt-4">Placement Analytics</h3>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Department-wise placement ratios, monthly drive velocity, and company hiring breakdowns rendered with interactive Recharts visualizations.
                  </p>
                </div>
                <div
                  className="mt-6 pt-4 border-t text-xs font-semibold"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--accent-primary)' }}
                >
                  4 interactive analytical views
                </div>
              </div>

              {/* Wide Feature 4 */}
              <div
                className="md:col-span-2 rounded-xl border p-6 sm:p-7 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Users className="w-6 h-6" style={{ color: 'var(--accent-secondary)' }} />
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      College & Admin Governance
                    </span>
                  </div>
                  <h3 className="text-xl font-bold mt-4">
                    Campus Drive Orchestration & Trust Verification
                  </h3>
                  <p className="text-sm mt-2 max-w-xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Placement coordinators create targeted campus drives by department and CGPA criteria, while platform admins verify employers, approve job listings, and resolve compliance flags.
                  </p>
                </div>
                <div
                  className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-4 text-xs"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Recruiter verification · Job approval queue · Audit feed
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDemoLaunch('college')}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    View College Portal
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
              How It Works
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">
              Four structured steps from onboarding to placement offer.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01.',
                title: 'Create Role Workspace',
                body: 'Students, employers, and placement cells register under verified profiles tailored to their academic or hiring context.',
              },
              {
                num: '02.',
                title: 'Validate Core Skills',
                body: 'Candidates complete timed aptitude, technical, and programming assessments to build measurable readiness scores.',
              },
              {
                num: '03.',
                title: 'Publish & Apply',
                body: 'Recruiters launch approved openings and campus drives; eligible students apply in one click with attached resumes.',
              },
              {
                num: '04.',
                title: 'Track & Report Outcomes',
                body: 'Shortlists, interview schedules, and final offers sync automatically across student trackers and college analytics.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-xl border p-6"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span
                  className="font-mono text-sm font-bold"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {step.num}
                </span>
                <h3 className="text-base font-bold mt-3">{step.title}</h3>
                <p className="text-xs sm:text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonials (Clearly Labeled Fictional Sample Users) */}
        <section
          className="border-t py-16 lg:py-20"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  Sample Stakeholder Perspectives
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">
                  Built for the three pillars of campus hiring.
                </h2>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Fictional demonstration testimonials representing target user roles.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article
                className="rounded-xl border p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <p className="text-sm leading-relaxed">
                  “Having my skill assessments, eligibility status, and recruiter interview updates in one timeline eliminated the guesswork of placement season. I moved from preparation to two final-round panels in three weeks.”
                </p>
                <div
                  className="mt-6 pt-4 border-t flex items-center gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <img
                    src={DEMO_AVATAR_STUDENT}
                    alt="Maya Lin"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div>
                    <p className="text-sm font-bold">Maya Lin (Sample Student)</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      CS Class of 2026 · Northbridge Tech
                    </p>
                  </div>
                </div>
              </article>

              <article
                className="rounded-xl border p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <p className="text-sm leading-relaxed">
                  “Before HireReady, our hiring managers sorted through hundreds of unstandardized PDFs. Now every applicant arrives with verified assessment benchmarks and clean eligibility tags, cutting screening time by 45%.”
                </p>
                <div
                  className="mt-6 pt-4 border-t flex items-center gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <img
                    src={DEMO_AVATAR_RECRUITER}
                    alt="Daniel Mercer"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <div>
                    <p className="text-sm font-bold">Daniel Mercer (Sample Recruiter)</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Lead Technical Recruiter · Velora Cloud Systems
                    </p>
                  </div>
                </div>
              </article>

              <article
                className="rounded-xl border p-6 flex flex-col justify-between"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <p className="text-sm leading-relaxed">
                  “Our placement office previously compiled department placement charts manually every Friday. With HireReady, drive participation and company-wise offer counts update automatically as offers are issued.”
                </p>
                <div
                  className="mt-6 pt-4 border-t flex items-center gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    ER
                  </div>
                  <div>
                    <p className="text-sm font-bold">Dr. Elena Rostova (Sample Coordinator)</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Director of Placements · Northbridge Tech
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Contact & Demo Request Section */}
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                Contact & Partnerships
              </p>
              <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight">
                Partner with HireReady for your campus or engineering team.
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Interested in piloting HireReady at your university placement cell or talent acquisition department? Send us a message using the demonstration form.
              </p>
              <div
                className="pt-4 border-t space-y-2.5 text-sm"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>partnerships@hireready.demo</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Award className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                  <span>Interactive Prototype · All roles unlocked for evaluation</span>
                </div>
              </div>
            </div>

            <div
              className="lg:col-span-7 rounded-xl border p-6 sm:p-8"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {contactSubmitted ? (
                <div className="py-6 text-center space-y-3">
                  <CheckCircle2
                    className="w-10 h-10 mx-auto"
                    style={{ color: 'var(--status-success)' }}
                  />
                  <h3 className="text-lg font-bold">Inquiry Submitted (Demo)</h3>
                  <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
                    Thank you, {contactName}. Your demonstration inquiry for {contactRole} has been recorded locally.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactName('');
                      setContactEmail('');
                      setContactOrg('');
                      setContactMessage('');
                    }}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      borderColor: 'var(--border-color)',
                      backgroundColor: 'var(--bg-secondary)',
                    }}
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g. Jordan Rivera"
                        className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Work or Campus Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="jordan@university.edu"
                        className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-org"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Organization / College
                      </label>
                      <input
                        id="contact-org"
                        type="text"
                        value={contactOrg}
                        onChange={(e) => setContactOrg(e.target.value)}
                        placeholder="Institution or company name"
                        className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-role"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Stakeholder Role
                      </label>
                      <select
                        id="contact-role"
                        value={contactRole}
                        onChange={(e) => setContactRole(e.target.value)}
                        className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <option>College Placement Cell</option>
                        <option>Employer / Technical Recruiter</option>
                        <option>Student / Career Club</option>
                        <option>Investor / Advisor</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-msg"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your cohort size or hiring goals..."
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>

                  {contactError && (
                    <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                      {contactError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    <span>Send Message</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section
          className="border-t py-14"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
            <h2 className="headline-balance text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to experience the full HireReady platform?
            </h2>
            <p className="text-sm sm:text-base max-w-2xl mx-auto" style={{ color: 'var(--text-secondary)' }}>
              Build Skills. Discover Opportunities. Get Career Ready. Register a demo profile or sign directly into any of the four role dashboards.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <span>Create Demo Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border px-6 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <span>Sign In to Portal</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        className="border-t py-10"
        style={{
          backgroundColor: 'var(--bg-main)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandLogo size="sm" />
            <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
              Build Skills. Discover Opportunities. Get Career Ready. · Interactive Demonstration Prototype.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
            <a href="#about" style={{ color: 'var(--text-secondary)' }}>
              About
            </a>
            <a href="#features" style={{ color: 'var(--text-secondary)' }}>
              Features
            </a>
            <Link to="/login" style={{ color: 'var(--text-secondary)' }}>
              Demo Login
            </Link>
            <Link to="/register" style={{ color: 'var(--text-secondary)' }}>
              Register
            </Link>
            <a href="#contact" style={{ color: 'var(--text-secondary)' }}>
              Contact
            </a>
          </div>

          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            © 2026 HireReady Prototype. All sample entities are fictional.
          </p>
        </div>
      </footer>
    </div>
  );
};
