// OpenCorporates API — LLC entity unmask
// https://api.opencorporates.com/documentation/API-Reference
const KEY = () => process.env.OPENCORPORATES_KEY || '';
const BASE = 'https://api.opencorporates.com/v0.4';

async function search({ entity_name, state }) {
  const key = KEY();
  // OpenCorporates allows ~50 queries/day without a key. So we run even if key is blank,
  // but warn the user that live production needs a key.
  const params = new URLSearchParams({ q: entity_name || '' });
  if (state) params.append('jurisdiction_code', mapState(state));
  if (key) params.append('api_token', key);

  try {
    const res = await fetch(`${BASE}/companies/search?${params.toString()}`);
    if (!res.ok) return { error: `OpenCorporates HTTP ${res.status}. ${!key ? 'Register a free key at opencorporates.com to raise rate limits.' : ''}` };
    const data = await res.json();
    const companies = data?.results?.companies || [];
    if (!companies.length) return { error: 'No matching entities found on OpenCorporates.' };
    const top = companies.slice(0, 5).map(({ company }) => ({
      name: company.name,
      company_number: company.company_number,
      jurisdiction: company.jurisdiction_code,
      incorporation_date: company.incorporation_date,
      company_type: company.company_type,
      status: company.current_status,
      registered_address: company.registered_address_in_full,
      opencorporates_url: company.opencorporates_url
    }));
    return {
      query: entity_name,
      jurisdiction: state || 'any',
      count: companies.length,
      top_matches: top,
      note: key ? null : 'Running without OPENCORPORATES_KEY — daily rate limits apply. Add key to .env for production.'
    };
  } catch (err) {
    return { error: `OpenCorporates request failed: ${err.message}` };
  }
}

function mapState(abbr) {
  if (!abbr) return '';
  const s = abbr.toLowerCase();
  return 'us_' + s;
}

module.exports = { search };
