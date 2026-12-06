import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';

export function EmptyState({ title, description, action }) {
  return <div className="ui-empty-state"><Inbox size={24} /><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>;
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return <div className="ui-error-state" role="alert"><AlertCircle size={20} /><div><strong>{title}</strong>{description && <p>{description}</p>}</div>{onRetry && <button type="button" onClick={onRetry}>Try again</button>}</div>;
}

export function LoadingSkeleton({ rows = 4 }) {
  return <div className="ui-loading-skeleton" aria-label="Loading content" role="status">{Array.from({ length: rows }, (_, index) => <span key={index} />)}<LoaderCircle className="ui-spin" size={16} /></div>;
}
