// src/pages/Login.jsx
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import logoImg from '../assets/apoCorp-logo.png'
import bannerImg from '../assets/dashboard-banner.png'

// 💡 LOGO SIZE: Adjust this value to make the logo larger or smaller (e.g. '65px', '75px', '85px')
const LOGO_HEIGHT = '120px'

export default function Login() {
  const { login, verifyTwoFactor, resendTwoFactor } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ company_code: '', username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // Two-step sign-in: after a right password, people who switched it on enter a code (Security page)
  const [twoFactor, setTwoFactor] = useState(null)
  const [code, setCode] = useState('')
  const [info, setInfo] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await login(form.company_code, form.username, form.password)
      if (result?.twoFactor) {
        setTwoFactor(result.twoFactor)
        setCode('')
        setInfo(result.twoFactor.method === 'email'
          ? `We e-mailed a 6-digit code to ${result.twoFactor.email_hint}.`
          : 'Open your authenticator app and enter the 6-digit code for ApoCorp ERP.')
        return
      }
      goHome(result)
    } catch (err) {
      setError(err?.response?.data?.error || 'Invalid credentials. Please verify your details.')
    } finally {
      setLoading(false)
    }
  }

  const goHome = role => navigate(role === 'manager' ? '/manager/dashboard' : '/employee/dashboard')

  const handleVerify = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      goHome(await verifyTwoFactor(twoFactor, code.trim()))
    } catch (err) {
      const msg = err?.response?.data?.error || 'That code did not work. Please try again.'
      setError(msg)
      if (/password again/i.test(msg)) { setTwoFactor(null); setForm(f => ({ ...f, password: '' })) }
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    try { setInfo((await resendTwoFactor(twoFactor)).message) } catch (err) { setError(err?.response?.data?.error || 'Could not send a new code.') }
  }

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      fontFamily: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
      backgroundColor: '#ffffff',
      overflow: 'hidden'
    }}>
      {/* ── LEFT HERO PANEL ── */}
      <div style={{
        flex: '1 1 52%',
        position: 'relative',
        backgroundImage: `url(${bannerImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '52px 64px',
        color: '#ffffff',
        overflow: 'hidden'
      }}>
        {/* Subtle Dark Overlay for Legibility */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(6, 15, 26, 0.40)',
          pointerEvents: 'none'
        }} />

        {/* Top-Left: ApoCorp Logo (Absolute to prevent pushing layout content) */}
        <div style={{ position: 'absolute', top: '48px', left: '64px', zIndex: 10 }}>
          <img
            src={logoImg}
            alt="ApoCorp Logo"
            style={{
              height: LOGO_HEIGHT,
              width: 'auto',
              objectFit: 'contain',
              display: 'block'
            }}
          />
        </div>

        {/* Center Hero Content (Perfectly Vertically Centered) */}
        <div style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '480px',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingTop: '60px',
          paddingBottom: '20px'
        }}>
          <div>
            <div style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '20px',
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#e2e8f0',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
              marginBottom: '18px',
              backdropFilter: 'blur(6px)'
            }}>
              ENTERPRISE PLATFORM
            </div>

            <h1 style={{
              fontSize: '34px',
              fontWeight: 800,
              lineHeight: '1.25',
              letterSpacing: '-0.02em',
              color: '#ffffff',
              margin: '0 0 16px 0',
              textShadow: '0 2px 10px rgba(0,0,0,0.3)'
            }}>
              Powering Industrial<br />Operations.
            </h1>

            <p style={{
              fontSize: '14.5px',
              lineHeight: '1.6',
              color: '#cbd5e1',
              margin: 0,
              fontWeight: 400,
              textShadow: '0 1px 4px rgba(0,0,0,0.3)'
            }}>
              A unified suite for Enquiries, Quotations, Engineering, Procurement, Finance and Logistics.
            </p>
          </div>
        </div>

        {/* Bottom Feature Tags */}
        <div style={{
          position: 'relative',
          zIndex: 10,
          fontSize: '11.5px',
          color: '#94a3b8',
          letterSpacing: '0.5px',
          paddingTop: '20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.15)'
        }}>
          Sales &amp; Quotations &nbsp;•&nbsp; Engineering &nbsp;•&nbsp; Procurement &nbsp;•&nbsp; Finance &nbsp;•&nbsp; Quality &nbsp;•&nbsp; Logistics
        </div>
      </div>

      {/* ── RIGHT SIGN IN FORM PANEL ── */}
      <div style={{
        flex: '1 1 48%',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '48px 56px',
        boxSizing: 'border-box'
      }}>
        {/* Top-Right: Lowercase erp44 Dark Brand Badge */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 16px',
            borderRadius: '20px',
            backgroundColor: '#0F172A',
            border: '1px solid #1E293B',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.15)',
            userSelect: 'none'
          }}>
            {/* Dark Mode Glowing Pulse Dot */}
            <span style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              backgroundColor: '#38BDF8',
              boxShadow: '0 0 8px #38BDF8',
              display: 'inline-block'
            }} />
            
            {/* Lowercase erp44 Typography */}
            <span style={{
              fontSize: '15px',
              fontWeight: 800,
              letterSpacing: '1px',
              fontFamily: "'Inter', system-ui, sans-serif",
              display: 'inline-flex',
              alignItems: 'center'
            }}>
              <span style={{ color: '#F8FAFC', fontWeight: 800 }}>
                erp
              </span>
              <span style={{
                background: 'linear-gradient(135deg, #38BDF8 0%, #818CF8 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontWeight: 900,
                marginLeft: '1px'
              }}>
                44
              </span>
            </span>
          </div>
        </div>

        {/* Form Container */}
        <div style={{
          width: '100%',
          maxWidth: '380px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '26px'
        }}>
          {twoFactor ? (
            <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <h2 style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>Two-step verification</h2>
                <p style={{ fontSize: '13.5px', color: '#64748b', margin: 0, lineHeight: '1.5' }}>{info}</p>
              </div>
              {error && (
                <div role="alert" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '12px 14px', color: '#dc2626', fontSize: '13px' }}>{error}</div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label htmlFor="otp" style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>Verification code</label>
                <input id="otp" autoFocus value={code} onChange={e => { setCode(e.target.value); setError('') }} inputMode="text" autoComplete="one-time-code"
                  placeholder="123456" maxLength={12} required
                  style={{ width: '100%', height: '48px', padding: '0 14px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '20px', letterSpacing: '6px',
                    textAlign: 'center', color: '#0f172a', boxSizing: 'border-box', outline: 'none', fontVariantNumeric: 'tabular-nums' }} />
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>Lost your phone? Type one of your backup codes instead (like abcd-2345).</span>
              </div>
              <button type="submit" disabled={loading || !code.trim()}
                style={{ width: '100%', height: '46px', backgroundColor: loading ? '#64748b' : '#122C41', color: '#fff', border: 'none', borderRadius: '8px',
                  fontSize: '15px', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', opacity: code.trim() ? 1 : 0.7 }}>
                {loading ? 'Checking…' : 'Verify and sign in'}
              </button>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                <button type="button" onClick={() => { setTwoFactor(null); setError(''); setForm(f => ({ ...f, password: '' })) }}
                  style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}>← Back</button>
                {twoFactor.method === 'email' && (
                  <button type="button" onClick={handleResend} style={{ background: 'none', border: 'none', color: '#1e88e5', fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                    Send a new code
                  </button>
                )}
              </div>
            </form>
          ) : (<>
          {/* Header */}
          <div>
            <h2 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: '#0f172a',
              margin: '0 0 6px 0',
              letterSpacing: '-0.02em'
            }}>
              Sign in
            </h2>
            <p style={{
              fontSize: '13.5px',
              color: '#64748b',
              margin: 0,
              lineHeight: '1.4'
            }}>
              Use the company code your administrator gave you.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              padding: '12px 14px',
              color: '#dc2626',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px'
            }}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ flexShrink: 0, marginTop: '1px' }}>
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Company Code */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                Company code
              </label>
              <input
                type="text"
                name="company_code"
                value={form.company_code}
                onChange={handleChange}
                placeholder="e.g. apocorp"
                required
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '14px',
                  color: '#0f172a',
                  backgroundColor: '#ffffff',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s, box-shadow 0.2s'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#122C41'
                  e.target.style.boxShadow = '0 0 0 3px rgba(18, 44, 65, 0.1)'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#cbd5e1'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                Username
              </label>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="e.g. manager1 or admin"
                required
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '0 14px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  fontSize: '14px',
                  color: '#0f172a',
                  backgroundColor: '#f8fafc',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s, box-shadow 0.2s'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#122C41'
                  e.target.style.boxShadow = '0 0 0 3px rgba(18, 44, 65, 0.1)'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#cbd5e1'
                  e.target.style.boxShadow = 'none'
                }}
              />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                Password
              </label>
              <div style={{ position: 'relative', width: '100%' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  required
                  style={{
                    width: '100%',
                    height: '44px',
                    padding: '0 40px 0 14px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    fontSize: '14px',
                    color: '#0f172a',
                    backgroundColor: '#f8fafc',
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.2s, box-shadow 0.2s'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#122C41'
                    e.target.style.boxShadow = '0 0 0 3px rgba(18, 44, 65, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#cbd5e1'
                    e.target.style.boxShadow = 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#64748b',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    {showPassword ? (
                      <path d="M13.875 18.825A10.05 10.05 0 0112 19c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19M1 1l22 22" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <>
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                height: '46px',
                marginTop: '6px',
                backgroundColor: loading ? '#64748b' : '#122C41',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(18, 44, 65, 0.2)',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = '#1e3a5f'
              }}
              onMouseOut={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = '#122C41'
              }}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid #ffffff',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }} />
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </button>

            {/* Forgot Password Link */}
            <div style={{ textAlign: 'center', marginTop: '2px' }}>
              <Link
                to="/forgot-password"
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#64748b',
                  textDecoration: 'none',
                  transition: 'color 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.color = '#122C41'}
                onMouseOut={(e) => e.currentTarget.style.color = '#64748b'}
              >
                Forgot password?
              </Link>
            </div>
          </form>
          </>)}
        </div>

        {/* Bottom Spacer */}
        <div style={{ height: '20px' }} />
      </div>
    </div>
  )
}