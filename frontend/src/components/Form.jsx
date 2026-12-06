import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Controller } from 'react-hook-form';

const countries = [
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { code: 'PK', name: 'Pakistan', dialCode: '+92' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880' },
  { code: 'NP', name: 'Nepal', dialCode: '+977' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
  { code: 'IE', name: 'Ireland', dialCode: '+353' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'FR', name: 'France', dialCode: '+33' },
  { code: 'JP', name: 'Japan', dialCode: '+81' },
  { code: 'KR', name: 'South Korea', dialCode: '+82' },
  { code: 'BR', name: 'Brazil', dialCode: '+55' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27' },
];

function countryForPhone(value) {
  return [...countries]
    .sort((left, right) => right.dialCode.length - left.dialCode.length)
    .find((country) => value.startsWith(country.dialCode)) || countries[0];
}

export function InternationalPhoneInput({
  value = '',
  onChange,
  onBlur,
  inputRef,
  required = false,
  disabled = false,
  invalid = false,
  label = 'Mobile number',
}) {
  const [countryCode, setCountryCode] = useState(() => countryForPhone(value).code);
  const country = countries.find((entry) => entry.code === countryCode) || countries[0];
  const nationalNumber = value.startsWith(country.dialCode) ? value.slice(country.dialCode.length) : '';

  const updatePhone = (rawValue) => {
    const digits = rawValue.replace(/\D/g, '');
    if (rawValue.trim().startsWith('+')) {
      const internationalValue = `+${digits}`;
      const matchedCountry = countryForPhone(internationalValue);
      if (internationalValue.startsWith(matchedCountry.dialCode)) {
        setCountryCode(matchedCountry.code);
        onChange(`${matchedCountry.dialCode}${internationalValue.slice(matchedCountry.dialCode.length)}`);
        return;
      }
    }
    onChange(digits ? `${country.dialCode}${digits}` : '');
  };

  const changeCountry = (event) => {
    const nextCountry = countries.find((entry) => entry.code === event.target.value) || countries[0];
    setCountryCode(nextCountry.code);
    onChange(nationalNumber ? `${nextCountry.dialCode}${nationalNumber}` : '');
  };

  return <div className="international-phone-input" role="group" aria-label={label}>
    <select aria-label={`${label} country code`} value={country.code} onChange={changeCountry} disabled={disabled}>
      {countries.map((entry) => <option key={entry.code} value={entry.code}>{entry.name} ({entry.dialCode})</option>)}
    </select>
    <input
      type="tel"
      inputMode="tel"
      autoComplete="tel-national"
      aria-label={label}
      aria-invalid={invalid}
      placeholder="Local number"
      maxLength={15 - country.dialCode.replace(/\D/g, '').length}
      value={nationalNumber}
      onChange={(event) => updatePhone(event.target.value)}
      onBlur={onBlur}
      ref={inputRef}
      required={required}
      disabled={disabled}
    />
  </div>;
}

export function InternationalPhoneField({ label, name, control, error, required = false }) {
  return <div className="form-field">
    <span>{label}</span>
    <Controller
      control={control}
      name={name}
      render={({ field }) => <InternationalPhoneInput
        label={label}
        value={field.value || ''}
        onChange={field.onChange}
        onBlur={field.onBlur}
        inputRef={field.ref}
        required={required}
        invalid={Boolean(error)}
      />}
    />
    <span className="phone-field-hint">Choose a country and enter the number without its country code.</span>
    {error && <span className="field-error">{error.message}</span>}
  </div>;
}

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
