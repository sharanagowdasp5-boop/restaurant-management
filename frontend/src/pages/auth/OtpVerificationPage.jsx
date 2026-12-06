import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { FormError } from '../../components/Form';
import { AuthShell } from '../../components/Shell';
import { useToast } from '../../components/Toast';

export function OtpVerificationPage() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { notify } = useToast();
  const submit = (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the six-digit demo code.');
      return;
    }
    setError('');
    notify('Demo code accepted. No account session was created.');
    navigate('/login');
  };
  return <AuthShell eyebrow="ONE MORE STEP" title={<>Verify your<br />email address.</>} backTo="/register" backLabel="Back to registration">
    <p className="auth-subtitle">Enter the 6-digit code from your message. OTP delivery and identity verification are not connected in this frontend demo.</p>
    <form className="form-stack" onSubmit={submit}>
      <label className="form-field"><span>Verification code</span><span className="ui-otp-field"><KeyRound size={17} /><input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" aria-label="Six-digit verification code" /></span></label>
      <FormError>{error}</FormError>
      <Button type="submit" className="button button-dark button-full">Verify demo code</Button>
      <button type="button" className="ui-text-action ui-center-action" onClick={() => { setCode(''); setError(''); }}>Clear code <ArrowLeft size={14} /></button>
    </form>
  </AuthShell>;
}
