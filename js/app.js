/**
 * app.js – SmartPark
 * Supabase initialisation, shared utilities, SW registration
 */

// ── Supabase Config ──────────────────────────────────────────────
const SUPABASE_URL     = 'https://sbngkozcyiksqnmeqxaw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNibmdrb3pjeWlrc3FubWVxeGF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY1MjI5MTksImV4cCI6MjA5MjA5ODkxOX0.K31yDqOCxXWHyZcAwwZ9hOXPjMpp1iRMo2LVXpLRJTU';

// Initialise the Supabase client (use a different variable name to avoid conflict with the SDK's global)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Slot Names ───────────────────────────────────────────────────
const SLOT_NAMES = ['slot1', 'slot2', 'slot3', 'slot4'];

// ── Toast Notification ───────────────────────────────────────────
let _toastTimer = null;

function showToast(message, type = 'info', duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast ${type} show`;

  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

// ── Format helpers ───────────────────────────────────────────────
function formatDateTime(iso) {
  if (!iso) return '–';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
}

function formatDuration(start, end) {
  const diffMs = new Date(end) - new Date(start);
  if (diffMs <= 0) return '–';
  const mins = Math.round(diffMs / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

function slotDisplayName(name) {
  return name.replace('slot', 'Slot ');
}

// ── Screen toggling ──────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(el => el.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

// ── Password toggle ──────────────────────────────────────────────
function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  btn.style.opacity = isText ? '1' : '0.5';
}

// ── Service Worker Registration ──────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            showToast('App updated – refresh for the latest version.', 'info', 5000);
          }
        });
      });
    } catch (err) {
      console.warn('[SmartPark] Service worker registration failed:', err);
    }
  });
}

// ── Auth state listener ──────────────────────────────────────────
supabaseClient.auth.onAuthStateChange(async (event, session) => {
  console.log('[SmartPark] Auth event:', event);

  if (session?.user) {
    const email = session.user.email || '';
    document.getElementById('user-email').textContent = email;
    document.getElementById('user-avatar').textContent = email.charAt(0).toUpperCase();

    showScreen('dashboard-screen');
    await initDashboard();
    await loadMyBookings();
  } else {
    if (typeof cleanupDashboard === 'function') cleanupDashboard();
    showScreen('auth-screen');
  }
});