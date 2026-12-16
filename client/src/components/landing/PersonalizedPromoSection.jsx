import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bell, Tag, ArrowRight, Store, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchConsumerNotifications } from '../../lib/businessApi.js';

export default function PersonalizedPromoSection() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [promos, setPromos] = useState([]);
  const [state, setState] = useState('idle');

  useEffect(() => {
    if (!user || user.role === 'admin' || user.account_type !== 'konsumen') {
      setPromos([]); setState('idle'); return undefined;
    }
    const ctrl = new AbortController();
    setState('loading');
    fetchConsumerNotifications(ctrl.signal)
      .then(items => {
        if (ctrl.signal.aborted) return;
        setPromos(items.filter(item => item.type === 'promo').slice(0, 3));
        setState('ready');
      })
      .catch(() => { if (!ctrl.signal.aborted) setState('error'); });
    return () => ctrl.abort();
  }, [user?.id, user?.account_type, user?.role]);

  if (!user || user.role === 'admin' || user.account_type !== 'konsumen' || state === 'idle' || state === 'ready' && promos.length === 0) return null;

  return (
    <section className="relative overflow-hidden border-y border-blue-200 bg-gradient-to-br from-yellow-50 via-white to-blue-50 py-14 sm:py-16">
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-yellow-200/40 blur-3xl" aria-hidden="true"/>
      <div className="relative mx-auto max-w-6xl px-5">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-yellow-800"><Sparkles size={13}/> Khusus untukmu</span>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-navy-900 sm:text-3xl">Promo dari usaha favoritmu</h2>
            <p className="mt-1.5 text-sm text-navy-500">Kabar promo terbaru dari usaha yang sudah kamu simpan.</p>
          </div>
          <button type="button" onClick={()=>navigate('/akun?tab=notifications')} className="inline-flex items-center gap-2 self-start text-sm font-bold text-navy-700 transition-colors hover:text-yellow-700 sm:self-auto">Semua notifikasi <ArrowRight size={15}/></button>
        </div>
        {state === 'loading' ? (
          <div className="grid gap-4 sm:grid-cols-3">{[1,2,3].map(n=><div key={n} className="h-48 animate-pulse rounded-3xl border border-blue-100 bg-white/80"/>)}</div>
        ) : state === 'error' ? (
          <div className="rounded-2xl border border-blue-200 bg-white p-5 text-sm text-navy-500">Promo belum bisa dimuat. Coba segarkan halaman.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promos.map((promo,index)=>(
              <motion.button key={promo.business_id} type="button" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:index*.06}} whileHover={{y:-4}} onClick={()=>navigate(`/explore?usaha=${encodeURIComponent(promo.business_id)}`)} className="group overflow-hidden rounded-3xl border border-blue-200 bg-white text-left shadow-sm transition-shadow hover:shadow-xl">
                <div className="relative h-36 overflow-hidden bg-blue-50">
                  {promo.photo_url ? <img src={promo.photo_url} alt={promo.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"/> : <div className="flex h-full items-center justify-center text-navy-400"><Store size={34}/></div>}
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-2.5 py-1 text-[11px] font-extrabold text-navy-900"><Tag size={12}/> Promo</span>
                </div>
                <div className="p-4">
                  <p className="truncate font-heading text-base font-extrabold text-navy-900">{promo.name}</p>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-yellow-700">{promo.promo}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-navy-600 group-hover:text-yellow-700">Lihat usaha <ArrowRight size={13}/></span>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
