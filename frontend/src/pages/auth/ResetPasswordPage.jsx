import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/Shell';
import { Field, FormError, SubmitButton } from '../../components/Form';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { PasswordStrength, password, usePageForm } from './shared';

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
