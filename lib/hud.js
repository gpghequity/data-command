// HUD Fair Market Rent API
// https://www.huduser.gov/portal/dataset/fmr-api.html
const TOKEN = () => process.env.HUD_TOKEN || '';
const BASE = 'https://www.huduser.gov/hudapi/public';

async function fmrByCounty({ state_code, county_fips, year = new Date().getFullYear() }) {
  const token = TOKEN();
  if (!token) return { error: 'HUD_TOKEN not configured — add it to .env and restart.' };
  const entityId = `${state_code}${county_fips}99999`; // HUD geo id format may differ by county
  try {
    const res = await fetch(`${BASE}/fmr/data/${entityId}?year=${year}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return { error: `HUD HTTP ${res.status}` };
    const data = await res.json();
    const d = data?.data?.basicdata || {};
    return {
      source: 'HUD FMR',
      year,
      efficiency: d.Efficiency,
      one_br: d['One-Bedroom'],
      two_br: d['Two-Bedroom'],
      three_br: d['Three-Bedroom'],
      four_br: d['Four-Bedroom'],
      _raw: data
    };
  } catch (err) {
    return { error: `HUD request failed: ${err.message}` };
  }
}

module.exports = { fmrByCounty };
