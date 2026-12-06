import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Field({ label, name, register, error, type = 'text', placeholder, autoComplete, ...props }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return (
    <label className="form-field">
      <span>{label}</span>
      <span className="input-wrap">
        <input
          {...register(name)}
          type={isPassword && visible ? 'text' : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {isPassword && <button type="button" className="password-toggle" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((value) => !value)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>}
      </span>
      {error && <span className="field-error">{error.message}</span>}
    </label>
  );
}

export function SubmitButton({ children, loading }) {
  return <button type="submit" className="button button-dark button-full" disabled={loading}>{loading && <span className="spinner" />}{loading ? 'Please wait…' : children}</button>;
}

export function FormError({ children }) {
  return children ? <div className="form-error" role="alert">{children}</div> : null;
}
