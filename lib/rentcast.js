// Rentcast API — property records, AVM, rent estimate, comps.
// https://developers.rentcast.io
const KEY = () => process.env.RENTCAST_API_KEY || '';
const BASE = 'https://api.rentcast.io/v1';

function headers() {
  const key = KEY();
  return key ? { 'X-Api-Key': key, 'Accept': 'application/json' } : null;
}

async function call(path, params = {}) {
  const h = headers();
  if (!h) return { error: 'RENTCAST_API_KEY not configured — add it to .env and restart.' };
  const qs = new URLSearchParams(params).toString();
  try {
    const res = await fetch(`${BASE}${path}?${qs}`, { method: 'GET', headers: h });
    if (!res.ok) return { error: `Rentcast HTTP ${res.status}: ${res.statusText}`, status: res.status };
    return await res.json();
  } catch (err) {
    return { error: `Rentcast request failed: ${err.message}` };
  }
}

async function propertyRecord({ property_address }) {
  const data = await call('/properties', { address: property_address });
  if (data.error) return data;
  const rec = Array.isArray(data) ? data[0] : data;
  if (!rec) return { error: 'No property record returned.' };
  return {
    address: rec.formattedAddress || property_address,
    property_type: rec.propertyType,
    beds: rec.bedrooms,
    baths: rec.bathrooms,
    sqft: rec.squareFootage,
    lot_size: rec.lotSize,
    year_built: rec.yearBuilt,
    last_sale_date: rec.lastSaleDate,
    last_sale_price: rec.lastSalePrice,
    tax_value: rec.taxAssessment?.value || rec.assessedValue,
    owner: rec.owner?.names?.join(' & ') || rec.ownerName,
    owner_occupied: rec.ownerOccupied === true ? 'Yes' : (rec.ownerOccupied === false ? 'No' : 'Unknown'),
    _raw: rec
  };
}

async function avm({ property_address }) {
  const data = await call('/avm/value', { address: property_address });
  if (data.error) return data;
  return {
    address: property_address,
    estimated_value: data.price,
    confidence_low: data.priceRangeLow,
    confidence_high: data.priceRangeHigh,
    as_of: data.asOfDate || new Date().toISOString().slice(0, 10),
    _raw: data
  };
}

async function rentAvm({ property_address }) {
  const data = await call('/avm/rent/long-term', { address: property_address });
  if (data.error) return data;
  return {
    address: property_address,
    rent_estimate: data.rent,
    rent_low: data.rentRangeLow,
    rent_high: data.rentRangeHigh,
    as_of: data.asOfDate || new Date().toISOString().slice(0, 10),
    _raw: data
  };
}

async function comps({ property_address }) {
  const data = await call('/avm/sale-price', { address: property_address, compCount: 5 });
  if (data.error) return data;
  const comps = (data.comparables || []).map(c => ({
    address: c.formattedAddress,
    sale_price: c.price,
    sale_date: c.listingDate,
    sqft: c.squareFootage,
    price_per_sqft: c.squareFootage ? Math.round((c.price || 0) / c.squareFootage) : null,
    distance_mi: c.distance,
    correlation: c.correlation
  }));
  return {
    subject_address: property_address,
    subject_estimate: data.price,
    subject_price_range_low: data.priceRangeLow,
    subject_price_range_high: data.priceRangeHigh,
    comp_count: comps.length,
    comps,
    _raw: data
  };
}

module.exports = { propertyRecord, avm, rentAvm, comps };
