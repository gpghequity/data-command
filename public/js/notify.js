(function () {
  const signup = document.getElementById('signup-form');
  if (signup) {
    const email = document.getElementById('signup-email');
    const success = document.getElementById('signup-success');
    const successEmail = document.getElementById('signup-success-email');
    signup.addEventListener('submit', async e => {
      e.preventDefault();
      const res = await fetch('/api/notify-free-trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.value })
      });
      const data = await res.json();
      if (data.ok) {
        successEmail.textContent = email.value;
        success.hidden = false;
      } else {
        alert(data.error || 'Something went wrong.');
      }
    });
  }
})();
