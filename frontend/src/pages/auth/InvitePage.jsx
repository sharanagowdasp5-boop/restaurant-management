import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/Shell';
import { Field, FormError, SubmitButton } from '../../components/Form';
import { api, getErrorMessage } from '../../lib/api';
import { PasswordStrength, password, usePageForm } from './shared';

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
