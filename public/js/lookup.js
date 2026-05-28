(function () {
  const form = document.getElementById('lookup-form');
  if (!form) return;
  const emptyEl = document.getElementById('result-empty');
  const loadingEl = document.getElementById('result-loading');
  const bodyEl = document.getElementById('result-body');
  const outputEl = document.getElementById('result-output');
  const runBtn = document.getElementById('run-btn');
  const saveBtn = document.getElementById('save-list');
  const exportBtn = document.getElementById('export-csv');
  const runAgainBtn = document.getElementById('run-again');

  let lastResult = null;
  const productId = form.dataset.type;

  function show(el) {
    emptyEl.hidden = el !== emptyEl;
    loadingEl.hidden = el !== loadingEl;
    bodyEl.hidden = el !== bodyEl;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = {};
    new FormData(form).forEach((v, k) => { body[k] = v; });
    show(loadingEl);
    runBtn.disabled = true;

    try {
      const res = await fetch('/api/lookup/' + productId, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      lastResult = data.result;
      renderResult(data);
    } catch (err) {
      outputEl.innerHTML = `<div class="result-error">Request failed: ${escapeHtml(err.message)}</div>`;
      show(bodyEl);
    }
    runBtn.disabled = false;
  });

  runAgainBtn?.addEventListener('click', () => {
    form.reset();
    show(emptyEl);
    lastResult = null;
  });

  saveBtn?.addEventListener('click', () => {
    if (!lastResult) return;
    // Flatten the result for list storage — uses the first top-level object-like record.
    let record = {};
    if (Array.isArray(lastResult?.top_matches)) record = lastResult.top_matches[0] || {};
    else if (Array.isArray(lastResult?.comps) && lastResult.comps.length) record = lastResult.comps[0];
    else if (lastResult?.bundle?.property) record = lastResult.bundle.property;
    else record = flattenObject(lastResult);

    const name = prompt('Save to list — list name:', `${productId} — ${new Date().toISOString().slice(0,10)}`);
    if (!name) return;

    const form2 = document.createElement('form');
    form2.method = 'POST';
    form2.action = '/lists/new';
    form2.innerHTML = `
      <input type="hidden" name="name" value="${escapeAttr(name)}">
      <input type="hidden" name="source" value="${escapeAttr(productId)}">
      <input type="hidden" name="record_json" value="${escapeAttr(JSON.stringify(record))}">
    `;
    document.body.appendChild(form2);
    form2.submit();
  });

  exportBtn?.addEventListener('click', () => {
    if (!lastResult) return;
    const rows = Array.isArray(lastResult?.top_matches) ? lastResult.top_matches
               : Array.isArray(lastResult?.comps) ? lastResult.comps
               : [flattenObject(lastResult)];
    const csv = toCsv(rows);
    download(csv, `${productId}_export.csv`, 'text/csv');
  });

  // ─── RENDER ───
  function renderResult(data) {
    if (!data || !data.result) {
      outputEl.innerHTML = `<div class="result-error">No data returned.</div>`;
      return show(bodyEl);
    }
    const r = data.result;
    if (r.error) {
      outputEl.innerHTML = `<div class="result-error"><strong>Error:</strong> ${escapeHtml(r.error)}</div>`;
      return show(bodyEl);
    }

    // Full-stack pull has special shape
    if (r.bundle && r.report) {
      outputEl.innerHTML = renderFullStack(r, data);
      return show(bodyEl);
    }

    const sections = [];
    sections.push(`<div class="result-note">${data.cost} credit${data.cost>1?'s':''} deducted. ${data.credits_remaining}/${data.credits_max} remaining.</div>`);

    // Top-level atomic fields
    const topFields = Object.entries(r).filter(([k, v]) => k !== '_raw' && !Array.isArray(v) && typeof v !== 'object');
    if (topFields.length) {
      sections.push(`<div class="result-section"><div class="result-section-h">Result</div>` +
        topFields.map(([k,v]) => renderRow(k, v)).join('') + `</div>`);
    }

    // Arrays of scalars (phones, emails)
    ['phones','emails','relatives'].forEach(k => {
      if (Array.isArray(r[k]) && r[k].length) {
        sections.push(`<div class="result-section"><div class="result-section-h">${k}</div>` +
          r[k].map(v => `<div class="result-row"><span class="val">${escapeHtml(String(v))}</span></div>`).join('') + `</div>`);
      }
    });

    // Comps or matches list
    if (Array.isArray(r.comps) && r.comps.length) sections.push(renderTableSection('Comparable Sales', r.comps));
    if (Array.isArray(r.top_matches) && r.top_matches.length) sections.push(renderTableSection('Top Matches', r.top_matches));

    // Note field
    if (r.note) sections.push(`<div class="result-note">${escapeHtml(r.note)}</div>`);

    // Fallback — if nothing rendered, show JSON
    if (sections.length <= 1) {
      sections.push(`<div class="result-section"><div class="result-section-h">Raw</div><pre class="intel-body">${escapeHtml(JSON.stringify(r, null, 2))}</pre></div>`);
    }

    outputEl.innerHTML = sections.join('');
    show(bodyEl);
  }

  function renderFullStack(r, data) {
    const b = r.bundle || {};
    const rep = r.report || {};
    let html = `<div class="result-note">${data.cost} credits deducted. ${data.credits_remaining}/${data.credits_max} remaining.</div>`;
    html += `<div class="result-section"><div class="result-section-h">Lender Intelligence Report</div><pre class="intel-body">${escapeHtml(rep.text || '')}</pre></div>`;
    if (b.property && !b.property.error) html += renderObjectSection('Property Record', b.property);
    if (b.avm && !b.avm.error) html += renderObjectSection('AVM', b.avm);
    if (b.rent && !b.rent.error) html += renderObjectSection('Rent Estimate', b.rent);
    if (b.comps && !b.comps.error && b.comps.comps) html += renderTableSection('Comps', b.comps.comps);
    if (b.owner_skip) html += renderObjectSection('Owner Skip Trace', b.owner_skip);
    if (b.llc) html += renderObjectSection('LLC Unmask', b.llc);
    if (b.errors && Object.keys(b.errors).length) {
      html += `<div class="result-section"><div class="result-section-h">Data Gaps</div>` +
        Object.entries(b.errors).map(([k,v]) => `<div class="result-row"><span class="key">${escapeHtml(k)}</span><span class="val">${escapeHtml(String(v))}</span></div>`).join('') +
        `</div>`;
    }
    return html;
  }

  function renderObjectSection(title, obj) {
    if (!obj || typeof obj !== 'object') return '';
    const scalars = Object.entries(obj).filter(([k, v]) => k !== '_raw' && !Array.isArray(v) && typeof v !== 'object');
    return `<div class="result-section"><div class="result-section-h">${escapeHtml(title)}</div>` +
      scalars.map(([k,v]) => renderRow(k, v)).join('') + `</div>`;
  }

  function renderTableSection(title, rows) {
    if (!rows || !rows.length) return '';
    const keys = Array.from(rows.reduce((s, r) => { Object.keys(r||{}).filter(k => k !== '_raw').forEach(k => s.add(k)); return s; }, new Set()));
    let html = `<div class="result-section"><div class="result-section-h">${escapeHtml(title)} (${rows.length})</div><div class="table-wrap"><table class="dc-table"><thead><tr>` +
      keys.map(k => `<th>${escapeHtml(k.replace(/_/g,' '))}</th>`).join('') + `</tr></thead><tbody>`;
    rows.forEach(r => {
      html += `<tr>` + keys.map(k => `<td>${escapeHtml(formatValue(r[k]))}</td>`).join('') + `</tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  }

  function renderRow(key, val) {
    return `<div class="result-row"><span class="key">${escapeHtml(key.replace(/_/g,' '))}</span><span class="val">${escapeHtml(formatValue(val))}</span></div>`;
  }

  function formatValue(v) {
    if (v == null) return '—';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  function flattenObject(obj, prefix = '') {
    const flat = {};
    for (const [k, v] of Object.entries(obj || {})) {
      if (k === '_raw') continue;
      const key = prefix ? `${prefix}.${k}` : k;
      if (v != null && typeof v === 'object' && !Array.isArray(v)) {
        Object.assign(flat, flattenObject(v, key));
      } else {
        flat[key] = Array.isArray(v) ? v.join('; ') : v;
      }
    }
    return flat;
  }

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

  function download(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[c]));
  }
  function escapeAttr(s) { return escapeHtml(s).replace(/\n/g, '&#10;'); }
})();
