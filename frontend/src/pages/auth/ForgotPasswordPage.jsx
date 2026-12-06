import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/Shell';
import { Field, FormError, SubmitButton } from '../../components/Form';
import { api, getErrorMessage } from '../../lib/api';
import { usePageForm } from './shared';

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
