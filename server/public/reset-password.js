const token = new URLSearchParams(location.search).get('token');
history.replaceState(null, '', location.pathname); // keep the token out of browser history
const form = document.getElementById('form');
const message = document.getElementById('message');
const show = (text) => { message.textContent = text; };

if (!token) {
  form.hidden = true;
  show('This link is incomplete. Open the full link from your email.');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const newPassword = document.getElementById('password').value;
  if (newPassword !== document.getElementById('confirm').value) return show('The passwords do not match.');
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const res = await fetch('/api/v1/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword })
    });
    if (!res.ok) return show((await res.json()).error.message);
    form.hidden = true;
    show('Your password has been changed. You can now log in to FindIt.');
  } catch {
    show('Could not reach the server. Please try again.');
  } finally {
    button.disabled = false;
  }
});
