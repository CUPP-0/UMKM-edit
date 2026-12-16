import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, LayoutGrid, Store, MapPin, ShieldCheck, Phone, ChevronRight, LockKeyhole, X } from 'lucide-react';
import { useAuth, useBusinessStatus } from '../context/AuthContext.jsx';

const ROLE_LABEL = (u) => (u.role === 'admin' ? 'Administrator' : u.account_type === 'konsumen' ? 'Konsumen' : 'Pelaku Usaha');

const initials = (name = '?') => name.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

export function Avatar({ user, size = 40, className = '' }) {
  const [broken, setBroken] = useState(false);
  const src = user.avatar_url ?? user.photo_url;
  return src && !broken ? (
    <img src={src} alt="" onError={() => setBroken(true)} style={{ width: size, height: size }} className={`rounded-full object-cover ${className}`} />
  ) : (
    <span style={{ width: size, height: size, fontSize: size * 0.38 }} className={`rounded-full bg-navy-800 text-yellow-500 font-heading font-extrabold flex items-center justify-center select-none ${className}`} aria-hidden="true">
      {initials(user.name)}
    </span>
  );
}

// avatar pojok kanan atas; tombol Keluar sengaja hanya ada di dalam pop-up
export default function ProfileMenu({ className = '', logoutTo = '/' }) {
  const { user, logout, changePassword } = useAuth();
  const { hasBusiness } = useBusinessStatus();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  const links = user.role === 'admin'
    ? [
      { to: '/admin', icon: LayoutGrid, label: 'Dashboard Admin' },
      { to: '/admin/peta', icon: ShieldCheck, label: 'Peta Komando' },
    ]
    : user.account_type === 'konsumen'
      ? [
        { to: '/explore', icon: MapPin, label: 'Peta Usaha' },
        { to: '/akun', icon: LayoutGrid, label: 'Akun Konsumen' },
      ]
      : [
        { to: '/explore', icon: MapPin, label: 'Peta Usaha' },
        hasBusiness
          ? { to: '/dashboard', icon: LayoutGrid, label: 'Dashboard' }
          : { to: '/daftar-usaha', icon: Store, label: 'Daftar Usaha' },
      ];

  const doLogout = () => {
    setOpen(false);
    logout();
    navigate(logoutTo);
  };

  return (
    <div ref={rootRef} className={`relative pointer-events-auto ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu profil ${user.name}`}
        title={user.name}
        className={`block rounded-full focus-visible:rounded-full shadow-lg shadow-navy-900/20 ring-2 transition-all ${open ? 'ring-yellow-500' : 'ring-white hover:ring-yellow-500'}`}
      >
        <Avatar user={user} size={42} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-[calc(100%+10px)] z-[1300] w-72 bg-white text-navy-800 rounded-2xl shadow-2xl shadow-navy-900/25 border border-blue-200 overflow-hidden"
          >
            <div className="flex flex-col items-center text-center px-5 pt-5 pb-4 bg-blue-50 border-b border-blue-200">
              <Avatar user={user} size={64} className="ring-4 ring-white shadow" />
              <p className="font-heading font-bold text-base mt-3 truncate max-w-full">Halo, {user.name.replace(/\s*\(.*?\)/, '').split(' ')[0]}!</p>
              <p className="text-sm text-navy-700 truncate max-w-full">{user.name}</p>
              <span className="mt-2 inline-flex items-center gap-1 bg-navy-800 text-yellow-500 text-[11px] font-bold px-2.5 py-1 rounded-full">
                {user.role === 'admin' ? <ShieldCheck size={11} /> : <Store size={11} />}
                {ROLE_LABEL(user)}
              </span>
              {user.phone && (
                <p className="flex items-center gap-1 text-xs text-navy-500 mt-2"><Phone size={11} /> {user.phone}</p>
              )}
            </div>

            <div className="p-1.5 text-sm font-semibold">
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-50 transition-colors"
                >
                  <l.icon size={16} className="text-navy-500" />
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight size={14} className="text-navy-500" />
                </Link>
              ))}
            </div>

            <div className="p-1.5 border-t border-blue-200">
              <button
                type="button"
                role="menuitem"
                onClick={() => { setOpen(false); setPasswordOpen(true); setPasswordError(''); setPasswordMessage(''); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-50 transition-colors"
              >
                <LockKeyhole size={16} className="text-navy-500" /> Ganti Password
                <ChevronRight size={14} className="ml-auto text-navy-500" />
              </button>
            </div>
            <div className="p-1.5 border-t border-blue-200">
              <button
                type="button"
                role="menuitem"
                onClick={doLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-danger hover:bg-danger/10 transition-colors"
              >
                <LogOut size={16} /> Keluar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {passwordOpen && (
          <motion.div className="fixed inset-0 z-[1600] flex items-center justify-center bg-navy-900/55 p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.section role="dialog" aria-modal="true" aria-labelledby="change-password-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
              className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-navy-800"><LockKeyhole size={20} /></span>
                <div className="min-w-0 flex-1">
                  <h2 id="change-password-title" className="font-heading text-lg font-extrabold">Ganti Password</h2>
                  <p className="mt-1 text-xs leading-relaxed text-navy-500">Perbarui keamanan akun {user.role === 'admin' ? 'admin' : user.account_type === 'konsumen' ? 'konsumen' : 'pelaku usaha'} kamu.</p>
                </div>
                <button type="button" onClick={() => setPasswordOpen(false)} className="rounded-lg p-1.5 text-navy-500 hover:bg-blue-50" aria-label="Tutup"><X size={18} /></button>
              </div>
              <form className="mt-5 space-y-3" onSubmit={async (e) => {
                e.preventDefault(); setPasswordError(''); setPasswordMessage('');
                if (newPassword !== confirmPassword) { setPasswordError('Konfirmasi password baru tidak sama.'); return; }
                if (newPassword.length < 8 || !/\p{L}/u.test(newPassword) || !/\d/.test(newPassword)) { setPasswordError('Password minimal 8 karakter dan harus memuat huruf serta angka.'); return; }
                setPasswordBusy(true);
                try {
                  await changePassword(currentPassword, newPassword);
                  setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
                  setPasswordMessage('Password berhasil diganti. Sesi akun ini diperbarui.');
                } catch (err) { setPasswordError(err.response?.data?.message ?? 'Password gagal diganti. Coba lagi.'); }
                finally { setPasswordBusy(false); }
              }}>
                <label className="block text-xs font-semibold text-navy-700">Password saat ini
                  <input required type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-blue-200 px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
                </label>
                <label className="block text-xs font-semibold text-navy-700">Password baru
                  <input required type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-blue-200 px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
                </label>
                <label className="block text-xs font-semibold text-navy-700">Konfirmasi password baru
                  <input required type="password" autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-blue-200 px-3.5 py-3 text-sm outline-none focus:border-navy-700" />
                </label>
                <p className="text-[11px] text-navy-500">Minimal 8 karakter, terdiri dari huruf dan angka.</p>
                {passwordError && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2.5 text-xs text-danger">{passwordError}</p>}
                {passwordMessage && <p role="status" className="rounded-xl bg-blue-50 px-3 py-2.5 text-xs font-semibold text-navy-800">{passwordMessage}</p>}
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setPasswordOpen(false)} className="flex-1 rounded-xl border border-blue-200 px-4 py-3 text-sm font-bold text-navy-700 hover:bg-blue-50">Tutup</button>
                  <button type="submit" disabled={passwordBusy || Boolean(passwordMessage)} className="flex-1 rounded-xl bg-navy-800 px-4 py-3 text-sm font-bold text-white hover:bg-navy-700 disabled:opacity-60">
                    {passwordBusy ? 'Menyimpan…' : 'Simpan Password'}
                  </button>
                </div>
              </form>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
