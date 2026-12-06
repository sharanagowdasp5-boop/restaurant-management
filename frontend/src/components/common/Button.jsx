import { LoaderCircle } from 'lucide-react';

export function Button({ children, variant = 'primary', size = 'medium', loading = false, className = '', ...props }) {
  return <button className={`ui-button ui-button-${variant} ui-button-${size}${loading ? ' ui-button-loading' : ''} ${className}`.trim()} disabled={loading || props.disabled} aria-busy={loading || undefined} {...props}>
    <span className="ui-button-content">{children}</span>
    {loading && <LoaderCircle size={18} className="ui-spin ui-button-spinner" aria-hidden="true" />}
  </button>;
}
