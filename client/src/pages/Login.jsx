import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Check, CircleAlert, AtSign, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import AuthShell from '../components/auth/AuthShell.jsx';
import { gsap, useGSAP, useMagnetic, prefersReducedMotion, EASE_OUT } from '../lib/gsap.js';

// input berlabel mengambang: label kecil naik ketika terisi atau difokus
export function FloatField({ id, label, icon: Icon, invalid, children, trailing }) {
  return (
    <div className={`group relative flex items-center gap-3 rounded-2xl border bg-white px-4 h-[3.75rem] transition-[border-color,box-shadow] duration-300
      ${invalid ? 'border-danger shadow-[0_0_0_4px_rgba(224,82,82,.12)]' : 'border-blue-200 focus-within:border-navy-700 focus-within:shadow-[0_0_0_4px_rgba(15,30,61,.08)]'}`}>
      <Icon size={18} className={`shrink-0 transition-colors ${invalid ? 'text-danger' : 'text-navy-500 group-focus-within:text-navy-800'}`} />
      <div className="relative flex-1 h-full">
        {children}
        <label htmlFor={id} className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-sm text-navy-500 transition-all duration-200
          peer-focus:top-[0.95rem] peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-navy-700
          peer-[:not(:placeholder-shown)]:top-[0.95rem] peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold">
          {label}
        </label>
      </div>
      {trailing}
    </div>
  );
}

const inputCls = 'peer absolute inset-0 w-full bg-transparent pt-5 text-[15px] text-navy-800 outline-none placeholder-transparent';

export default function Login() {
  const { login, requestPasswordReset, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('idle');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const formRef = useRef(null);
  const btnRef = useMagnetic(0.25);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    gsap.from('[data-enter]', { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.07, ease: EASE_OUT, delay: 0.25 });
  }, { scope: formRef });

  const shake = () => {
    if (prefersReducedMotion()) return;
    gsap.to(formRef.current.querySelector('[data-fields]'), { duration: 0.5, ease: 'none', keyframes: { x: [0, -10, 9, -6, 4, 0] } });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'loading' || status === 'success') return;
    setError(null);
    if (!phone.trim() || !password) {
      setError('Isi nomor HP atau email, dan password.');
      shake();
      return;
    }
    setStatus('loading');
    try {
      const u = await login(phone, password);
      setStatus('success');
      // jeda singkat agar konfirmasi berhasil sempat terlihat sebelum pindah halaman
      setTimeout(() => navigate(u.landing ?? (u.role === 'admin' ? '/admin' : '/'), { replace: true }), prefersReducedMotion() ? 0 : 650);
    } catch (err) {
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED' && err.response.data.email) {
        navigate('/register', { state: { verificationEmail: err.response.data.email } });
        return;
      }
      setStatus('idle');
      setError(err.response?.status === 401 ? 'Nomor HP, email, atau kata sandi tidak cocok. Coba email terdaftar atau pilih Lupa Password.' : err.response?.data?.message
        ?? (err.response ? 'Login gagal. Coba lagi.' : 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.'));
      shake();
    }
  };

  const loading = status === 'loading';
  const success = status === 'success';

  return (
    <AuthShell
      title="Temukan yang lokal."
      accent="Simpan yang kamu suka."
      subtitle="Masuk untuk menyimpan usaha favorit, melihat kembali riwayat kunjungan, dan mendapatkan info promo serta kabar terbaru dari usaha pilihanmu."
    >
      <div ref={formRef}>
        <p data-enter className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-navy-500">
          <span className="w-6 h-px bg-navy-500" /> Masuk akun
        </p>
        <h1 data-enter className="isolate font-heading font-extrabold text-3xl sm:text-[2.15rem] leading-tight tracking-tight mt-3">
          Masuk ke <span className="relative whitespace-nowrap">PesanLokal<span className="absolute left-0 right-0 bottom-1 h-2.5 bg-yellow-500/60 -z-10 rounded-sm" /></span>
        </h1>
        <p data-enter className="text-sm text-navy-500 mt-2">Masuk dengan email atau nomor HP dan password akun PesanLokal.</p>

        <form onSubmit={submit} noValidate className="mt-8">
          <div data-fields className="space-y-3.5">
            <div data-enter>
              <FloatField id="login-phone" label="Nomor HP atau email" icon={AtSign} invalid={Boolean(error) && !phone.trim()}>
                <input id="login-phone" value={phone} onChange={(e) => { setPhone(e.target.value); setError(null); }}
                  placeholder=" " autoComplete="username" className={inputCls} disabled={loading || success} />
              </FloatField>
            </div>
            <div data-enter>
              <FloatField id="login-password" label="Password" icon={Lock} invalid={Boolean(error) && !password}
                trailing={(
                  <button type="button" onClick={() => setShowPw((v) => !v)} className="shrink-0 text-navy-500 hover:text-navy-800 p-2 -m-2 rounded-lg transition-colors" aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}>
                    {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                )}>
                <input id="login-password" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }}
                  placeholder=" " autoComplete="current-password" className={inputCls} disabled={loading || success} />
              </FloatField>
            </div>
          </div>

          <div className="mt-2 flex justify-end">
            <button type="button" onClick={() => {
              setForgotOpen(v => !v); setResetError(''); setResetMessage('');
              if (!resetEmail && phone.includes('@')) setResetEmail(phone.trim());
            }} className="text-xs font-bold text-navy-700 underline decoration-blue-300 underline-offset-4 hover:text-navy-900">
              Lupa Password?
            </button>
          </div>

          {forgotOpen && (
            <section className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <p className="font-heading text-sm font-bold">{resetSent ? 'Buat password baru' : 'Pulihkan akun'}</p>
              <p className="mt-1 text-xs leading-relaxed text-navy-500">{resetSent
                ? 'Masukkan kode OTP dari email dan tentukan password baru.'
                : 'Masukkan email terdaftar. Kami akan mengirim kode OTP untuk verifikasi.'}</p>
              <label className="mt-3 block text-xs font-semibold text-navy-700">Email akun
                <input type="email" required value={resetEmail} onChange={e => setResetEmail(e.target.value)} disabled={resetSent}
                  placeholder="nama@email.com" className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
              </label>
              {resetSent && <>
                <label className="mt-3 block text-xs font-semibold text-navy-700">Kode OTP
                  <input required inputMode="numeric" maxLength={6} value={resetOtp} onChange={e => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digit kode" className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-3 text-sm tracking-[0.25em] outline-none focus:border-navy-700" />
                </label>
                <label className="mt-3 block text-xs font-semibold text-navy-700">Password baru
                  <input required type="password" autoComplete="new-password" value={resetNewPassword} onChange={e => setResetNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter, huruf dan angka" className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
                </label>
                <label className="mt-3 block text-xs font-semibold text-navy-700">Konfirmasi password baru
                  <input required type="password" autoComplete="new-password" value={resetConfirmPassword} onChange={e => setResetConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru" className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
                </label>
              </>}
              {resetError && <p role="alert" className="mt-3 rounded-xl bg-danger/10 px-3 py-2.5 text-xs text-danger">{resetError}</p>}
              {resetMessage && <p role="status" className="mt-3 rounded-xl bg-white px-3 py-2.5 text-xs font-semibold text-navy-800">{resetMessage}</p>}
              {resetSent && (
                <button type="button" disabled={resetBusy} onClick={async () => {
                  setResetError(''); setResetMessage(''); setResetBusy(true);
                  try { const result = await requestPasswordReset(resetEmail.trim()); setResetMessage(result.message); }
                  catch (err) { setResetError(err.response?.data?.message ?? 'Kode gagal dikirim ulang. Coba lagi nanti.'); }
                  finally { setResetBusy(false); }
                }} className="mt-2 text-xs font-bold text-navy-700 underline decoration-blue-300 underline-offset-4 disabled:opacity-50">
                  Kirim ulang kode OTP
                </button>
              )}
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => { setForgotOpen(false); setResetSent(false); }} className="flex-1 rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-navy-700">Batal</button>
                <button type="button" disabled={resetBusy} onClick={async () => {
                  setResetError(''); setResetMessage('');
                  if (!resetEmail.trim()) { setResetError('Masukkan email akun.'); return; }
                  if (!resetSent) {
                    setResetBusy(true);
                    try { const result = await requestPasswordReset(resetEmail.trim()); setResetSent(true); setResetMessage(result.message); }
                    catch (err) { setResetError(err.response?.data?.message ?? 'Kode pemulihan gagal dikirim. Coba lagi.'); }
                    finally { setResetBusy(false); }
                    return;
                  }
                  if (resetOtp.length !== 6) { setResetError('Masukkan OTP 6 digit.'); return; }
                  if (resetNewPassword !== resetConfirmPassword) { setResetError('Konfirmasi password tidak sama.'); return; }
                  if (resetNewPassword.length < 8 || !/\p{L}/u.test(resetNewPassword) || !/\d/.test(resetNewPassword)) { setResetError('Password minimal 8 karakter dan harus memuat huruf serta angka.'); return; }
                  setResetBusy(true);
                  try {
                    const result = await resetPassword(resetEmail.trim(), resetOtp, resetNewPassword);
                    setResetMessage(result.message); setResetOtp(''); setResetNewPassword(''); setResetConfirmPassword('');
                    setResetSent(false);
                  } catch (err) { setResetError(err.response?.data?.message ?? 'OTP tidak valid atau sudah kedaluwarsa.'); }
                  finally { setResetBusy(false); }
                }} className="flex-1 rounded-xl bg-navy-800 px-3 py-2.5 text-xs font-bold text-white disabled:opacity-60">
                  {resetBusy ? 'Memproses…' : resetSent ? 'Reset Password' : 'Kirim Kode OTP'}
                </button>
              </div>
            </section>
          )}

          <div aria-live="assertive" className="min-h-0">
            {error && (
              <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-danger bg-danger/10 rounded-xl px-3.5 py-2.5 animate-page-in">
                <CircleAlert size={16} className="shrink-0 mt-0.5" /> {error}
              </p>
            )}
          </div>

          <div data-enter className="mt-6">
            <button
              ref={btnRef}
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className={`group relative w-full h-14 overflow-hidden rounded-2xl font-heading font-bold text-[15px] transition-colors duration-300 disabled:cursor-wait
                ${success ? 'bg-success text-white' : 'bg-navy-800 text-blue-50'}`}
            >
              {/* sapuan kuning dari bawah saat hover */}
              {!success && <span className="absolute inset-0 translate-y-full bg-yellow-500 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:translate-y-0" aria-hidden="true" />}
              <span className={`relative flex items-center justify-center gap-2 transition-colors duration-300 ${success ? '' : 'group-hover:text-navy-900'}`}>
                {success ? <><Check size={18} strokeWidth={3} /> Berhasil, mengalihkan…</>
                  : loading ? <><span className="w-4 h-4 rounded-full border-2 border-current border-r-transparent animate-spin" /> Memeriksa akun…</>
                    : <>Masuk <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" /></>}
              </span>
              {loading && <span className="absolute left-0 bottom-0 h-0.5 w-full bg-yellow-500 origin-left animate-[loadbar_1.2s_ease-in-out_infinite]" aria-hidden="true" />}
            </button>
          </div>
        </form>

        <div data-enter className="mt-8 flex items-center gap-3 text-xs text-navy-500">
          <span className="flex-1 h-px bg-blue-200" /> belum punya akun? <span className="flex-1 h-px bg-blue-200" />
        </div>
        <Link data-enter to="/register" className="mt-4 group flex items-center justify-between rounded-2xl border border-blue-200 bg-white hover:border-navy-700 px-4 py-3.5 transition-colors">
          <span>
            <span className="block text-sm font-heading font-bold">Buat akun baru — gratis</span>
            <span className="block text-xs text-navy-500">Daftar dengan email, verifikasi, lalu masuk.</span>
          </span>
          <span className="w-9 h-9 shrink-0 rounded-full bg-yellow-500 text-navy-900 flex items-center justify-center transition-transform duration-300 group-hover:rotate-[-45deg]">
            <ArrowRight size={16} />
          </span>
        </Link>
      </div>
    </AuthShell>
  );
}
