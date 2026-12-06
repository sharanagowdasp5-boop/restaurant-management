import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { AuthShell } from '../components/Shell';
import { Field, FormError, InternationalPhoneField, SubmitButton } from '../components/Form';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

const password = z.string().min(10, 'Use at least 10 characters').max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password cannot exceed 72 UTF-8 bytes')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');
const phone = z.string().regex(/^\+[1-9]\d{7,14}$/, 'Select a country and enter a valid mobile number');
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const authDestination = (role) => role === 'customer' ? '/dashboard' : '/workspace';

function usePageForm(schema, defaults = {}) {
  return useForm({ resolver: zodResolver(schema), defaultValues: defaults });
}

function PasswordStrength({ value = '' }) {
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

function TermsField({ register, error }) {
  return <div className="terms-field">
    <label><input type="checkbox" {...register('termsAccepted')} /><span>I agree to the Terms and Conditions and confirm the information above is accurate.</span></label>
    {error && <span className="field-error">{error.message}</span>}
  </div>;
}

function RegistrationSuccess({ owner = false }) {
  return <div className="auth-success-screen" role="status">
    <span className="auth-success-icon"><CheckCircle2 size={26} /></span>
    <h3>{owner ? 'Application received' : 'Your account is ready'}</h3>
    <p>{owner
      ? 'Your restaurant administrator application is waiting for review. You can sign in after an administrator approves it.'
      : 'Your customer account is active. Sign in with your email or mobile number and password.'}</p>
    <Link className="button button-dark button-full" to="/login">Continue to sign in <ArrowRight size={16} /></Link>
  </div>;
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const loginForm = usePageForm(z.object({
    identifier: z.string().trim().min(1, 'Enter your email or mobile number').max(254)
      .refine((value) => emailPattern.test(value) || /^\+[1-9]\d{7,14}$/.test(value), 'Enter a valid email address or mobile number'),
    password: z.string().min(1, 'Enter your password'),
    rememberMe: z.boolean().default(false),
  }), { identifier: '', rememberMe: false });

  const submit = async (values) => {
    setError('');
    try {
      const user = await login(values);
      navigate(authDestination(user.role));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const submitGoogle = async (credential) => {
    setError('');
    try {
      const user = await loginWithGoogle(credential);
      navigate(authDestination(user.role));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return <AuthShell eyebrow="WELCOME BACK" title={<>Good to see<br />you again.</>}>
    <p className="auth-subtitle">Sign in to pick up where you left off.</p>
    <form className="form-stack" onSubmit={loginForm.handleSubmit(submit)} noValidate>
      <Field label="Email or mobile number" name="identifier" register={loginForm.register} error={loginForm.formState.errors.identifier} placeholder="you@example.com or +1 415 555 0111" autoComplete="username" />
      <Field label="Password" name="password" register={loginForm.register} error={loginForm.formState.errors.password} type="password" placeholder="Enter your password" autoComplete="current-password" />
      <div className="form-meta"><label className="remember-check"><input type="checkbox" {...loginForm.register('rememberMe')} /> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
      <FormError>{error}</FormError>
      <SubmitButton loading={loginForm.formState.isSubmitting}>Sign in <ArrowRight size={16} /></SubmitButton>
    </form>
    <div className="auth-divider"><span>or continue with</span></div>
    <GoogleSignInButton onCredential={submitGoogle} />
    <p className="switch-auth">New to DineFlow? <Link to="/register">Create an account</Link></p>
  </AuthShell>;
}

export function RegisterPage() {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [accountType, setAccountType] = useState('customer');
  const customerForm = usePageForm(z.object({
    name: z.string().trim().min(2, 'Enter your name').max(100),
    email: z.string().email('Enter a valid email address'),
    phone,
    password,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true, { error: 'You must accept the Terms and Conditions' }),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), {
    name: '', email: '', phone: '', password: '', confirmPassword: '', termsAccepted: false,
  });
  const ownerForm = usePageForm(z.object({
    name: z.string().trim().min(2, 'Enter your name').max(100),
    email: z.string().email('Enter a valid email address'),
    phone,
    restaurantName: z.string().trim().min(2, 'Enter your restaurant name').max(120),
    businessAddress: z.string().trim().max(300).optional(),
    password,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true, { error: 'You must accept the Terms and Conditions' }),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), {
    name: '', email: '', phone: '', restaurantName: '', businessAddress: '', password: '', confirmPassword: '', termsAccepted: false,
  });
  const customerPassword = customerForm.watch('password');
  const ownerPassword = ownerForm.watch('password');

  const submitCustomer = async ({ name, email, phone: mobile, password: value, termsAccepted }) => {
    setError('');
    try {
      await api.post('/auth/register', { name, email, phone: mobile, password: value, termsAccepted });
      setSuccess('customer');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const submitOwner = async ({ name, email, phone: mobile, restaurantName, businessAddress, password: value, termsAccepted }) => {
    setError('');
    try {
      await api.post('/auth/register-owner', { name, email, phone: mobile, restaurantName, businessAddress, password: value, termsAccepted });
      setSuccess('owner');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const submitGoogle = async (credential) => {
    setError('');
    if (!customerForm.getValues('termsAccepted')) {
      customerForm.setError('termsAccepted', { type: 'required', message: 'You must accept the Terms and Conditions' });
      setError('Accept the Terms and Conditions before continuing.');
      return;
    }
    try {
      const user = await loginWithGoogle(credential);
      navigate(authDestination(user.role));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return <AuthShell eyebrow={success ? 'WELCOME TO DINEFLOW' : 'A SEAT AT THE TABLE'} title={success ? <>A warm welcome<br />to you.</> : <>Make yourself<br />at home.</>}>
    {success ? <RegistrationSuccess owner={success === 'owner'} /> : <>
      <p className="auth-subtitle">{accountType === 'customer' ? 'Create your DineFlow customer account.' : 'Apply for restaurant administrator access. An administrator reviews each application.'}</p>
      <div className="auth-method-tabs" role="tablist" aria-label="Account type">
        <button type="button" role="tab" aria-selected={accountType === 'customer'} className={accountType === 'customer' ? 'active' : ''} onClick={() => { setAccountType('customer'); setError(''); }}>Customer</button>
        <button type="button" role="tab" aria-selected={accountType === 'owner'} className={accountType === 'owner' ? 'active' : ''} onClick={() => { setAccountType('owner'); setError(''); }}>Restaurant admin</button>
      </div>
      {accountType === 'customer' ? <form className="form-stack" onSubmit={customerForm.handleSubmit(submitCustomer)} noValidate>
        <Field label="Your name" name="name" register={customerForm.register} error={customerForm.formState.errors.name} placeholder="How should we call you?" autoComplete="name" />
        <Field label="Email address" name="email" register={customerForm.register} error={customerForm.formState.errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
        <InternationalPhoneField label="Mobile number" name="phone" control={customerForm.control} error={customerForm.formState.errors.phone} required />
        <div><Field label="Create password" name="password" register={customerForm.register} error={customerForm.formState.errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" /><PasswordStrength value={customerPassword} /></div>
        <Field label="Confirm password" name="confirmPassword" register={customerForm.register} error={customerForm.formState.errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
        <TermsField register={customerForm.register} error={customerForm.formState.errors.termsAccepted} />
        <FormError>{error}</FormError>
        <SubmitButton loading={customerForm.formState.isSubmitting}>Create customer account <ArrowRight size={16} /></SubmitButton>
      </form> : <form className="form-stack" onSubmit={ownerForm.handleSubmit(submitOwner)} noValidate>
        <Field label="Your name" name="name" register={ownerForm.register} error={ownerForm.formState.errors.name} placeholder="How should we call you?" autoComplete="name" />
        <Field label="Email address" name="email" register={ownerForm.register} error={ownerForm.formState.errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
        <InternationalPhoneField label="Mobile number" name="phone" control={ownerForm.control} error={ownerForm.formState.errors.phone} required />
        <Field label="Restaurant name" name="restaurantName" register={ownerForm.register} error={ownerForm.formState.errors.restaurantName} placeholder="Your restaurant" />
        <Field label="Business address (optional)" name="businessAddress" register={ownerForm.register} error={ownerForm.formState.errors.businessAddress} placeholder="Street, city, postal code" autoComplete="street-address" />
        <div><Field label="Create password" name="password" register={ownerForm.register} error={ownerForm.formState.errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" /><PasswordStrength value={ownerPassword} /></div>
        <Field label="Confirm password" name="confirmPassword" register={ownerForm.register} error={ownerForm.formState.errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
        <TermsField register={ownerForm.register} error={ownerForm.formState.errors.termsAccepted} />
        <FormError>{error}</FormError>
        <SubmitButton loading={ownerForm.formState.isSubmitting}>Submit administrator application <ArrowRight size={16} /></SubmitButton>
      </form>}
      {accountType === 'customer' && <>
        <div className="auth-divider"><span>or create a customer account with</span></div>
        <GoogleSignInButton onCredential={submitGoogle} />
      </>}
      <p className="switch-auth">Already have an account? <Link to="/login">Sign in</Link></p>
    </>}
  </AuthShell>;
}

export function ForgotPasswordPage() {
  const [error, setError] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const form = usePageForm(z.object({ email: z.string().email('Enter a valid email address') }), { email: '' });
  const submit = async ({ email }) => {
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setRequestSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="ACCOUNT RECOVERY" title={<>A fresh start,<br />coming right up.</>}>
    <p className="auth-subtitle">Enter your account email and we’ll send a secure, time-limited password reset link.</p>
    {requestSent && <p className="form-success" role="status">If an active account exists for that email, a reset link has been sent. The link expires in 30 minutes.</p>}
    <form className="form-stack" onSubmit={form.handleSubmit(submit)} noValidate>
      <Field label="Email address" name="email" register={form.register} error={form.formState.errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <FormError>{error}</FormError>
      <SubmitButton loading={form.formState.isSubmitting}>{requestSent ? 'Send another reset link' : 'Email me a reset link'} <ArrowRight size={16} /></SubmitButton>
    </form>
    <p className="switch-auth"><Link to="/login">Back to sign in</Link></p>
  </AuthShell>;
}

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState('');
  const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
  const form = usePageForm(z.object({
    password,
    confirmPassword: z.string(),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), {
    password: '', confirmPassword: '',
  });
  const submit = async ({ password: value }) => {
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password: value });
      setUser(null);
      navigate('/login');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="SECURE RESET" title={<>Set a new<br />password.</>}>
    <p className="auth-subtitle">Choose a strong password for your DineFlow account.</p>
    {!token ? <div className="form-error" role="alert">This reset link is missing or invalid. Request a new link to continue.</div> : <form className="form-stack" onSubmit={form.handleSubmit(submit)} noValidate>
      <div><Field label="New password" name="password" register={form.register} error={form.formState.errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" /><PasswordStrength value={form.watch('password')} /></div>
      <Field label="Confirm password" name="confirmPassword" register={form.register} error={form.formState.errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
      <FormError>{error}</FormError>
      <SubmitButton loading={form.formState.isSubmitting}>Update password <ArrowRight size={16} /></SubmitButton>
    </form>}
    <p className="switch-auth"><Link to="/forgot-password">Request a new link</Link></p>
  </AuthShell>;
}

export function InvitePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
  const form = usePageForm(z.object({
    password,
    confirmPassword: z.string(),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), {
    password: '', confirmPassword: '',
  });
  const submit = async ({ password: value }) => {
    setError('');
    try {
      await api.post('/auth/accept-invite', { token, password: value });
      navigate('/login');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="ACCOUNT INVITATION" title={<>Welcome to<br />the team.</>}>
    <p className="auth-subtitle">Set a password using your secure invitation link. Staff access may require administrator approval.</p>
    {!token ? <div className="form-error" role="alert">This invitation link is missing or invalid. Contact your administrator for a new invitation.</div> : <form className="form-stack" onSubmit={form.handleSubmit(submit)} noValidate>
      <div><Field label="Create password" name="password" register={form.register} error={form.formState.errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" /><PasswordStrength value={form.watch('password')} /></div>
      <Field label="Confirm password" name="confirmPassword" register={form.register} error={form.formState.errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
      <FormError>{error}</FormError>
      <SubmitButton loading={form.formState.isSubmitting}>Accept invitation <ArrowRight size={16} /></SubmitButton>
    </form>}
  </AuthShell>;
}
