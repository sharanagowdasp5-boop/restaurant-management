import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/Shell';
import { Field, FormError, SubmitButton } from '../../components/Form';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { authDestination, emailPattern, usePageForm } from './shared';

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
