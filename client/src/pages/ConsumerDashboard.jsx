import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Bell, Heart, History, MapPin, UserRound, LogOut, Trash2, Store, Tag, Clock3, Save, Loader2, ChevronRight, Pencil, Mail, Phone, ShieldCheck } from 'lucide-react';
import ProfileMenu, { Avatar } from '../components/ProfileMenu.jsx';
import { useAuth, authHeader } from '../context/AuthContext.jsx';

const historyKey = id => `pl_visit_history_${id}`;
const readHistory = id => {
  try { return JSON.parse(localStorage.getItem(historyKey(id)) || '[]').slice(0, 30); }
  catch { return []; }
};
const when = value => value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '';

function BusinessCard({ business, onRemove, removable = false }) {
  return (
    <article className="flex gap-3 rounded-2xl border border-blue-200 bg-white p-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-blue-50 flex items-center justify-center text-2xl">
        {(business.photo_url || business.photo) ? <img src={business.photo_url || business.photo} alt="" className="h-full w-full object-cover" /> : '📍'}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-heading font-bold text-sm text-navy-800">{business.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-navy-500">{business.address || business.category || 'Usaha lokal'}</p>
        {business.visited_at && <p className="mt-2 text-[11px] text-navy-500">Dilihat {when(business.visited_at)}</p>}
        <div className="mt-2 flex items-center gap-3">
          <Link to={`/explore?usaha=${business.id}`} className="text-xs font-bold text-navy-700 hover:text-yellow-600">Lihat usaha</Link>
          {removable && <button type="button" onClick={() => onRemove(business.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-danger"><Trash2 size={12}/> Hapus favorit</button>}
        </div>
      </div>
    </article>
  );
}

const TABS = [
  { id: 'favorites', label: 'Favorit', icon: Heart },
  { id: 'history', label: 'Riwayat', icon: History },
  { id: 'notifications', label: 'Notifikasi', icon: Bell },
  { id: 'profile', label: 'Profil', icon: UserRound },
];

export default function ConsumerDashboard() {
  const { user, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('favorites');
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState(() => readHistory(user?.id));
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [fav, notif] = await Promise.all([
        axios.get('/api/favorites', { headers: authHeader() }),
        axios.get('/api/favorites/notifications', { headers: authHeader() }),
      ]);
      setFavorites(Array.isArray(fav.data) ? fav.data : []);
      setNotifications(Array.isArray(notif.data) ? notif.data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Data akun belum berhasil dimuat. Coba muat ulang.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user?.id]);
  useEffect(() => {
    const sync = () => setHistory(readHistory(user?.id));
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [user?.id]);

  const removeFavorite = async id => {
    try {
      await axios.delete(`/api/favorites/${id}`, { headers: authHeader() });
      setFavorites(items => items.filter(item => item.id !== id));
    } catch (err) { setError(err.response?.data?.message || 'Favorit gagal dihapus.'); }
  };

  const saveProfile = async e => {
    e.preventDefault(); setSaving(true); setMessage(''); setError('');
    try {
      await axios.patch('/api/auth/me', { name: name.trim(), phone: phone.trim() }, { headers: authHeader() });
      await refreshProfile();
      setMessage('Profil berhasil diperbarui.');
    } catch (err) { setError(err.response?.data?.message || 'Profil gagal disimpan.'); }
    finally { setSaving(false); }
  };

  const signOut = async () => { await logout(); navigate('/'); };

  return (
    <div className="min-h-dvh bg-blue-50 font-body text-navy-800">
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-heading text-lg font-extrabold"><span className="rounded-full bg-yellow-500 p-1.5"><MapPin size={16}/></span>PesanLokal<span className="text-yellow-500">.</span></Link>
          <span className="hidden text-xs font-semibold text-navy-500 sm:block">Akun Konsumen</span>
          <div className="ml-auto flex items-center gap-3"><Link to="/explore" className="text-sm font-bold text-navy-700 hover:text-yellow-600">Peta Usaha</Link><ProfileMenu /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        {tab === 'profile' ? (
          <div className="mx-auto max-w-2xl">
            <div className="mb-5 flex items-center justify-between">
              <button type="button" onClick={() => { setTab('favorites'); setEditingProfile(false); setError(''); setMessage(''); }} className="inline-flex items-center gap-2 text-sm font-semibold text-navy-600 hover:text-navy-900"><ArrowLeft size={17}/> Kembali</button>
              <h1 className="text-base font-extrabold text-navy-800">Profil Saya</h1>
              <span className="w-16" />
            </div>
            <div className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm">
              <div className="bg-navy-800 px-6 py-8 text-center text-white">
                <div className="mx-auto w-fit rounded-full border-4 border-white/20"><Avatar user={user} size={88}/></div>
                <h2 className="mt-3 font-heading text-xl font-extrabold">{user?.name}</h2>
                <p className="mt-1 text-sm text-blue-200">{user?.email}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-yellow-400"><ShieldCheck size={13}/> Akun Konsumen</span>
              </div>
              <div className="p-5 sm:p-6">
                {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">{error}</p>}
                {message && <p role="status" className="mb-4 rounded-xl bg-green-50 px-3 py-2.5 text-xs font-semibold text-green-700">{message}</p>}
                {!editingProfile ? (
                  <>
                    <div className="mb-3 flex items-center justify-between"><h3 className="font-heading text-base font-extrabold">Informasi Pribadi</h3><button type="button" onClick={() => { setName(user?.name || ''); setPhone(user?.phone || ''); setEditingProfile(true); setMessage(''); setError(''); }} className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 px-3 py-2 text-xs font-bold text-navy-700 hover:bg-blue-50"><Pencil size={13}/> Edit</button></div>
                    <div className="divide-y divide-blue-100">
                      <ProfileInfo icon={UserRound} label="Nama lengkap" value={user?.name}/>
                      <ProfileInfo icon={Mail} label="Email" value={user?.email}/>
                      <ProfileInfo icon={Phone} label="Nomor HP" value={user?.phone || 'Belum ditambahkan'}/>
                    </div>
                    <div className="mt-6 space-y-2">
                      <p className="px-1 text-xs font-bold uppercase tracking-wider text-navy-400">Akun & preferensi</p>
                      <Link to="/daftar-usaha" className="flex items-center gap-3 rounded-2xl border border-blue-100 px-4 py-3.5 hover:bg-blue-50">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-100 text-yellow-700"><Store size={18}/></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Daftarkan Usaha</span><span className="mt-0.5 block text-xs text-navy-500">Mulai hadirkan usahamu di PesanLokal</span></span><ChevronRight size={17} className="text-navy-400"/>
                      </Link>
                      <div className="flex items-center gap-3 rounded-2xl border border-blue-100 px-4 py-3.5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-navy-600"><ShieldCheck size={18}/></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Keamanan akun</span><span className="mt-0.5 block text-xs text-navy-500">Email terverifikasi dan kata sandi terlindungi</span></span><span className="text-[10px] font-bold text-success">Aktif</span>
                      </div>
                    </div>
                    <button type="button" onClick={signOut} className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl border border-red-100 py-3.5 text-sm font-bold text-red-600 hover:bg-red-50"><LogOut size={17}/> Keluar dari akun</button>
                  </>
                ) : (
                  <form onSubmit={saveProfile} className="space-y-4">
                    <div><h3 className="font-heading text-base font-extrabold">Edit Profil</h3><p className="mt-1 text-xs text-navy-500">Perbarui informasi akun PesanLokal kamu.</p></div>
                    <label className="block text-xs font-bold text-navy-700">Nama lengkap<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-blue-200 px-3.5 py-3 text-sm outline-none focus:border-navy-700"/></label>
                    <label className="block text-xs font-bold text-navy-700">Nomor HP<input required value={phone} onChange={e=>setPhone(e.target.value)} className="mt-1.5 w-full rounded-xl border border-blue-200 px-3.5 py-3 text-sm outline-none focus:border-navy-700"/></label>
                    <label className="block text-xs font-bold text-navy-700">Email akun<input readOnly value={user?.email || ''} className="mt-1.5 w-full rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-sm text-navy-500"/></label>
                    <div className="flex gap-2 pt-2"><button type="button" onClick={() => { setEditingProfile(false); setName(user?.name || ''); setPhone(user?.phone || ''); }} className="flex-1 rounded-xl border border-blue-200 py-3 text-sm font-bold text-navy-700">Batal</button><button disabled={saving} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-navy-800 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} Simpan</button></div>
                  </form>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div><Link to="/" className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-navy-500"><ArrowLeft size={13}/> Beranda</Link><p className="text-xs font-bold uppercase tracking-[.18em] text-navy-500">Ruang konsumen</p><h1 className="mt-1 font-heading text-3xl font-extrabold">Halo, {user?.name?.split(' ')[0] || 'Teman Lokal'}!</h1><p className="mt-1 text-sm text-navy-500">Simpan tempat pilihanmu dan ikuti kabar terbaru dari usaha lokal.</p></div>
              <Link to="/daftar-usaha" className="inline-flex items-center gap-2 rounded-xl bg-yellow-500 px-3 py-2 text-xs font-bold text-navy-900 hover:bg-yellow-400"><Store size={14}/> Daftarkan Usaha</Link>
            </div>
            <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
              <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-blue-200 bg-white p-2 lg:block lg:h-fit lg:space-y-1">
                {TABS.filter(item => item.id !== 'profile').map(item => <button key={item.id} type="button" onClick={() => { setTab(item.id); setError(''); setMessage(''); }} className={\`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition-colors lg:w-full \${tab === item.id ? 'bg-navy-800 text-white' : 'text-navy-600 hover:bg-blue-50'}\`}><item.icon size={17}/>{item.label}{item.id === 'notifications' && notifications.length > 0 && <span className="ml-auto rounded-full bg-yellow-500 px-2 py-0.5 text-[10px] text-navy-900">{notifications.length}</span>}</button>)}
                <button type="button" onClick={() => { setTab('profile'); setError(''); setMessage(''); }} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-navy-600 transition-colors hover:bg-blue-50 lg:w-full"><UserRound size={17}/> Profil</button>
              </nav>
              <section className="min-h-[420px] rounded-3xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="font-heading text-xl font-extrabold">{TABS.find(item => item.id === tab)?.label}</h2><p className="mt-1 text-xs text-navy-500">{tab === 'favorites' ? 'Usaha yang kamu simpan.' : tab === 'history' ? 'Usaha yang pernah kamu buka dari perangkat ini.' : 'Promo dan pembaruan dari usaha favorit.'}</p></div><button type="button" onClick={load} className="text-xs font-bold text-navy-600 hover:text-navy-900">Muat ulang</button></div>
                {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">{error}</p>}
                {tab === 'favorites' && (loading ? <div className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-24 animate-pulse rounded-2xl bg-blue-50"/>)}</div> : favorites.length ? <div className="grid gap-3 sm:grid-cols-2">{favorites.map(b=><BusinessCard key={b.id} business={b} removable onRemove={removeFavorite}/>)}</div> : <Empty icon={Heart} title="Belum ada usaha favorit" text="Ketuk ikon hati pada halaman detail usaha untuk menyimpannya di sini."/>)}
                {tab === 'history' && (history.length ? <div className="grid gap-3 sm:grid-cols-2">{history.map(b=><BusinessCard key={b.id} business={b}/>)}</div> : <Empty icon={History} title="Belum ada riwayat kunjungan" text="Buka detail usaha dari Peta Usaha. Tempat yang kamu lihat akan muncul di sini."/>)}
                {tab === 'notifications' && (loading ? <div className="space-y-3">{[1,2].map(i=><div key={i} className="h-20 animate-pulse rounded-2xl bg-blue-50"/>)}</div> : notifications.length ? <div className="space-y-3">{notifications.map(n=><article key={n.id} className="flex gap-3 rounded-2xl border border-blue-200 p-4"><span className={\`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl \${n.type === 'promo' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-navy-700'}\`}>{n.type === 'promo' ? <Tag size={18}/> : <Bell size={18}/>}</span><div className="min-w-0 flex-1"><p className="text-sm font-bold">{n.type === 'promo' ? 'Promo usaha favorit' : 'Informasi usaha diperbarui'}</p><p className="mt-1 text-sm text-navy-700">{n.name}{n.promo ? \` — \${n.promo}\` : ''}</p><p className="mt-1 text-[11px] text-navy-500"><Clock3 size={11} className="mr-1 inline"/>{when(n.updated_at)}</p><Link to={\`/explore?usaha=\${n.id}\`} className="mt-2 inline-block text-xs font-bold text-navy-700">Lihat usaha →</Link></div></article>)}</div> : <Empty icon={Bell} title="Belum ada notifikasi" text="Promo dan informasi baru dari usaha favoritmu akan muncul di sini."/>)}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function ProfileInfo({ icon: Icon, label, value }) {
  return <div className="flex items-center gap-3 py-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-navy-600"><Icon size={18}/></span><span className="min-w-0 flex-1"><span className="block text-xs text-navy-500">{label}</span><span className="mt-1 block truncate text-sm font-semibold text-navy-800">{value || '—'}</span></span></div>;
}

function Empty({ icon: Icon, title, text }) {
  return <div className="py-16 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-navy-500"><Icon size={24}/></span><p className="mt-3 font-heading font-bold">{title}</p><p className="mx-auto mt-1 max-w-sm text-xs text-navy-500">{text}</p></div>;
}
