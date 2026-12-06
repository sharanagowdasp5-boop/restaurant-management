import { ArrowLeft, ArrowUpRight, Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Brand({ compact = false }) {
  return (
    <Link className={`brand ${compact ? 'brand-compact' : ''}`} to="/" aria-label="DineFlow home">
      <span className="brand-mark"><Leaf size={19} strokeWidth={2.2} /></span>
      <span>Dine<span className="brand-light">Flow</span></span>
    </Link>
  );
}

export function AuthShell({ eyebrow = 'A better kind of hospitality', title, children, backTo = '/', backLabel = 'Back to home' }) {
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-top"><Brand /><span className="top-note">THE ART OF A WARM WELCOME</span></div>
        <div className="visual-copy">
          <span className="eyebrow eyebrow-light"><span className="eyebrow-dot" /> {eyebrow}</span>
          <h1>Hospitality,<br /><em>in harmony.</em></h1>
          <p>Thoughtful tools for the people who make every meal feel like a moment.</p>
        </div>
        <div className="visual-footer"><span>MADE FOR THE MOMENTS AROUND THE TABLE</span><span className="visual-orbit">D<span>·</span>F</span></div>
        <span className="visual-sun" aria-hidden="true" />
      </section>
      <section className="auth-panel">
        <Link to={backTo} className="back-link"><ArrowLeft size={16} /> {backLabel}</Link>
        <div className="auth-card">
          {title && <div className="auth-heading"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>}
          {children}
        </div>
        <div className="auth-panel-footer">© {new Date().getFullYear()} DineFlow <span>·</span> Made for good food & good company</div>
      </section>
    </main>
  );
}

export function Home() {
  return (
    <main className="home-page">
      <header className="home-nav"><Brand /><div className="nav-actions"><Link to="/menu" className="nav-login">Explore menu</Link><Link to="/login" className="nav-login">Sign in</Link><Link to="/register" className="button button-dark button-small">Create account <ArrowUpRight size={15} /></Link></div></header>
      <section className="home-hero">
        <div className="home-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> SMART RESTAURANT MANAGEMENT</span>
          <h1>Where great<br />service <em>flows.</em></h1>
          <p>A considered digital foundation for a more connected restaurant — bringing people, place, and the details of hospitality together.</p>
          <div className="home-cta"><Link to="/register" className="button button-dark">Join the table <ArrowUpRight size={17} /></Link><Link to="/login" className="text-link">Already with us? Sign in</Link></div>
          <div className="home-proof"><span className="proof-star">✳</span><span>ONE RESTAURANT. ONE EXCEPTIONAL EXPERIENCE.</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a restaurant table setting">
          <div className="art-caption"><span>THE DINING ROOM</span><span>01 — 01</span></div>
          <div className="art-plate"><div className="plate-inner"><span className="plate-herb">✳</span><span className="plate-leaf">⌁</span></div></div>
          <div className="art-glass"><span /></div>
          <div className="art-napkin" />
          <div className="art-fork">╱╱╱╱</div>
          <span className="art-spark art-spark-one">✳</span><span className="art-spark art-spark-two">·</span>
          <div className="art-label">A table set<br />with intention.</div>
        </div>
      </section>
      <footer className="home-footer"><span>BUILT FOR THE RHYTHM OF SERVICE</span><span>GOOD FOOD. THOUGHTFUL FLOW. <span className="footer-dot">●</span></span></footer>
    </main>
  );
}
