// Product catalog for Data Command — 8 live + 20 coming soon.
// Each entry powers a dashboard card and (for live) a lookup route.

const LIVE = [
  {
    id: 'person-search',
    name: 'Person Search',
    icon: '👤',
    short: 'Skip trace by name or address.',
    description: 'Returns phones, emails, age, deceased flag, relatives. Powered by Melissa.',
    cost: 1,
    inputs: ['first_name', 'last_name', 'address', 'city', 'state', 'zip'],
    api: 'melissa'
  },
  {
    id: 'llc-search',
    name: 'LLC Search',
    icon: '🏢',
    short: 'Pierce the LLC.',
    description: 'Registered agent, members/managers, principal address, formation state, status. Powered by OpenCorporates.',
    cost: 1,
    inputs: ['entity_name', 'state'],
    api: 'opencorporates'
  },
  {
    id: 'property-search',
    name: 'Property Search',
    icon: '🏠',
    short: 'Full residential property record.',
    description: 'Beds, baths, sqft, year built, lot size, last sale, tax value, owner, occupied flag. Powered by Rentcast.',
    cost: 1,
    inputs: ['property_address'],
    api: 'rentcast-property'
  },
  {
    id: 'avm',
    name: 'AVM (Property Valuation)',
    icon: '💰',
    short: 'Automated valuation model.',
    description: 'Estimated value plus confidence range. Powered by Rentcast.',
    cost: 1,
    inputs: ['property_address'],
    api: 'rentcast-avm'
  },
  {
    id: 'rent-estimate',
    name: 'Rent Estimate',
    icon: '📈',
    short: 'Monthly rent estimate.',
    description: 'HUD FMR baseline plus Rentcast comps. Useful for cash flow analysis.',
    cost: 1,
    inputs: ['property_address'],
    api: 'rent-combined'
  },
  {
    id: 'comps',
    name: 'Comps Pull',
    icon: '📊',
    short: 'Last 6 months comparable sales.',
    description: 'Subject property plus comp grid with price per sqft, distance, date sold. Powered by Rentcast.',
    cost: 1,
    inputs: ['property_address'],
    api: 'rentcast-comps'
  },
  {
    id: 'storage-facility',
    name: 'Storage Facility Search',
    icon: '📦',
    short: 'Self-storage operator and market data.',
    description: 'Find the LLC behind any facility. Pull supply, demand, rate per sqft for the submarket. Powered by StorTrack/Radius+.',
    cost: 1,
    inputs: ['facility_address'],
    api: 'stortrack'
  },
  {
    id: 'full-stack',
    name: 'One-Click Full Stack Pull',
    icon: '⚡',
    short: 'THE KILLER FEATURE.',
    description: 'Drop an address. Get everything — property record, AVM, rent estimate, comps, owner skip trace, LLC unmask if entity-owned, mortgage history. Synthesized into one Claude-written report.',
    cost: 5,
    premium: true,
    inputs: ['property_address'],
    api: 'full-stack'
  }
];

const COMING_SOON = [
  { id: 'probate', name: 'Probate Lookup', icon: '⚖️', eta: 'Q2 2026',
    description: 'Recent probate filings by county. Identify properties moving through estate transfer before they hit the MLS. Filter by county, filing date, estate size, and presence of real estate assets. Pull executor name and contact information for direct outreach.' },
  { id: 'divorce', name: 'Divorce Filings', icon: '💔', eta: 'Q2 2026',
    description: 'Public divorce filings by county. Properties tied up in divorce often need quick liquidation. Filter by filing date, county, and presence of real property in the case. Identify both parties and their attorneys for outreach.' },
  { id: 'bankruptcy', name: 'Bankruptcy Filings', icon: '📉', eta: 'Q2 2026',
    description: 'Federal PACER bankruptcy data. Chapter 7 and 13 filings often produce distressed real estate opportunities. Filter by district, filing date, and asset thresholds. Identify trustees and debtors for direct outreach.' },
  { id: 'eviction', name: 'Eviction Filings', icon: '🚪', eta: 'Q2 2026',
    description: 'Landlord-tenant court records. Identify burnt-out landlords filing repeated evictions — prime candidates for off-market acquisition. Filter by landlord name, county, eviction count, and date range.' },
  { id: 'tax-delinquent', name: 'Tax Delinquent Properties', icon: '🧾', eta: 'Q3 2026',
    description: 'County tax delinquent rolls. Properties with multiple years of unpaid taxes signal high motivation. Filter by county, years delinquent, total amount owed, property type. Pull owner contact info for direct mail or skip trace.' },
  { id: 'commercial-property', name: 'Commercial Property Record', icon: '🏬', eta: 'Q2 2026',
    description: 'Full commercial property data — building class, gross leasable area, last sale, current owner entity, tenant roster when public. Coverage for office, retail, industrial, multifamily 5+, and mixed-use.' },
  { id: 'cap-rate', name: 'Cap Rate Comps', icon: '📐', eta: 'Q3 2026',
    description: 'Commercial cap rate comparables by submarket and asset class. Recent transactions with NOI, sale price, and implied cap rate. Filter by asset type, submarket, deal size, and transaction date.' },
  { id: 'nnn-lease', name: 'NNN Lease Data', icon: '📄', eta: 'Q3 2026',
    description: 'Triple-net lease comparables. Tenant credit ratings, lease term, escalations, rent per sqft by market and tenant type. Critical for valuing leased commercial assets.' },
  { id: 'storage-saturation', name: 'Submarket Storage Saturation', icon: '🗺️', eta: 'Q2 2026',
    description: 'Self-storage supply analysis. Square feet per capita by zip code or trade area. Identify undersupplied markets for development or acquisition. Pulls from StorTrack and Radius+.' },
  { id: 'code-violations', name: 'Code Violation Search', icon: '🚧', eta: 'Q3 2026',
    description: 'Open code violations by city. Properties with unresolved code issues are often distressed and motivated to sell. Coverage varies by city — launching with Philadelphia, Pittsburgh, Cleveland, Columbus, and major NEPA municipalities.' },
  { id: 'inherited', name: 'Inherited Property Alerts', icon: '🔔', eta: 'Q3 2026',
    description: 'Recent property transfers to estates or trusts. Heirs often want to liquidate quickly to settle the estate. Filter by county, transfer date, and property characteristics.' },
  { id: 'late-mortgage', name: 'Late Mortgage Flag', icon: '⚠️', eta: 'Q4 2026',
    description: 'Properties with 30, 60, or 90 day late mortgage payments. Pre-foreclosure indicator before NOD is filed. Filter by county, days late, mortgage balance, and equity position.' },
  { id: 'preforeclosure', name: 'Pre-Foreclosure List Builder', icon: '🏚️', eta: 'Q2 2026',
    description: 'Filter by county, NOD filing date, equity position, and property type. Build targeted lists in seconds. Export to CSV with full owner contact info already skip traced.' },
  { id: 'foreclosure-surplus', name: 'Foreclosure Surplus List', icon: '💼', eta: 'Q2 2026',
    description: 'Properties sold at foreclosure auction with surplus funds owed back to the former owner. Most owners do not know they are owed money. Build lists by county and auction date. The foundation of a turnkey surplus recovery business.' },
  { id: 'cash-buyer', name: 'Cash Buyer List', icon: '💵', eta: 'Q2 2026',
    description: 'All-cash buyers active in your zip code over the past 12 months. Sorted by transaction count. Identify the most active investors in any market. Includes entity name, mailing address, and skip-traced contact info.' },
  { id: 'flipper-list', name: 'Recent Flipper List', icon: '🔨', eta: 'Q2 2026',
    description: 'Entities with multiple buy-rehab-sell records in the past 24 months. Identify active flippers as buyers, partners, or competitive intel.' },
  { id: 'hard-money', name: 'Hard Money Lender Directory', icon: '🏦', eta: 'Q3 2026',
    description: 'Active hard money lenders by state. Lender name, contact, typical loan parameters (LTV, rate range, asset types). Useful for borrowers shopping financing or wholesalers verifying buyer financing.' },
  { id: 'private-money', name: 'Private Money Lender Directory', icon: '🕴️', eta: 'Q4 2026',
    description: 'Private and family-office lenders active in real estate. Smaller circle, harder to find, often the right fit for non-conforming deals.' },
  { id: 'apollo', name: 'Apollo B2B Contact Data', icon: '🎯', eta: 'Q2 2026',
    description: 'Decision-maker emails and phones for any company. Find the property manager, asset manager, acquisitions VP, or owner contact at any commercial real estate firm. Powered by Apollo.' },
  { id: 'bulk-upload', name: 'Bulk List Upload & Skip Enrichment', icon: '📤', eta: 'Q2 2026',
    description: 'Drop a CSV of addresses or names. Get back an enriched file with owner names, phones, emails, mortgage info, and equity position. Process up to 10,000 records per upload.' }
];

const WHOLESALE_TOOLKIT = [
  { id: 'cash-buyer-pipeline', name: 'Cash Buyer Pipeline', icon: '🤝', eta: 'Q2 2026',
    description: "CRM for cash buyer relationships. Track each buyer's purchase criteria, price range, asset type preferences, target neighborhoods, last contact date. Distinct from the Cash Buyer LIST (raw data) — this is the relationship management layer where you nurture the buyers that close your deals." },
  { id: 'disposition-dashboard', name: 'Disposition Dashboard', icon: '📦', eta: 'Q2 2026',
    description: 'Track contracts under contract being marketed to buyers. Days on market, blast emails sent, buyer interest level, offers received, fee negotiations. Pipeline view of every assignment in flight from contract execution through closing.' },
  { id: 'wholesale-templates', name: 'Wholesale Marketing Templates', icon: '📨', eta: 'Q2 2026',
    description: 'Pre-written buyer blast emails, JV pitch templates, social posts for cash buyer recruitment, dispositions one-pagers. Customizable with deal-specific data via merge fields. Plug-and-play marketing for active wholesalers.' },
  { id: 'assignment-tracking', name: 'Assignment Tracking', icon: '📋', eta: 'Q2 2026',
    description: 'Active assignments with closing dates, fees due, escrow status, title coordination. Pipeline of revenue waiting to close. Sortable by closing date, fee amount, or buyer. Notifies you 7 days before scheduled close.' },
  { id: 'jv-network', name: 'JV Co-Wholesaler Network', icon: '🌐', eta: 'Q3 2026',
    description: 'Find partners by market, asset type, transaction volume. Track existing JV deals and splits. Useful for wholesalers running deals outside their primary market or splitting marketing costs with trusted partners.' }
];

function liveById(id) { return LIVE.find(p => p.id === id); }
function comingById(id) { return [...COMING_SOON, ...WHOLESALE_TOOLKIT].find(p => p.id === id); }

module.exports = { LIVE, COMING_SOON, WHOLESALE_TOOLKIT, liveById, comingById };
