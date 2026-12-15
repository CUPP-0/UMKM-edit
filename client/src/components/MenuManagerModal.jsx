import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ImagePlus, Camera, Plus, Trash2, X, Loader2, Store } from 'lucide-react';
import { compressImage } from '../lib/businessForm.js';

export default function MenuManagerModal({ business, onClose, onSave }) {
  const [items, setItems] = useState(() => (business.menu ?? []).map((item) => ({
    name: item.name ?? '', price: item.price ?? '', desc: item.desc ?? '', image: item.image ?? null,
  })));
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileRefs = useRef([]);
  const pickPhoto = async (index, file) => {
    if (!file) return;
    try {
      const image = await compressImage(file, 720, 0.62);
      if (image.length > 1_900_000) throw new Error('Foto masih terlalu besar. Pilih gambar lain.');
      update(index, 'image', image);
      setPhotoError('');
    } catch (error) { setPhotoError(error.message || 'Gagal membaca foto.'); }
  };
  const update = (index, key, value) => setItems((current) =>
    current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const submit = async (event) => {
    event.preventDefault();
    const menu = items.map((item) => ({
      name: item.name.trim(),
      price: item.price === '' ? null : Number(item.price),
      desc: item.desc.trim(),
      image: item.image || null,
    }));
    if (menu.some((item) => !item.name || (item.price != null && (!Number.isFinite(item.price) || item.price < 0)))) return;
    if (menu.reduce((total, item) => total + (item.image?.length ?? 0), 0) > 9_000_000) {
      setPhotoError('Total ukuran seluruh foto menu terlalu besar. Kurangi jumlah foto atau pilih gambar yang lebih kecil.');
      return;
    }
    setPhotoError('');
    setBusy(true);
    try { await onSave(menu); onClose(); } finally { setBusy(false); }
  };

  return (
    <motion.div className="fixed inset-0 z-[1450] bg-navy-900/55 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.form role="dialog" aria-modal="true" aria-label="Kelola menu usaha" onSubmit={submit} initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-blue-100">
          <div className="w-10 h-10 rounded-xl bg-yellow-500/20 text-navy-800 flex items-center justify-center"><Store size={19} /></div>
          <div className="min-w-0 flex-1"><h3 className="font-heading font-bold text-lg text-navy-800">Kelola Menu</h3><p className="text-xs text-navy-500 truncate">{business.name} · {items.length} menu</p></div>
          <button type="button" onClick={onClose} className="text-navy-500 hover:text-navy-800" aria-label="Tutup"><X size={20} /></button>
        </div>
        <div className="p-5 overflow-y-auto space-y-3">
          <p className="text-xs text-navy-500">Satu usaha dapat memiliki banyak menu atau produk. Perubahan menu langsung tersimpan tanpa mengubah data dan lokasi usaha.</p>
          {items.length === 0 && <div className="text-center py-8 bg-blue-50 rounded-xl"><Store size={24} className="mx-auto text-navy-400" /><p className="text-sm font-bold mt-2">Belum ada menu</p><p className="text-xs text-navy-500 mt-1">Tambahkan menu pertama usaha ini.</p></div>}
          {items.map((item, index) => (
            <div key={index} className="border border-blue-200 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2"><span className="text-[11px] font-bold text-navy-500">MENU {index + 1}</span><button type="button" onClick={() => setItems((current) => current.filter((_, i) => i !== index))} className="text-danger text-xs font-bold inline-flex items-center gap-1"><Trash2 size={13} /> Hapus</button></div>
              <div className="grid sm:grid-cols-2 gap-2">
                <label className="text-[11px] font-semibold text-navy-600">Nama menu<input required maxLength={60} value={item.name} onChange={(e) => update(index, 'name', e.target.value)} placeholder="Contoh: Nasi Goreng Spesial" className="block w-full mt-1 border border-blue-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-navy-500" /></label>
                <label className="text-[11px] font-semibold text-navy-600">Harga (Rp)<input type="number" min="0" step="1" value={item.price} onChange={(e) => update(index, 'price', e.target.value)} placeholder="Contoh: 15000" className="block w-full mt-1 border border-blue-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-navy-500" /></label>
              </div>
              <label className="block text-[11px] font-semibold text-navy-600 mt-2">Deskripsi singkat<input maxLength={80} value={item.desc} onChange={(e) => update(index, 'desc', e.target.value)} placeholder="Keterangan menu (opsional)" className="block w-full mt-1 border border-blue-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-navy-500" /></label>
              <div className="mt-3 flex items-center gap-3">
                {item.image ? <img src={item.image} alt={item.name || 'Foto menu'} className="w-20 h-20 rounded-xl object-cover border border-blue-200" /> : <div className="w-20 h-20 rounded-xl bg-blue-50 border border-dashed border-blue-300 flex items-center justify-center text-navy-400"><ImagePlus size={22} /></div>}
                <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-navy-700">Foto menu <span className="font-normal text-navy-500">(opsional)</span></p><div className="flex flex-wrap gap-2 mt-1.5"><button type="button" onClick={() => fileRefs.current[index]?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-navy-800 text-[11px] font-bold"><Camera size={13} /> {item.image ? 'Ganti foto' : 'Pilih foto'}</button>{item.image && <button type="button" onClick={() => update(index, 'image', null)} className="text-danger text-[11px] font-bold">Hapus foto</button>}</div><p className="text-[10px] text-navy-500 mt-1">JPG, PNG, WEBP · maksimal 8 MB sebelum kompresi</p><input ref={(el) => { fileRefs.current[index] = el; }} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pickPhoto(index, e.target.files?.[0]); e.target.value = ''; }} /></div>
              </div>
            </div>
          ))}
          <button type="button" disabled={items.length >= 50} onClick={() => setItems((current) => [...current, { name: '', price: '', desc: '' }])} className="w-full border-2 border-dashed border-blue-300 hover:border-yellow-500 rounded-xl py-3 text-xs font-bold text-navy-700 flex items-center justify-center gap-2 disabled:opacity-40"><Plus size={15} /> Tambah Menu</button>
          {photoError && <p role="alert" className="text-xs text-danger">{photoError}</p>}
          <p className="text-[10px] text-navy-500 text-right">{items.length}/50 menu</p>
        </div>
        <div className="p-4 border-t border-blue-100 flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="px-4 py-2.5 rounded-xl bg-blue-100 text-navy-700 text-xs font-bold">Batal</button>
          <button type="submit" disabled={busy || items.length > 50 || items.some((item) => !item.name.trim())} className="flex-1 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50">{busy && <Loader2 size={14} className="animate-spin" />} Simpan Menu</button>
        </div>
      </motion.form>
    </motion.div>
  );
}
