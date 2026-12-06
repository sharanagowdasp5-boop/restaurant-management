import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Clock3, Leaf, MapPin, Phone, Sparkles, UtensilsCrossed } from 'lucide-react';
import { z } from 'zod';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';
import { Button } from '../../components/common/Button';
import { Input, Textarea } from '../../components/forms/Controls';
import { PublicLayout } from '../../layouts/PublicLayout';
import { demoMenu } from '../../constants/mockData';
import { createMockRecord, deleteMockRecord, listMockRecords } from '../../services/mockRepository';
import { FoodCard } from '../../components/cards/FoodCard';
import { CategoryCard } from '../../components/cards/CategoryCard';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100),
  email: z.string().email('Enter a valid email address.').max(254),
  message: z.string().trim().min(10, 'Please share a little more detail.').max(1000),
});

export function AboutPage() {
  return <PublicLayout><main className="ui-public-page">
    <section className="ui-public-hero"><span className="eyebrow">A PLACE TO COME TOGETHER</span><h1>Good food is better <em>shared.</em></h1><p>We bring thoughtful seasonal cooking and warm hospitality to the neighborhood table.</p><Link className="ui-button ui-button-primary" to="/menu">Explore the menu <ArrowRight size={16} /></Link></section>
    <section className="ui-story-grid"><img src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=85" alt="A warmly set restaurant table" /><div><span className="eyebrow">OUR APPROACH</span><h2>Seasonal, considered, and always welcoming.</h2><p>Our kitchen works with ingredients at their best, building a menu that feels familiar while leaving room for a new favorite.</p><ul><li><Check size={16} /> Fresh ingredients from trusted suppliers</li><li><Check size={16} /> Clear dietary and allergen information</li><li><Check size={16} /> Space for quick lunches and long evenings</li></ul></div></section>
    <section className="ui-values-grid"><article><Leaf /><h3>Rooted in the season</h3><p>Our dishes follow what is fresh and thoughtfully sourced.</p></article><article><UtensilsCrossed /><h3>Made with care</h3><p>Every plate is prepared by a team that loves the details.</p></article><article><Sparkles /><h3>Room at the table</h3><p>Warm, attentive service for every kind of gathering.</p></article></section>
  </main></PublicLayout>;
}

export function OffersPage() {
  const { notify } = useToast();
  return <PublicLayout><main className="ui-public-page">
    <section className="ui-public-hero"><span className="eyebrow">A LITTLE SOMETHING EXTRA</span><h1>Good things, <em>shared.</em></h1><p>Seasonal experiences from the DineFlow table. Offers are previews until connected to restaurant systems.</p></section>
    <section className="ui-offer-grid">
      {[['The midweek table', 'A relaxed set menu for two, built around the week’s freshest ingredients.', 'WEDNESDAY · 5–7 PM'], ['A sweet finish', 'Add a seasonal dessert when you join us for an evening meal.', 'THURSDAY · 5–9 PM'], ['Gather together', 'Ask our team about a shared menu for your next small celebration.', 'GROUPS OF SIX OR MORE']].map(([title, detail, note]) => <article className="ui-offer-card" key={title}><span className="ui-offer-mark"><Sparkles size={20} /></span><span className="eyebrow">{note}</span><h2>{title}</h2><p>{detail}</p><button className="ui-text-action" type="button" onClick={() => notify('Offer details saved for your visit. No purchase has been made.')}>Save this offer <ArrowRight size={15} /></button></article>)}
    </section>
  </main></PublicLayout>;
}

export function ContactPage() {
  const { notify } = useToast();
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const result = contactSchema.safeParse(form);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    createMockRecord('support', { topic: result.data.message, opened: new Date().toLocaleDateString(), channel: 'Website', status: 'open' });
    setErrors({});
    setSubmitted(true);
    event.currentTarget.reset();
    notify('Your demo message is saved locally. No email was sent.');
  };
  return <PublicLayout><main className="ui-public-page ui-contact-page">
    <section className="ui-public-hero"><span className="eyebrow">WE’RE HERE TO HELP</span><h1>Let’s find a <em>moment.</em></h1><p>Questions about the menu, a reservation, or your visit? Send our team a note.</p></section>
    <div className="ui-contact-grid"><div className="ui-contact-details"><article><MapPin size={19} /><div><strong>Find us</strong><span>12 Garden Lane, Neighborhood District</span></div></article><article><Clock3 size={19} /><div><strong>Come by</strong><span>Daily, 11:30 AM – 10:00 PM</span></div></article><article><Phone size={19} /><div><strong>Call the restaurant</strong><span>+1 (415) 555-0188</span></div></article><p className="ui-demo-note">Contact form submissions are stored in this browser’s demo session only.</p></div>
      <form className="ui-form-card" onSubmit={submit} noValidate><h2>Send us a note</h2>{submitted && <p className="ui-success" role="status">Thanks — your message is saved in this demo.</p>}<Input name="name" label="Your name" autoComplete="name" error={errors.name} /><Input name="email" label="Email address" type="email" autoComplete="email" error={errors.email} /><Textarea name="message" label="How can we help?" rows="5" error={errors.message} /><Button type="submit">Send message <ArrowRight size={16} /></Button></form>
    </div>
  </main></PublicLayout>;
}

export function FoodDetailPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { notify } = useToast();
  const [selected, setSelected] = useState([]);
  const item = demoMenu.find((entry) => entry.id === itemId);
  if (!item) return <PublicLayout><main className="ui-public-page"><div className="ui-empty-state"><UtensilsCrossed size={24} /><strong>Dish not found</strong><p>That menu item may no longer be available.</p><Link to="/menu">Browse the menu</Link></div></main></PublicLayout>;
  const toggleOption = (option) => setSelected((current) => current.includes(option) ? current.filter((entry) => entry !== option) : [...current, option]);
  const add = () => {
    addItem(item, 1, selected);
    notify(`${item.name} added to your demo cart.`);
    navigate('/customer/cart');
  };
  return <PublicLayout><main className="ui-public-page">
    <Link className="ui-back-link" to="/customer/menu"><ArrowRight size={15} /> Back to menu</Link>
    <article className="ui-food-detail"><img src={item.image} alt={item.name} /><div><span className="eyebrow">{item.category} · {item.dietary}</span><h1>{item.name}</h1><p>{item.description}</p><div className="ui-food-detail-price">${item.price.toFixed(2)}</div><fieldset className="ui-options"><legend>Make it yours</legend>{item.options.map((option) => <label key={option}><input type="checkbox" checked={selected.includes(option)} onChange={() => toggleOption(option)} />{option}</label>)}</fieldset><p className="ui-allergen-note">Please let the team know about allergies before ordering. Menu customizations are demo-only.</p><Button type="button" onClick={add}>Add to cart <ArrowRight size={16} /></Button></div></article>
  </main></PublicLayout>;
}

export function CustomerMenuPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [favorites, setFavorites] = useState(() => listMockRecords('favorites').map((item) => item.item));
  const { addItem } = useCart();
  const { notify } = useToast();
  const categories = ['All', ...new Set(demoMenu.map((item) => item.category))].map((name) => ({
    name,
    count: name === 'All' ? demoMenu.length : demoMenu.filter((item) => item.category === name).length,
  }));
  const visible = useMemo(() => demoMenu.filter((item) => (
    (category === 'All' || item.category === category)
    && (!query.trim() || `${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()))
  )), [category, query]);
  const add = (item) => {
    addItem(item);
    notify(`${item.name} added to your demo cart.`);
  };
  const toggleFavorite = (item) => {
    const saved = listMockRecords('favorites').find((favorite) => favorite.item === item.name);
    if (saved) {
      deleteMockRecord('favorites', saved.id);
      setFavorites((current) => current.filter((name) => name !== item.name));
      notify(`${item.name} removed from favorites.`);
    } else {
      createMockRecord('favorites', { item: item.name, category: item.category, price: `$${item.price.toFixed(2)}`, status: 'saved' });
      setFavorites((current) => [...current, item.name]);
      notify(`${item.name} saved to favorites.`);
    }
  };
  return <section className="ui-customer-page">
    <div className="ui-page-heading"><div><span className="eyebrow">FRESH FROM THE KITCHEN</span><h1>Browse the menu</h1><p>Choose something lovely, customize it, and add it to your demo cart.</p></div><Link className="ui-text-action" to="/customer/cart">View cart <ArrowRight size={15} /></Link></div>
    <div className="ui-menu-tools"><label className="ui-search"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search dishes and ingredients" aria-label="Search dishes and ingredients" /></label></div>
    <div className="ui-category-grid ui-customer-categories" aria-label="Food categories">{categories.map((entry) => <CategoryCard key={entry.name} category={entry} selected={category === entry.name} onSelect={(selected) => setCategory(selected.name)} />)}</div>
    <div className="ui-food-grid">{visible.map((item) => <FoodCard key={item.id} item={item} onAdd={add} favorite={favorites.includes(item.name)} onFavorite={toggleFavorite} />)}</div>
    {visible.length === 0 && <div className="ui-empty-state"><UtensilsCrossed size={24} /><strong>No dishes found</strong><p>Try a different search or category.</p></div>}
  </section>;
}
