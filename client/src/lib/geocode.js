const cache = new Map();

// area/alamat manual → koordinat (Nominatim, dibatasi Indonesia); null bila tidak ketemu
// Koordinat pin → alamat yang paling dekat (reverse geocoding OpenStreetMap).
export async function reverseGeocode(lat, lon, { signal } = {}) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=id`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('reverse geocode failed');
  const hit = await res.json();
  return hit?.display_name || `${Number(lat).toFixed(6)}, ${Number(lon).toFixed(6)}`;
}

export async function geocodeArea(text, { signal } = {}) {
  const key = text.trim().toLowerCase();
  if (!key) return null;
  if (cache.has(key)) return cache.get(key);
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=id&accept-language=id&q=${encodeURIComponent(text.trim())}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('geocode failed');
  const [hit] = await res.json();
  const out = hit ? { label: hit.name || hit.display_name.split(',')[0], detail: hit.display_name, pos: [Number(hit.lat), Number(hit.lon)] } : null;
  cache.set(key, out);
  return out;
}
