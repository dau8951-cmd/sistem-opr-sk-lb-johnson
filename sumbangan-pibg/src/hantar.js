// Hantar pautan resit kepada ibu bapa sebaik sahaja bayaran disahkan.
// Pulangan: 'dihantar', 'gagal', atau 'pautan' (tiada saluran WhatsApp atau tiada nombor, resit hanya pada pautan).
export const nombor = t => { const d = String(t || '').replace(/\D/g, ''); const n = d.startsWith('0') ? '6' + d : d; return /^\d{10,15}$/.test(n) ? n : ''; };
export async function hantarResit(env, r, asal) {
  const ke = nombor(r.telefon), kod = `${r.id}.${r.kunci}`, rm = 'RM' + (r.sen / 100).toFixed(2);
  let url, token, isi;
  if (env.WA_TOKEN && env.WA_PHONE_ID) { // WhatsApp Cloud API rasmi, guna template yang diluluskan Meta
    url = `${env.WA_API || 'https://graph.facebook.com'}/${env.WA_VERSI || 'v24.0'}/${env.WA_PHONE_ID}/messages`; token = env.WA_TOKEN;
    isi = { messaging_product: 'whatsapp', to: ke, type: 'template', template: { name: env.WA_TEMPLATE || 'resit_pibg', language: { code: env.WA_BAHASA || 'ms' }, components: [
      { type: 'body', parameters: [r.nama, r.resit, rm].map(text => ({ type: 'text', text })) },
      { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: kod }] }] } };
  } else if (env.WASENDER_KEY) { // WasenderAPI, tidak rasmi
    url = `${env.WASENDER_API || 'https://www.wasenderapi.com'}/api/send-message`; token = env.WASENDER_KEY;
    isi = { to: '+' + ke, text: `Terima kasih ${r.nama} atas sumbangan dan bayaran anda.\n\nResit ${r.resit}, ${rm}:\n${asal}/?r=${kod}\n\nPIBG SK LB Johnson` };
  }
  if (!ke || !url) return 'pautan';
  try {
    const j = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(isi), signal: AbortSignal.timeout(10000) });
    if (j.ok) return 'dihantar';
    console.error('Hantar resit', j.status, (await j.text()).slice(0, 200));
  } catch (e) { console.error('Hantar resit', e?.message); }
  return 'gagal';
}
