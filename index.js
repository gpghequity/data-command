require('dotenv').config({ path: 'C:\\Users\\gpghe\\.env.shared' });
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const path = require('path');

const products = require('./lib/products');
const store = require('./lib/data');
const melissa = require('./lib/melissa');
const rentcast = require('./lib/rentcast');
const opencorp = require('./lib/opencorporates');
const stortrack = require('./lib/stortrack');
const hud = require('./lib/hud');
const { fullStackPull } = require('./lib/fullstack');

// ─── VERSION + DEPLOY TIMESTAMP ───────────────────────────────────────────
const APP_VERSION = 'v1.0';
const LAST_DEPLOY = 'April 16, 2026 11:18 PM EST';
// ──────────────────────────────────────────────────────────────────────────

const app = express();
const PORT = process.env.PORT || 3006;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'datacommand2026',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 }
}));

// Cross-sell links to other PwP apps (expanded per updated brief)
const PWP_FAMILY = [
  { name: 'REI Homepage',        tag: 'Deal analysis and submission tool',                href: 'https://gorilla-ai-production.up.railway.app',                   badge: 'RH' },
  { name: 'Transaction Command', tag: 'Transaction compliance and document review',       href: 'https://transaction-command-production.up.railway.app',          badge: 'TC' },
  { name: 'Agent Command',       tag: 'Agent onboarding, training, brokerage operations', href: 'https://agent-command-production.up.railway.app',                badge: 'AC' },
  { name: 'Lender Command',      tag: 'Private lending intake and AI underwriting',       href: 'https://lender-command-production.up.railway.app',               badge: 'LC' },
  { name: 'Broker Command',      tag: 'Brokerage executive operating system',             href: 'https://broker-command-production.up.railway.app',               badge: 'BC' }
];
const MARKETING_COMMAND = {
  name: 'Marketing Command',
  badge: 'MC',
  eta: 'Q2 2026',
  tag: 'CRM, phone, SMS, email — pre-integrated comm stack for brokerages.'
};

app.use((req, res, next) => {
  res.locals.version = APP_VERSION;
  res.locals.lastUpdated = LAST_DEPLOY;
  res.locals.appName = 'Data Command';
  res.locals.currentPath = req.path;
  res.locals.pwpFamily = PWP_FAMILY;
  res.locals.marketingCommand = MARKETING_COMMAND;

  const username = req.session && req.session.username;
  if (username) {
    const user = store.findUser(username);
    if (user) {
      res.locals.user = { username: user.username, tier: user.tier, credits: user.credits, creditsMax: user.creditsMax };
      res.locals.isLoggedIn = true;
      res.locals.isAdmin = user.tier === 'ADMIN';
    }
  } else {
    res.locals.user = null;
    res.locals.isLoggedIn = false;
    res.locals.isAdmin = false;
  }
  next();
});

function requireAuth(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.username) return res.redirect('/login');
    if (role === 'admin' && res.locals.user?.tier !== 'ADMIN') return res.redirect('/dashboard');
    next();
  };
}

// ─── AUTH ─────────────────────────────────────────────────────────────────
app.get('/login', (req, res) => {
  if (req.session.username) return res.redirect('/dashboard');
  res.render('layout', { page: 'login', title: 'Sign In — Data Command', error: null });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const u = store.findUser((username || '').trim().toLowerCase());
  if (!u || u.password !== password) {
    return res.status(401).render('layout', {
      page: 'login', title: 'Sign In — Data Command',
      error: 'Invalid credentials.'
    });
  }
  req.session.username = u.username;
  res.redirect(u.tier === 'ADMIN' ? '/admin-dashboard' : '/dashboard');
});

app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/login')));

app.get('/', (req, res) => res.redirect(req.session.username ? '/dashboard' : '/pricing'));

// ─── DASHBOARD ────────────────────────────────────────────────────────────
app.get('/dashboard', requireAuth(), (req, res) => {
  const username = req.session.username;
  const lists = store.listsFor(username);

  const stats = [
    { label: 'Lookups Remaining', value: res.locals.user.tier === 'ADMIN' ? '∞' : `${res.locals.user.credits} / ${res.locals.user.creditsMax}` },
    { label: 'Lists Built This Month', value: lists.length },
    { label: 'Account Tier', value: res.locals.user.tier }
  ];

  res.render('layout', {
    page: 'dashboard',
    title: 'Dashboard — Data Command',
    live: products.LIVE,
    coming: products.COMING_SOON,
    wholesale: products.WHOLESALE_TOOLKIT,
    stats
  });
});

// Marketing Command Notify Me — dashboard PwP cross-sell
app.post('/api/notify-marketing-command', (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email required.' });
  store.addNotifySignup('marketing-command', email);
  res.json({ ok: true });
});

// ─── LOOKUP VIEW ──────────────────────────────────────────────────────────
app.get('/lookup/:type', requireAuth(), (req, res) => {
  const product = products.liveById(req.params.type);
  if (!product) return res.redirect('/dashboard');
  res.render('layout', {
    page: 'lookup',
    title: `${product.name} — Data Command`,
    product
  });
});

// ─── LOOKUP API (JSON) ────────────────────────────────────────────────────
app.post('/api/lookup/:type', requireAuth(), async (req, res) => {
  const product = products.liveById(req.params.type);
  if (!product) return res.status(404).json({ error: 'Unknown product.' });

  const user = store.findUser(req.session.username);
  if (!user) return res.status(401).json({ error: 'Session expired.' });
  if (user.tier !== 'ADMIN' && user.credits < product.cost) {
    return res.status(402).json({ error: `Insufficient credits. This lookup costs ${product.cost}; you have ${user.credits}. Upgrade on /pricing.` });
  }

  let result;
  try {
    switch (product.api) {
      case 'melissa':          result = await melissa.personSearch(req.body); break;
      case 'opencorporates':   result = await opencorp.search(req.body); break;
      case 'rentcast-property':result = await rentcast.propertyRecord(req.body); break;
      case 'rentcast-avm':     result = await rentcast.avm(req.body); break;
      case 'rentcast-comps':   result = await rentcast.comps(req.body); break;
      case 'rent-combined': {
        const rent = await rentcast.rentAvm(req.body);
        result = { rent_avm: rent, hud_fmr: { note: 'HUD FMR lookup requires state + county FIPS. Surface via address geocoding in v2.' } };
        break;
      }
      case 'stortrack':        result = await stortrack.facilitySearch(req.body); break;
      case 'full-stack':       result = await fullStackPull(req.body); break;
      default: result = { error: 'Unsupported lookup.' };
    }
  } catch (err) {
    console.error('[lookup] failed:', err);
    return res.status(500).json({ error: 'Lookup failed: ' + err.message });
  }

  // Decrement credits on success (result without error) only
  const hasError = result && result.error;
  if (!hasError) store.decrementCredits(user.username, product.cost);

  // Refresh user state in the response so the UI can update credits instantly
  res.json({
    ok: !hasError,
    result,
    cost: product.cost,
    credits_remaining: user.tier === 'ADMIN' ? '∞' : user.credits,
    credits_max: user.tier === 'ADMIN' ? '∞' : user.creditsMax
  });
});

// ─── LISTS ────────────────────────────────────────────────────────────────
app.get('/lists', requireAuth(), (req, res) => {
  const lists = store.listsFor(req.session.username);
  res.render('layout', { page: 'lists', title: 'Lists — Data Command', lists });
});

app.get('/lists/:id', requireAuth(), (req, res) => {
  const list = store.listById(req.params.id);
  if (!list || list.owner !== req.session.username) return res.redirect('/lists');
  res.render('layout', { page: 'list-detail', title: `${list.name} — Data Command`, list });
});

app.get('/lists/:id/export', requireAuth(), (req, res) => {
  const list = store.listById(req.params.id);
  if (!list || list.owner !== req.session.username) return res.redirect('/lists');
  const csv = toCsv(list.records);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename(list.name)}.csv"`);
  res.send(csv);
});

app.post('/lists/:id/delete', requireAuth(), (req, res) => {
  store.deleteList(req.params.id, req.session.username);
  res.redirect('/lists');
});

app.post('/lists/new', requireAuth(), (req, res) => {
  const { name, source, record_json } = req.body;
  let initialRecords = [];
  if (record_json) {
    try { initialRecords = [JSON.parse(record_json)]; } catch {}
  }
  const list = store.createList(req.session.username, name || 'Untitled list', source || 'manual', initialRecords);
  res.redirect('/lists/' + list.id);
});

app.post('/lists/:id/append', requireAuth(), (req, res) => {
  const list = store.listById(req.params.id);
  if (!list || list.owner !== req.session.username) return res.status(404).json({ error: 'not found' });
  const record = req.body.record || req.body;
  store.appendToList(list.id, record);
  res.json({ ok: true, count: list.records.length });
});

// ─── PRICING + ABOUT ──────────────────────────────────────────────────────
app.get('/pricing', (req, res) => res.render('layout', { page: 'pricing', title: 'Pricing — Data Command' }));
app.get('/about',   (req, res) => res.render('layout', { page: 'about',   title: 'About — Data Command' }));
app.get('/signup',  (req, res) => res.render('layout', { page: 'signup',  title: 'Start Free Trial — Data Command' }));

// ─── NOTIFY ME ────────────────────────────────────────────────────────────
app.post('/api/notify', (req, res) => {
  const { product_id, email } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email required.' });
  const product = products.comingById(product_id);
  if (!product) return res.status(404).json({ error: 'Unknown product.' });
  const entry = store.addNotifySignup(product_id, email);
  res.json({ ok: true, entry: { id: entry.id, product: product.name, email: entry.email } });
});

app.post('/api/notify-free-trial', (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Valid email required.' });
  store.addNotifySignup('free-trial', email);
  res.json({ ok: true });
});

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────
app.get('/admin-dashboard', requireAuth('admin'), (req, res) => {
  const counts = store.notifyCountsByProduct();
  const topNotify = Object.entries(counts)
    .map(([productId, count]) => ({
      productId,
      product: products.comingById(productId)?.name || productId,
      count
    }))
    .filter(x => x.product)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const stats = [
    { label: 'Active Subscribers', value: 47 },
    { label: 'MRR',                value: '$4,233' },
    { label: 'Lookups This Month', value: '8,247' },
    { label: 'Notify Me Signups',  value: store.notifySignups.length }
  ];

  res.render('layout', {
    page: 'admin-dashboard',
    title: 'Admin — Data Command',
    stats,
    subscribers: store.subscribers,
    topNotify
  });
});

// ─── UTIL ─────────────────────────────────────────────────────────────────
function toCsv(rows) {
  if (!rows || !rows.length) return '';
  const keys = Array.from(rows.reduce((s, r) => { Object.keys(r || {}).forEach(k => s.add(k)); return s; }, new Set()));
  const esc = v => {
    if (v == null) return '';
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
}

function safeFilename(n) {
  return (n || 'list').replace(/[^a-z0-9._-]/gi, '_');
}

// Health
app.get('/_health', (_req, res) => res.json({ ok: true, version: APP_VERSION, deployed: LAST_DEPLOY }));

// 404
app.use((req, res) => res.status(404).render('layout', { page: 'not-found', title: 'Not Found — Data Command' }));

// Error
app.use((err, req, res, next) => {
  console.error('[error]', err);
  if (res.headersSent) return next(err);
  res.status(500).send('Server error: ' + (err.message || 'unknown'));
});

app.listen(PORT, () => {
  console.log('');
  console.log(`  Data Command ${APP_VERSION}`);
  console.log(`  Last deploy: ${LAST_DEPLOY}`);
  console.log(`  Running on http://localhost:${PORT}`);
  console.log(`  Auth: set ADMIN_PASSWORD in Railway env vars`);
  console.log('');
});
