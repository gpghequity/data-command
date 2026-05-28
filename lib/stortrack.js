// StorTrack / Radius+ — self-storage market data.
// No public REST spec readily available; we wire a placeholder and return a structured
// "Coming Soon" marker if no key set. Steve plugs the real API in when access is ready.

const KEY = () => process.env.STORTRACK_KEY || '';

async function facilitySearch({ facility_address }) {
  const key = KEY();
  if (!key) {
    return {
      error: 'STORTRACK_KEY not set. Storage market data pipes in when Steve wires the StorTrack/Radius+ credentials.',
      coming_soon: true,
      placeholder_preview: {
        facility_address,
        owner_entity: '(will be populated from state corporation records)',
        supply_sqft_per_capita: '(StorTrack)',
        average_rate_per_sqft: '(StorTrack)',
        occupancy_estimate: '(StorTrack)',
        submarket_competitors: '(StorTrack)'
      }
    };
  }

  // When Steve adds the key, swap this to the real StorTrack call.
  return {
    facility_address,
    note: 'STORTRACK_KEY detected but live endpoint not yet wired. Implement once API access is confirmed.'
  };
}

module.exports = { facilitySearch };
