import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

export const password = z.string().min(10, 'Use at least 10 characters').max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password cannot exceed 72 UTF-8 bytes')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');
export const phone = z.string().regex(/^\+[1-9]\d{7,14}$/, 'Select a country and enter a valid mobile number');
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const authDestination = (role) => role === 'customer' ? '/dashboard' : '/workspace';

export function usePageForm(schema, defaults = {}) {
  return useForm({ resolver: zodResolver(schema), defaultValues: defaults });
}

export function PasswordStrength({ value = '' }) {
  if (!value) return null;
  const score = [
    value.length >= 10,
    /[a-z]/.test(value),
    /[A-Z]/.test(value),
    /[0-9]/.test(value),
  ].filter(Boolean).length;
  const label = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][score];
  return <div className={`password-strength strength-${label.toLowerCase()}`} aria-label={`Password strength: ${label}`}>
    <div className="strength-bars" aria-hidden="true">{[1, 2, 3, 4].map((step) => <span className={score >= step ? 'filled' : ''} key={step} />)}</div>
    <span>{label} password</span>
  </div>;
}

export function TermsField({ register, error }) {
  return <div className="terms-field">
    <label><input type="checkbox" {...register('termsAccepted')} /><span>I agree to the Terms and Conditions and confirm the information above is accurate.</span></label>
    {error && <span className="field-error">{error.message}</span>}
  </div>;
}

export function RegistrationSuccess({ owner = false }) {
  return <div className="auth-success-screen" role="status">
    <span className="auth-success-icon"><CheckCircle2 size={26} /></span>
    <h3>{owner ? 'Application received' : 'Your account is ready'}</h3>
    <p>{owner
      ? 'Your restaurant administrator application is waiting for review. You can sign in after an administrator approves it.'
      : 'Your customer account is active. Sign in with your email or mobile number and password.'}</p>
    <Link className="button button-dark button-full" to="/login">Continue to sign in <ArrowRight size={16} /></Link>
  </div>;
}
