// PN для серийников TBV и TOV можно определить по самому номеру.
export function localPn(sn) {
  const u = String(sn || '').toUpperCase();
  if (u.startsWith('TBV') && u.length >= 11) return { pn: `750${u.substring(0, 11)}N000`, brand: 'PHP[PHP]' };
  if (u.startsWith('TOV') && u.length >= 11) return { pn: `730${u.substring(0, 11)}N000`, brand: 'PHP[PHP]' };
  return null;
}
