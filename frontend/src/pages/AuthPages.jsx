import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check } from 'lucide-react';
import { AuthShell } from '../components/Shell';
import { Field, FormError, SubmitButton } from '../components/Form';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const roles = ['customer', 'manager', 'waiter', 'chef', 'cashier', 'administrator'];
const password = z.string().min(10, 'Use at least 10 characters').max(72)
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password cannot exceed 72 UTF-8 bytes')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number');

function usePageForm(schema, defaults = {}) {
  return useForm({ resolver: zodResolver(schema), defaultValues: defaults });
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(1, 'Enter your password'),
    role: z.enum(roles),
  }), { role: 'customer' });

  const submit = async (values) => {
    setError('');
    try {
      const user = await login(values);
      navigate(user.role === 'customer' ? '/' : '/workspace');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return <AuthShell eyebrow="WELCOME BACK" title={<>Good to see<br />you again.</>}>
    <p className="auth-subtitle">Sign in to pick up where you left off.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <label className="form-field"><span>Signing in as</span><select {...register('role')}>{roles.map((role) => <option key={role} value={role}>{role === 'administrator' ? 'System administrator' : role[0].toUpperCase() + role.slice(1)}</option>)}</select></label>
      <Field label="Email address" name="email" register={register} error={errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <Field label="Password" name="password" register={register} error={errors.password} type="password" placeholder="Enter your password" autoComplete="current-password" />
      <div className="form-meta"><span>Protected by secure sign-in</span><Link to="/forgot-password">Forgot password?</Link></div>
      <FormError>{error}</FormError>
      <SubmitButton loading={isSubmitting}>Sign in <ArrowRight size={16} /></SubmitButton>
    </form>
    <p className="switch-auth">New to DineFlow? <Link to="/register">Create an account</Link></p>
  </AuthShell>;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({
    name: z.string().trim().min(2, 'Enter your name').max(100),
    email: z.string().email('Enter a valid email address'),
    password,
    confirmPassword: z.string(),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }));
  const submit = async ({ name, email, password: value }) => {
    setError('');
    try {
      await api.post('/auth/register', { name, email, password: value });
      notify('Check your inbox for your verification code.');
      navigate(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return <AuthShell eyebrow="A SEAT AT THE TABLE" title={<>Make yourself<br />at home.</>}>
    <p className="auth-subtitle">Create your DineFlow customer account.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Your name" name="name" register={register} error={errors.name} placeholder="How should we call you?" autoComplete="name" />
      <Field label="Email address" name="email" register={register} error={errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <Field label="Create password" name="password" register={register} error={errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" />
      <Field label="Confirm password" name="confirmPassword" register={register} error={errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
      <FormError>{error}</FormError>
      <SubmitButton loading={isSubmitting}>Create account <ArrowRight size={16} /></SubmitButton>
    </form>
    <p className="switch-auth">Already have an account? <Link to="/login">Sign in</Link></p>
  </AuthShell>;
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({ email: z.string().email('Enter a valid email address') }));
  const submit = async ({ email }) => {
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      navigate(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="ACCOUNT RECOVERY" title={<>A fresh start,<br />coming right up.</>}>
    <p className="auth-subtitle">We’ll send a one-time reset code to your email.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Email address" name="email" register={register} error={errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <FormError>{error}</FormError><SubmitButton loading={isSubmitting}>Send reset code <ArrowRight size={16} /></SubmitButton>
    </form>
  </AuthShell>;
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({
    email: z.string().email('Enter a valid email address'),
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
    password,
    confirmPassword: z.string(),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), { email: params.get('email') || '' });
  const submit = async ({ email, code, password: value }) => {
    setError('');
    try {
      await api.post('/auth/reset-password', { email, code, password: value });
      navigate('/login');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="SECURE RESET" title={<>Set a new<br />password.</>}>
    <p className="auth-subtitle">Enter the code from your email and choose a new password.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Email address" name="email" register={register} error={errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <Field label="6-digit reset code" name="code" register={register} error={errors.code} placeholder="000000" inputMode="numeric" autoComplete="one-time-code" />
      <Field label="New password" name="password" register={register} error={errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" />
      <Field label="Confirm password" name="confirmPassword" register={register} error={errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
      <FormError>{error}</FormError><SubmitButton loading={isSubmitting}>Update password <ArrowRight size={16} /></SubmitButton>
    </form>
  </AuthShell>;
}

export function VerifyOtpPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({
    email: z.string().email('Enter a valid email address'),
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  }), { email: params.get('email') || '' });
  const submit = async (values) => {
    setError('');
    try {
      const { data } = await api.post('/auth/verify-otp', values);
      setUser(data.user);
      navigate('/');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="ONE LAST STEP" title={<>Check your<br />inbox.</>}>
    <p className="auth-subtitle">Enter the 6-digit verification code we sent to your email.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Email address" name="email" register={register} error={errors.email} type="email" placeholder="you@example.com" autoComplete="email" />
      <Field label="6-digit verification code" name="code" register={register} error={errors.code} placeholder="000000" inputMode="numeric" autoComplete="one-time-code" />
      <FormError>{error}</FormError><SubmitButton loading={isSubmitting}>Verify email <Check size={16} /></SubmitButton>
    </form>
    <p className="switch-auth">Already verified? <Link to="/login">Sign in</Link></p>
  </AuthShell>;
}

export function InvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = usePageForm(z.object({
    email: z.string().email('Enter a valid email address'),
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
    password,
    confirmPassword: z.string(),
  }).refine((value) => value.password === value.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), { email: params.get('email') || '' });
  const submit = async ({ email, code, password: value }) => {
    setError('');
    try {
      await api.post('/auth/accept-invite', { email, code, password: value });
      navigate('/login');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };
  return <AuthShell eyebrow="STAFF INVITATION" title={<>Welcome to<br />the team.</>}>
    <p className="auth-subtitle">Use your invitation code to set a password. An administrator will approve your access.</p>
    <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Work email" name="email" register={register} error={errors.email} type="email" placeholder="you@restaurant.com" autoComplete="email" />
      <Field label="6-digit invitation code" name="code" register={register} error={errors.code} placeholder="000000" inputMode="numeric" autoComplete="one-time-code" />
      <Field label="Create password" name="password" register={register} error={errors.password} type="password" placeholder="At least 10 characters" autoComplete="new-password" />
      <Field label="Confirm password" name="confirmPassword" register={register} error={errors.confirmPassword} type="password" placeholder="Enter it once more" autoComplete="new-password" />
      <FormError>{error}</FormError><SubmitButton loading={isSubmitting}>Accept invitation <ArrowRight size={16} /></SubmitButton>
    </form>
  </AuthShell>;
}
