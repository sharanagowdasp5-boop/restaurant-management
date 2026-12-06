import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Brand } from '../components/Shell';

export function PublicLayout({ children }) {
  return <div className="ui-public-layout">
    <header className="ui-public-header"><Brand /><nav aria-label="Main navigation"><Link to="/">Home</Link><Link to="/menu">Menu</Link><Link to="/about">About</Link><Link to="/offers">Offers</Link><Link to="/contact">Contact</Link><Link to="/login">Sign in</Link><Link to="/register" className="ui-public-join">Join us <ArrowUpRight size={15} /></Link></nav></header>
    {children}
    <footer className="ui-public-footer"><Brand compact /><span>Good food, thoughtful flow.</span><Link to="/contact">Get in touch</Link></footer>
  </div>;
}
