// Sign in with the same company code, username and password as the HR website / phone app.
import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { Banner, Button, Field } from '../components/ui';
import { APP_NAME, COMPANY_CODE } from '../config';
import { useAuth } from '../lib/auth';
import { readPref, writePref } from '../lib/storage';

export default function Login() {
  const { signIn, notice } = useAuth();
  const [company, setCompany] = useState(() => COMPANY_CODE || readPref('company'));
  const [askCompany, setAskCompany] = useState(() => !COMPANY_CODE);
  const [username, setUsername] = useState(() => readPref('username'));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !username.trim() || !password) {
      setError(!company.trim() ? 'Enter your company code.' : !username.trim() ? 'Enter your username.' : 'Enter your password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(company, username, password, shared ? 'shared' : 'device');
      writePref('company', company.trim());
      writePref('username', shared ? '' : username.trim());
    } catch (err) {
      setError((err as Error).message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login-hero">
        <img src={`${import.meta.env.BASE_URL}icons/wordmark.png`} alt="ApoCorp" width={210} height={55} className="login-logo" />
        <h1>{APP_NAME.replace(/^ApoCorp\s*/i, '') || APP_NAME}</h1>
        <p>Punch in, see your attendance, goals and leave.</p>
      </div>
      <form className="login-card" onSubmit={submit} noValidate>
        <h2>Sign in</h2>
        {notice && !error && <Banner tone="info">{notice}</Banner>}
        {error && <Banner tone="bad">{error}</Banner>}

        {askCompany ? (
          <Field label="Company code" htmlFor="company" hint="Your HR team gives you this code.">
            <input id="company" className="input" value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="text" enterKeyHint="next" />
          </Field>
        ) : (
          <p className="muted small company-line">
            Company: <strong>{company}</strong>{' '}
            <button type="button" className="link" onClick={() => setAskCompany(true)}>Different company?</button>
          </p>
        )}

        <Field label="Username" htmlFor="username">
          <input id="username" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </Field>

        <Field label="Password" htmlFor="password">
          <div className="input-wrap">
            <input id="password" className="input" type={showPassword ? 'text' : 'password'} value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" enterKeyHint="go" />
            <button type="button" className="input-action" onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
              <Icon name={showPassword ? 'eyeOff' : 'eye'} />
            </button>
          </div>
        </Field>

        <label className="check">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
          <span>
            This is a shared phone
            <small>Don’t stay signed in. Signs out when the browser closes or after 5 minutes without use.</small>
          </span>
        </label>

        <Button type="submit" size="lg" block busy={busy}>Sign in</Button>
        <p className="muted small center">Forgot your password? Ask your HR team to reset it.</p>
      </form>
    </div>
  );
}
