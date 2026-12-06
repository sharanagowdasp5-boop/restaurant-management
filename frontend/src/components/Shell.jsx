import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock3, Leaf, MapPin, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../lib/api';
import { demoCategories, mockMenuService } from '../services/mockMenuService';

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
  const [menu, setMenu] = useState({ categories: [], items: [], loading: true, error: '' });

  useEffect(() => {
    let active = true;
    if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true') {
      setMenu({
        categories: demoCategories,
        items: mockMenuService.list(),
        loading: false,
        error: 'Local sample menu preview. Live menu API is disabled.',
      });
      return () => { active = false; };
    }
    Promise.all([api.get('/menu/categories'), api.get('/menu')])
      .then(([categoryResponse, itemResponse]) => {
        if (active) setMenu({ categories: categoryResponse.data.categories, items: itemResponse.data.items, loading: false, error: '' });
      })
      .catch((error) => {
        if (active) setMenu({ categories: [], items: [], loading: false, error: getErrorMessage(error) });
      });
    return () => { active = false; };
  }, []);

  const categoryImage = (category) => menu.items.find((item) => item.category?._id === category._id)?.imageUrl;

  return (
    <main className="home-page">
      <header className="home-nav"><Brand /><nav className="nav-actions" aria-label="Main navigation"><Link to="/menu" className="nav-login">Menu</Link><Link to="/about" className="nav-login">About</Link><Link to="/offers" className="nav-login">Offers</Link><Link to="/contact" className="nav-login">Contact</Link><a className="nav-login" href="#story">Our table</a><Link to="/demo" className="nav-login">Explore demo</Link><Link to="/login" className="nav-login">Sign in</Link><Link to="/register" className="button button-dark button-small">Join us <ArrowUpRight size={15} /></Link></nav></header>
      <section className="home-hero">
        <div className="home-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> A RESTAURANT FOR SLOWER MOMENTS</span>
          <h1>Gather well.<br /><em>Eat beautifully.</em></h1>
          <p>Seasonal plates, a welcoming table, and thoughtful service. Find a new favorite or settle in with an old one.</p>
          <div className="home-cta"><Link to="/menu" className="button button-dark">Explore the menu <ArrowRight size={17} /></Link><Link to="/register" className="text-link">Join the table <ArrowUpRight size={15} /></Link></div>
          <div className="home-proof"><span className="proof-star">✳</span><span>FRESHLY PREPARED · THOUGHTFULLY SERVED</span></div>
        </div>
        <div className="hero-art" aria-label="A thoughtfully prepared restaurant dish">
          <img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=85" alt="Fresh seasonal greens and vegetables" loading="eager" />
          <div className="hero-photo-caption"><span><MapPin size={14} /> YOUR NEIGHBORHOOD TABLE</span><span><Clock3 size={14} /> MADE FRESH, EVERY DAY</span></div>
          <div className="hero-image-note"><span className="hero-image-mark"><Leaf size={17} /></span><span><strong>Good food, no hurry.</strong><small>Come as you are. Stay for another bite.</small></span></div>
        </div>
      </section>
      <section className="home-section category-section" aria-labelledby="category-title">
        {menu.error && <p className="ui-demo-note" role="status">{menu.error}</p>}
        <div className="section-heading"><div><span className="eyebrow">FIND YOUR CRAVING</span><h2 id="category-title">Something for every kind of appetite.</h2></div><Link className="section-link" to="/menu">Full menu <ArrowRight size={15} /></Link></div>
        {menu.loading ? <div className="category-grid">{[1, 2, 3, 4].map((item) => <div className="category-skeleton" key={item} />)}</div>
          : menu.categories.length ? <div className="category-grid">{menu.categories.slice(0, 4).map((category) => <Link className="category-card" to="/menu" key={category._id}>
            {categoryImage(category) ? <img src={categoryImage(category)} alt="" loading="lazy" /> : <span className="category-art"><UtensilsCrossed size={24} /></span>}
            <span className="category-card-copy"><strong>{category.name}</strong><small>{category.description || 'Made fresh for your table'}</small></span><ArrowUpRight size={17} />
          </Link>)}</div>
            : <div className="home-menu-empty"><span className="feature-icon"><UtensilsCrossed size={20} /></span><p>{menu.error ? 'Our menu is temporarily unavailable.' : 'Our menu is being prepared.'}</p><Link to="/menu">Visit the menu <ArrowRight size={15} /></Link></div>}
      </section>
      <section className="home-section featured-section" aria-labelledby="featured-title">
        <div className="section-heading"><div><span className="eyebrow">A LITTLE INSPIRATION</span><h2 id="featured-title">A taste of what’s on the table.</h2></div><Link className="section-link" to="/menu">Browse all dishes <ArrowRight size={15} /></Link></div>
        {menu.loading ? <div className="featured-grid">{[1, 2, 3].map((item) => <div className="featured-skeleton" key={item} />)}</div>
          : menu.items.length > 0 ? <div className="featured-grid">{menu.items.slice(0, 3).map((item) => <Link className="featured-card" to="/menu" key={item._id}>
            <div className="featured-image">{item.imageUrl ? <img src={item.imageUrl} alt={item.name} loading="lazy" /> : <span className="category-art"><UtensilsCrossed size={24} /></span>}<span>{item.category?.name || 'From our menu'}</span></div>
            <div className="featured-card-copy"><div><h3>{item.name}</h3><strong>USD {Number(item.price).toFixed(2)}</strong></div><p>{item.description || 'Prepared fresh in our kitchen.'}</p></div>
          </Link>)}</div>
            : <div className="home-menu-empty"><span className="feature-icon"><UtensilsCrossed size={20} /></span><p>{menu.error ? 'Our featured dishes are temporarily unavailable.' : 'Fresh favorites will appear here soon.'}</p><Link to="/menu">Visit the menu <ArrowRight size={15} /></Link></div>}
      </section>
      <section className="home-story" id="story"><div className="story-photo"><img src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1100&q=85" alt="Warmly set restaurant dining table" loading="lazy" /></div><div className="story-copy"><span className="eyebrow">A PLACE TO COME TOGETHER</span><h2>Make room for<br /><em>one more.</em></h2><p>From a quick lunch to a long evening, we believe the best moments happen when everyone has a seat at the table.</p><Link to="/menu" className="button button-light">Take a look around <ArrowRight size={16} /></Link></div></section>
      <footer className="home-footer"><Brand compact /><span>GOOD FOOD. THOUGHTFUL FLOW.</span><Link to="/demo">Explore the frontend demo <ArrowUpRight size={14} /></Link><Link to="/login">Staff sign in <ArrowUpRight size={14} /></Link></footer>
    </main>
  );
}
