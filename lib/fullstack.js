// One-Click Full Stack Pull orchestrator.
// Chains Rentcast (property, AVM, rent, comps) + HUD FMR + Melissa (owner skip) +
// OpenCorporates (if owner is entity) and then hands the bundle to Claude.

const rentcast = require('./rentcast');
const melissa  = require('./melissa');
const hud      = require('./hud');
const opencorp = require('./opencorporates');
const claude   = require('./claude');

async function fullStackPull({ property_address }) {
  const bundle = { address: property_address, errors: {} };

  // Fire independent Rentcast calls in parallel
  const [propertyRes, avmRes, rentRes, compsRes] = await Promise.all([
    rentcast.propertyRecord({ property_address }),
    rentcast.avm({ property_address }),
    rentcast.rentAvm({ property_address }),
    rentcast.comps({ property_address })
  ]);

  if (propertyRes.error) bundle.errors.property = propertyRes.error; else bundle.property = propertyRes;
  if (avmRes.error)      bundle.errors.avm = avmRes.error;           else bundle.avm = avmRes;
  if (rentRes.error)     bundle.errors.rent = rentRes.error;         else bundle.rent = rentRes;
  if (compsRes.error)    bundle.errors.comps = compsRes.error;       else bundle.comps = compsRes;

  // HUD FMR — requires state + county. We don't have those parsed from the address,
  // so we mark it pending unless we can infer. Kept as a soft failure.
  bundle.fmr = { note: 'HUD FMR requires state + county FIPS — surface on next data call.' };

  // Owner skip trace — only if we found a record owner
  const ownerName = propertyRes && !propertyRes.error ? propertyRes.owner : null;
  if (ownerName) {
    // Try to parse "FIRST LAST" vs entity keyword
    const looksLikeEntity = /\b(llc|inc|corp|company|trust|partners|holdings|ltd|lp)\b/i.test(ownerName);
    if (!looksLikeEntity) {
      const parts = ownerName.split(/\s+/);
      const first = parts[0];
      const last = parts.slice(-1)[0];
      bundle.owner_skip = await melissa.personSearch({
        first_name: first, last_name: last,
        address: propertyRes.address
      });
    } else {
      bundle.llc = await opencorp.search({ entity_name: ownerName });
    }
  }

  // Claude synthesis
  const report = await claude.synthesize(bundle);

  return { bundle, report };
}

module.exports = { fullStackPull };
