// Melissa Personator — residential skip trace.
// https://www.melissa.com/ personator REST API.
// Gracefully returns { error } when MELISSA_KEY is blank.

const KEY = () => process.env.MELISSA_KEY || '';
const ENDPOINT = 'https://personator.melissadata.net/v3/WEB/ContactVerify/doContactVerify';

async function personSearch({ first_name, last_name, address, city, state, zip }) {
  const key = KEY();
  if (!key) return { error: 'MELISSA_KEY not configured — add it to .env and restart to enable live Person Search.' };

  const params = new URLSearchParams({
    id: key,
    act: 'Check,Append',
    opt: 'Skip',
    format: 'json',
    full: [first_name, last_name].filter(Boolean).join(' '),
    a1: address || '',
    city: city || '',
    state: state || '',
    postal: zip || ''
  });

  try {
    const res = await fetch(`${ENDPOINT}?${params.toString()}`, { method: 'GET' });
    if (!res.ok) return { error: `Melissa HTTP ${res.status}: ${res.statusText}` };
    const data = await res.json();
    return normalize(data);
  } catch (err) {
    return { error: `Melissa request failed: ${err.message}` };
  }
}

function normalize(data) {
  const record = data && data.Records && data.Records[0] ? data.Records[0] : {};
  const out = {
    full_name: record.NameFull || record.NameFirst || '',
    first_name: record.NameFirst || '',
    last_name: record.NameLast || '',
    age: record.DemographicsGenderAge || record.Age || '',
    address: [record.AddressLine1, record.City, record.State, record.PostalCode].filter(Boolean).join(', '),
    phones: [record.PhoneNumber, record.PhoneNumber2, record.PhoneNumber3].filter(Boolean),
    emails: [record.EmailAddress, record.EmailAddress2].filter(Boolean),
    relatives: record.Relatives || [],
    deceased: record.DeceasedDate ? 'YES (date: ' + record.DeceasedDate + ')' : 'No',
    _raw: record
  };
  if (!out.full_name && !out.phones.length && !out.emails.length) {
    return { ...out, note: 'Melissa returned no match for this input. Try adding an address or more identifiers.' };
  }
  return out;
}

module.exports = { personSearch };
