/**
 * auth.js – SmartPark
 * Handles sign-in, sign-up, logout, and tab switching.
 */

function switchTab(tab) {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const tabs = document.querySelectorAll('.auth-tab');
  tabs.forEach(t => t.classList.remove('active'));

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    tabs[0].classList.add('active');
  } else {
    signupForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabs[1].classList.add('active');
  }
}

function setButtonLoading(btnId, isLoading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  const text = btn.querySelector('.btn-text');
  const spinner = btn.querySelector('.btn-spinner');
  if (isLoading) {
    btn.disabled = true;
    if (text) text.classList.add('hidden');
    if (spinner) spinner.classList.remove('hidden');
  } else {
    btn.disabled = false;
    if (text) text.classList.remove('hidden');
    if (spinner) spinner.classList.add('hidden');
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) {
    showToast('Please fill in both fields.', 'error');
    return;
  }
  setButtonLoading('login-btn', true);
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  setButtonLoading('login-btn', false);
  if (error) {
    showToast(error.message || 'Login failed.', 'error');
    return;
  }
  showToast('Welcome back!', 'success');
}

async function handleSignup(e) {
  e.preventDefault();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  if (!email || !password) {
    showToast('Please fill in both fields.', 'error');
    return;
  }
  if (password.length < 6) {
    showToast('Password must be at least 6 characters.', 'error');
    return;
  }
  setButtonLoading('signup-btn', true);
  const { data, error } = await supabaseClient.auth.signUp({ email, password });
  setButtonLoading('signup-btn', false);
  if (error) {
    showToast(error.message || 'Signup failed.', 'error');
    return;
  }
  if (data?.user?.identities?.length) {
    showToast('Account created! You are now signed in.', 'success');
  } else {
    showToast('Account created! Check your email for a confirmation link.', 'success');
  }
}

async function handleLogout() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    showToast('Logout failed. Try again.', 'error');
    return;
  }
  showToast('Logged out.', 'info');
}