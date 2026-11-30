import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  Compass,
  Crown,
  FileCheck2,
  Mail,
  MessageSquare,
  Phone,
  Play,
  Sparkles
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Hero from '../components/home/Hero';
import SamplePages from '../components/home/SamplePages';
import InteractiveMobile3DShowcase from '../components/home/InteractiveMobile3DShowcase';
import landingCopy from '../components/home/landingCopy';
import HowItWorksModal from '../components/home/HowItWorksModal';
import { useAuth } from '../features/auth/AuthContext';
import '../styles/landing.css';

const journeyIcons = [Crown, Compass, BookMarked, FileCheck2];

const LandingPage = () => {
  const { i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const isArabic = i18n.language === 'ar';
  const copy = landingCopy[i18n.language] || landingCopy.en;
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const startUrl = isAuthenticated ? '/research/new' : '/login?redirect=/research/new';

  return (
    <div className="ra-lp" dir={isArabic ? 'rtl' : 'ltr'}>
      <Hero copy={copy} startUrl={startUrl} onOpenHowItWorks={() => setIsHowItWorksOpen(true)} />

      <main>
        <SamplePages copy={copy} />

        {/* Interactive 3D Smartphone Live Website Showcase + Before/After Comparison */}
        <InteractiveMobile3DShowcase lang={i18n.language} />

        {/* Upgraded 4-Stage Scholarly Journey Cards */}
        <section className="ra-lp-section ra-journey-section" id="steps">
          <div className="ra-lp-container">
            <div className="ra-lp-heading">
              <h2>{copy.steps.title}</h2>
              {copy.steps.subtitle && <p>{copy.steps.subtitle}</p>}
            </div>

            <ol className="ra-journey-grid">
              {copy.steps.items.map(([title, body], i) => {
                const Icon = journeyIcons[i] || Sparkles;
                return (
                  <li className="ra-journey-card" key={title}>
                    <div className="ra-journey-card-head">
                      <span className="ra-journey-icon">
                        <Icon size={18} />
                      </span>
                      <span className="ra-journey-num">0{i + 1}</span>
                    </div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </li>
                );
              })}
            </ol>

            <div className="ra-journey-footer">
              <Link to="/how-it-works" className="ra-lp-more-pill">
                <span>{copy.steps.more}</span>
                <Arrow size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* Royal Emerald & Gold Finale CTA */}
        <section className="ra-lp-section ra-final-section">
          <div className="ra-lp-container">
            <div className="ra-lp-final">
              {copy.cta.eyebrow && (
                <span className="ra-final-eyebrow">
                  <Sparkles size={14} />
                  <span>{copy.cta.eyebrow}</span>
                </span>
              )}
              <h2>{copy.cta.title}</h2>
              <p>{copy.cta.body}</p>

              <div className="ra-final-cta-pair">
                <Link
                  to={isAuthenticated ? startUrl : '/register'}
                  className="ra-lp-btn ra-lp-btn-inverse"
                >
                  <span>{isAuthenticated ? copy.cta.signedInButton : copy.cta.button}</span>
                  <Arrow size={16} />
                </Link>
                {copy.cta.demoButton && (
                  <button
                    type="button"
                    onClick={() => setIsHowItWorksOpen(true)}
                    className="ra-lp-btn ra-lp-btn-secondary"
                  >
                    <Play size={15} />
                    <span>{copy.cta.demoButton}</span>
                  </button>
                )}
              </div>

              {Array.isArray(copy.cta.perks) && copy.cta.perks.length > 0 && (
                <ul className="ra-final-perks">
                  {copy.cta.perks.map((perk) => (
                    <li key={perk}>
                      <Check size={14} />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Direct Founders Contact Section (Side-by-Side on Mobile & Desktop) */}
        {copy.contactSection && (
          <section className="ra-contact-strip" id="contact">
            <div className="ra-lp-container">
              <div className="ra-lp-heading">
                <h2>{copy.contactSection.title}</h2>
                <p>{copy.contactSection.subtitle}</p>
              </div>

              <div className="ra-founders-grid">
                {copy.contactSection.founders.map((f) => {
                  const waNum = f.phone.replace(/\+/g, '');
                  return (
                    <article key={f.email} className="ra-founder-card">
                      <span className="ra-founder-role">{f.role}</span>
                      <a href={`https://wa.me/${waNum}`} target="_blank" rel="noopener noreferrer" className="ra-founder-link" dir="ltr">
                        <Phone size={14} />
                        <span>{f.phone}</span>
                      </a>
                      <a href={`mailto:${f.email}`} className="ra-founder-link email" dir="ltr">
                        <Mail size={14} />
                        <span>{f.email}</span>
                      </a>
                    </article>
                  );
                })}
              </div>

              <div className="ra-journey-footer">
                <Link to="/contact" className="ra-lp-more-pill">
                  <MessageSquare size={15} />
                  <span>{copy.contactSection.formLink}</span>
                  <Arrow size={15} />
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <HowItWorksModal isOpen={isHowItWorksOpen} onClose={() => setIsHowItWorksOpen(false)} />
    </div>
  );
};

export default LandingPage;
