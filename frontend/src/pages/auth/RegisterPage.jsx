import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { AuthShell } from '../../components/Shell';
import { Field, FormError, InternationalPhoneField, SubmitButton } from '../../components/Form';
import { api, getErrorMessage } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import {
  authDestination,
  PasswordStrength,
  password,
  phone,
  RegistrationSuccess,
  TermsField,
  usePageForm,
} from './shared';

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
      const user = await loginWithGoogle(credential, true);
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
