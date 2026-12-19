'use strict';
const form = document.getElementById('editor-login');
const password = document.getElementById('password');
const submit = form.querySelector('button');
const loginStatus = document.getElementById('login-status');

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  loginStatus.textContent = '';
  try {
    const response = await fetch('/tavern/editor-login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({password: password.value}),
    });
    if (response.status === 204) {
      password.value = '';
      window.location.replace('/tavern/editor.html');
      return;
    }
    const data = await response.json();
    loginStatus.textContent = typeof data.detail === 'string' ? data.detail : 'Не удалось подтвердить пароль.';
  } catch {
    loginStatus.textContent = 'Не удалось связаться с сервером.';
  }
  password.value = '';
  submit.disabled = false;
  password.focus();
});
submit.disabled = false;
