import { Link } from 'react-router-dom';
import { ArrowLeft, CircleOff, Home, ServerCrash } from 'lucide-react';

function ErrorPage({ code, title, description, icon: Icon, home = '/' }) {
  return <main className="ui-error-page"><section><span className="ui-error-code">{code}</span><span className="ui-error-page-icon"><Icon size={25} /></span><h1>{title}</h1><p>{description}</p><div><Link className="ui-button ui-button-primary" to={home}>{home === '/' ? <Home size={16} /> : <ArrowLeft size={16} />}{home === '/' ? 'Return home' : 'Back to workspace'}</Link><Link className="ui-text-action" to="/contact">Contact support</Link></div></section></main>;
}

export function UnauthorizedPage() {
  return <ErrorPage code="403" title="This area isn’t yours to enter." description="Your current role does not have access to this page. Contact a restaurant administrator if you need access." icon={CircleOff} home="/workspace" />;
}

export function NotFoundPage() {
  return <ErrorPage code="404" title="Looks like we missed a turn." description="The page may have moved or no longer exists. Let’s find another way to the table." icon={CircleOff} />;
}

export function ServerErrorPage() {
  return <ErrorPage code="500" title="We hit a small service snag." description="Please try again in a moment, or return to the restaurant home page." icon={ServerCrash} />;
}
