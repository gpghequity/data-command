(function () {
  const modal = document.getElementById('notify-modal');
  const form = document.getElementById('notify-form');
  if (!modal || !form) return;
  const productIdInput = document.getElementById('notify-product-id');
  const productNameSpan = document.getElementById('notify-product-name');
  const emailInput = document.getElementById('notify-email');
  const success = document.getElementById('notify-success');
  const successEmail = document.getElementById('notify-success-email');

  function openModal(id, name) {
    productIdInput.value = id;
    productNameSpan.textContent = name;
    emailInput.value = '';
    success.hidden = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => emailInput.focus(), 50);
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }
  document.querySelectorAll('.notify-btn').forEach(b => {
    b.addEventListener('click', () => openModal(b.dataset.productId, b.dataset.productName));
  });
  modal.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = { product_id: productIdInput.value, email: emailInput.value };
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data.ok) {
      successEmail.textContent = data.entry.email;
      success.hidden = false;
      setTimeout(closeModal, 2000);
    } else {
      alert(data.error || 'Something went wrong.');
    }
  });

  // ─── Marketing Command Notify Me (PwP cross-sell) ───
  const mcBtn = document.getElementById('mc-notify-btn');
  const mcModal = document.getElementById('mc-modal');
  const mcForm = document.getElementById('mc-notify-form');
  if (mcBtn && mcModal && mcForm) {
    const mcEmail = document.getElementById('mc-email');
    const mcSuccess = document.getElementById('mc-success');
    const mcSuccessEmail = document.getElementById('mc-success-email');
    const mcOpen = () => { mcModal.classList.add('is-open'); mcModal.setAttribute('aria-hidden', 'false'); mcEmail.value = ''; mcSuccess.hidden = true; setTimeout(() => mcEmail.focus(), 50); };
    const mcClose = () => { mcModal.classList.remove('is-open'); mcModal.setAttribute('aria-hidden', 'true'); };
    mcBtn.addEventListener('click', mcOpen);
    mcModal.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', mcClose));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mcModal.classList.contains('is-open')) mcClose(); });
    mcForm.addEventListener('submit', async e => {
      e.preventDefault();
      const res = await fetch('/api/notify-marketing-command', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mcEmail.value })
      });
      const data = await res.json();
      if (data.ok) {
        mcSuccessEmail.textContent = mcEmail.value;
        mcSuccess.hidden = false;
        setTimeout(mcClose, 2200);
      } else { alert(data.error || 'Something went wrong.'); }
    });
  }
})();
