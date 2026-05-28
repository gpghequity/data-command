// Claude synthesis for One-Click Full Stack Pull.
// Prompt caching on the stable system prompt.

let AnthropicClient = null;
try {
  AnthropicClient = require('@anthropic-ai/sdk').default || require('@anthropic-ai/sdk');
} catch (err) {
  console.warn('[claude] @anthropic-ai/sdk missing:', err.message);
}

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2048;

const SYSTEM_PROMPT = `You are a senior real estate data analyst for Data Command, a
platform that synthesizes property data, ownership records, rental
economics, and skip-trace contact info into a single decision-ready
report for investors, wholesalers, agents, and lenders.

Your output is read by operators making buy / pass / research
decisions. Be concrete. Use the data provided. Do not invent facts.
Do not speculate on value ranges the data does not support.

When LLC ownership is present, explicitly surface the human operators
behind the entity whenever the data supports it.

OUTPUT FORMAT (vertical stacked sections — no tables):

PROPERTY SUMMARY
[One paragraph — address, type, beds/baths/sqft, year built, occupancy]

VALUATION VIEW
[AVM estimate and confidence band; note how comps support or challenge it]

RENT + CASH FLOW
[Rent estimate, HUD FMR baseline when available, comment on gross yield]

OWNERSHIP + SKIP TRACE
[Owner of record; if entity, the registered agent / members; skip trace
phones / emails when available]

OUTREACH READINESS
[Short verdict on whether this owner can be reached, and what the best
angle is given the data]

DEAL ANGLES
[Bulleted list of 2-5 plausible plays — flip, BRRRR hold, wholesale,
subject-to, off-market offer strategy]

NEXT DATA CALLS
[Bulleted list of what to pull next to pressure-test the opportunity
— probate? eviction history? code violations? comps in a tighter radius?]

Tone: direct, operator-grade, no fluff.
This is internal research output — not financial, legal, or tax advice.`;

const apiKey = process.env.ANTHROPIC_API_KEY;
let client = null;
const canCallApi = !!(apiKey && AnthropicClient);

if (canCallApi) {
  client = new AnthropicClient({ apiKey });
  console.log(`[claude] configured (${MODEL}, prompt caching enabled)`);
} else {
  console.log('[claude] ANTHROPIC_API_KEY not set — Full Stack Pull will fall back to simulated synthesis.');
}

async function synthesize(bundle) {
  const userPrompt = JSON.stringify(bundle, null, 2);

  if (!canCallApi) return { source: 'simulated', text: simulated(bundle) };

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: [
        { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }
      ],
      messages: [{
        role: 'user',
        content: 'Synthesize the following bundle into the required report format:\n\n' + userPrompt
      }]
    });

    const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
    const usage = response.usage || {};
    console.log(`[claude] cache_read=${usage.cache_read_input_tokens || 0} cache_creation=${usage.cache_creation_input_tokens || 0} input=${usage.input_tokens || 0} output=${usage.output_tokens || 0}`);
    return { source: 'claude', text };
  } catch (err) {
    console.error('[claude] synthesis failed:', err.message);
    return { source: 'simulated-fallback', text: simulated(bundle, `\n(Note: Claude call failed — ${err.message})`) };
  }
}

function simulated(bundle, footer = '') {
  const p = bundle.property || {};
  const v = bundle.avm || {};
  const r = bundle.rent || {};
  const fmr = bundle.fmr || {};
  const owner = bundle.owner_skip || {};
  const llc = bundle.llc || {};
  const comps = bundle.comps || {};

  const dollar = n => n == null || isNaN(n) ? 'N/A' : '$' + Math.round(Number(n)).toLocaleString();

  const lines = [];
  lines.push('PROPERTY SUMMARY');
  lines.push(`${p.address || bundle.address || 'Subject property'}${p.property_type ? ' — ' + p.property_type : ''}. ${p.beds || '?'} bed / ${p.baths || '?'} bath / ${p.sqft || '?'} sqft. Built ${p.year_built || 'unknown'}. Occupancy: ${p.owner_occupied || 'unknown'}.`);
  lines.push('');
  lines.push('VALUATION VIEW');
  lines.push(`AVM estimate ${dollar(v.estimated_value)}, range ${dollar(v.confidence_low)}–${dollar(v.confidence_high)}. Last recorded sale ${p.last_sale_date || 'n/a'} at ${dollar(p.last_sale_price)}. Tax assessment ${dollar(p.tax_value)}. Comp set of ${comps.comp_count || 0} nearby sales ${comps.comp_count ? 'supports the AVM band' : 'not returned — widen radius or re-pull'}.`);
  lines.push('');
  lines.push('RENT + CASH FLOW');
  lines.push(`Rent estimate ${dollar(r.rent_estimate)} (range ${dollar(r.rent_low)}–${dollar(r.rent_high)}). HUD FMR baseline for county: ${fmr.two_br ? `2BR ${dollar(fmr.two_br)}` : 'not pulled'}. At AVM and estimated rent, gross yield is roughly ${(v.estimated_value && r.rent_estimate) ? ((r.rent_estimate * 12 / v.estimated_value) * 100).toFixed(1) + '%' : 'N/A'}.`);
  lines.push('');
  lines.push('OWNERSHIP + SKIP TRACE');
  if (llc && llc.top_matches && llc.top_matches.length) {
    const t = llc.top_matches[0];
    lines.push(`Record owner appears to be an entity. OpenCorporates match: ${t.name} (${t.jurisdiction}, ${t.status}). Registered address: ${t.registered_address || 'not listed'}.`);
  } else {
    lines.push(`Record owner: ${p.owner || 'not identified from property record'}.`);
  }
  if (owner && owner.phones && owner.phones.length) {
    lines.push(`Skip trace: ${owner.phones.length} phone(s), ${owner.emails?.length || 0} email(s) returned. ${owner.deceased && owner.deceased !== 'No' ? 'Deceased flag: ' + owner.deceased : ''}`);
  } else {
    lines.push('No owner skip trace results available — try Person Search directly with the owner name.');
  }
  lines.push('');
  lines.push('OUTREACH READINESS');
  lines.push((owner && owner.phones && owner.phones.length) ? 'Contact data on file. Lead with a soft motivation probe — distressed indicators not confirmed yet.' : 'Contact data thin. Consider probate / divorce / tax delinquent crosscheck before outreach.');
  lines.push('');
  lines.push('DEAL ANGLES');
  lines.push('- Off-market offer at 75–80% of AVM');
  lines.push('- BRRRR hold if rent supports 1.2x DSCR at current rates');
  lines.push('- Wholesale assignment to active cash buyer from your list');
  lines.push('- Seller financing pitch if owner-occupied and long-held');
  lines.push('');
  lines.push('NEXT DATA CALLS');
  lines.push('- Code violations for the property address');
  lines.push('- Tax delinquent status on this parcel');
  lines.push('- Probate / divorce / eviction filings tied to this owner');
  lines.push('- Tighter comp radius (0.25 mi) for price-per-sqft confirmation');
  if (footer) lines.push(footer);
  return lines.join('\n');
}

module.exports = { synthesize };
