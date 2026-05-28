// In-memory store for users, lists, and Notify Me signups.
const crypto = require('crypto');

// Demo user accounts per brief.
const users = {
  trial:      { username: 'trial',      password: process.env.ADMIN_PASSWORD || '',     tier: 'FREE TRIAL', credits: 3,   creditsMax: 3 },
  prouser:    { username: 'prouser',    password: process.env.ADMIN_PASSWORD || '',     tier: 'PRO',        credits: 247, creditsMax: 250 },
  dataadmin:  { username: 'dataadmin',  password: process.env.ADMIN_PASSWORD || '',  tier: 'ADMIN',      credits: Infinity, creditsMax: Infinity }
};

// Pre-populated demo lists for prouser
const lists = [
  {
    id: 'list_wilkes_absentee',
    owner: 'prouser',
    name: 'Wilkes-Barre Absentee Owners',
    source: 'property-search',
    updatedAt: '2026-04-08T14:32:00Z',
    records: Array.from({ length: 47 }, (_, i) => ({
      address: `${100 + i} River St, Wilkes-Barre PA 18702`,
      owner: `Absentee Owner ${i+1}`,
      occupied: 'No',
      lastSale: '2018-07-22',
      taxValue: 82000 + (i * 1100)
    }))
  },
  {
    id: 'list_nepa_cash',
    owner: 'prouser',
    name: 'NEPA Cash Buyers Q1 2026',
    source: 'cash-buyer',
    updatedAt: '2026-03-29T10:14:00Z',
    records: Array.from({ length: 89 }, (_, i) => ({
      entity: `Cash Buyer LLC ${i+1}`,
      zipFocus: ['18702','18509','18510','18702','18704'][i % 5],
      txnCount: 3 + (i % 8),
      mailingAddress: `${200 + i} Investor Ln, Scranton PA 18509`
    }))
  },
  {
    id: 'list_ohio_storage',
    owner: 'prouser',
    name: 'Storage Facility Operators OH',
    source: 'storage-facility',
    updatedAt: '2026-04-02T09:05:00Z',
    records: Array.from({ length: 23 }, (_, i) => ({
      facility: `Ohio Storage ${i+1}`,
      owner_entity: `OH Storage Holdings ${i+1} LLC`,
      units: 100 + (i * 12),
      rate_per_sqft: (1.05 + (i * 0.03)).toFixed(2)
    }))
  }
];

// Notify Me pipeline — pre-seeded with numbers per brief's admin dashboard spec
const notifySignups = [];
const seedCounts = {
  'preforeclosure': 87, 'cash-buyer': 64, 'probate': 43,
  'tax-delinquent': 38, 'bulk-upload': 31, 'divorce': 18,
  'flipper-list': 14, 'bankruptcy': 11, 'eviction': 7
};
Object.entries(seedCounts).forEach(([productId, count]) => {
  for (let i = 0; i < count; i++) {
    notifySignups.push({
      id: 'ntf_seed_' + crypto.randomBytes(4).toString('hex'),
      productId,
      email: `seeded${i}@example.com`,
      createdAt: new Date(Date.now() - (i * 3600000)).toISOString(),
      seed: true
    });
  }
});

// Demo subscribers (admin view)
const subscribers = [
  { username: 'prouser',       tier: 'PRO',        joined: '2026-01-14', lookupsMtd: 203, status: 'Active' },
  { username: 'jill_investor', tier: 'PRO',        joined: '2026-02-02', lookupsMtd: 178, status: 'Active' },
  { username: 'nepa_holdings', tier: 'ENTERPRISE', joined: '2025-11-08', lookupsMtd: 1421, status: 'Active' },
  { username: 'flipking',      tier: 'STARTER',    joined: '2026-03-19', lookupsMtd: 38,  status: 'Active' },
  { username: 'storagequeens', tier: 'PRO',        joined: '2026-02-27', lookupsMtd: 112, status: 'Active' },
  { username: 'trial',         tier: 'FREE TRIAL', joined: '2026-04-15', lookupsMtd: 0,   status: 'Trial' }
];

function findUser(username) {
  if (!username) return null;
  return users[username.toLowerCase()] || null;
}

function decrementCredits(username, amount) {
  const u = users[username];
  if (!u) return false;
  if (u.tier === 'ADMIN') return true;
  if (u.credits < amount) return false;
  u.credits -= amount;
  return true;
}

function listsFor(username) {
  return lists.filter(l => l.owner === username);
}

function listById(id) { return lists.find(l => l.id === id); }

function createList(owner, name, source, initialRecords = []) {
  const id = 'list_' + crypto.randomBytes(6).toString('hex');
  const record = {
    id, owner, name, source,
    updatedAt: new Date().toISOString(),
    records: initialRecords
  };
  lists.unshift(record);
  return record;
}

function appendToList(listId, record) {
  const l = listById(listId);
  if (!l) return null;
  l.records.push(record);
  l.updatedAt = new Date().toISOString();
  return l;
}

function deleteList(id, owner) {
  const idx = lists.findIndex(l => l.id === id && l.owner === owner);
  if (idx === -1) return false;
  lists.splice(idx, 1);
  return true;
}

function addNotifySignup(productId, email) {
  const entry = {
    id: 'ntf_' + crypto.randomBytes(5).toString('hex'),
    productId,
    email: (email || '').trim().toLowerCase(),
    createdAt: new Date().toISOString(),
    seed: false
  };
  notifySignups.push(entry);
  return entry;
}

function notifyCountsByProduct() {
  const counts = {};
  for (const s of notifySignups) {
    counts[s.productId] = (counts[s.productId] || 0) + 1;
  }
  return counts;
}

module.exports = {
  findUser, users, decrementCredits,
  listsFor, listById, createList, appendToList, deleteList,
  addNotifySignup, notifyCountsByProduct, notifySignups,
  subscribers
};
