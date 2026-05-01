/**
 * dashboard.js – SmartPark
 * Real-time slot monitoring, slot cards, parking map, summary counts.
 */

let _realtimeChannel = null;

async function initDashboard() {
  const { data, error } = await supabaseClient
    .from('parking_slots')
    .select('slot_name, status');

  if (error) {
    console.error('[Dashboard] Initial fetch error:', error);
    setConnectionState(false);
    initialiseEmptySlots();
  } else {
    applySlotsToUI(data);
    setConnectionState(true);
  }

  subscribeToRealtime();
}

function subscribeToRealtime() {
  if (_realtimeChannel) {
    supabaseClient.removeChannel(_realtimeChannel);
  }

  _realtimeChannel = supabaseClient
    .channel('parking-slots-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'parking_slots' },
      (payload) => {
        if (payload.new) {
          updateSingleSlot(payload.new.slot_name, payload.new.status);
        }
        recalculateSummary();
        setConnectionState(true);
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setConnectionState(true);
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
        setConnectionState(false);
        setTimeout(() => {
          if (_realtimeChannel) subscribeToRealtime();
        }, 5000);
      }
    });
}

function applySlotsToUI(slotsData) {
  const slotMap = {};
  if (slotsData) {
    slotsData.forEach(row => { slotMap[row.slot_name] = row.status; });
  }

  SLOT_NAMES.forEach(name => {
    const status = slotMap[name] || null;
    updateSingleSlot(name, status);
  });

  recalculateSummary();
  generateSlotCards();
}

function initialiseEmptySlots() {
  SLOT_NAMES.forEach(name => updateSingleSlot(name, null));
  recalculateSummary();
  generateSlotCards();
}

function updateSingleSlot(slotName, status) {
  const card = document.getElementById(`card-${slotName}`);
  const mapSlot = document.getElementById(`map-${slotName}`);

  let className, badgeText, iconEmoji;

  if (status === 'empty') {
    className = 'available';
    badgeText = 'Available';
    iconEmoji = '🟢';
  } else if (status === 'occupied') {
    className = 'occupied';
    badgeText = 'Occupied';
    iconEmoji = '🔴';
  } else if (status === 'reserved') {
    className = 'reserved';
    badgeText = 'Reserved';
    iconEmoji = '🟡';
  } else {
    className = 'unknown';
    badgeText = 'No Data';
    iconEmoji = '⚪';
  }

  // Update card
  if (card) {
    card.className = `slot-card ${className}`;
    const badge = card.querySelector('.slot-status-badge');
    const icon = card.querySelector('.slot-icon');
    if (badge) {
      badge.textContent = badgeText;
      badge.className = `slot-status-badge ${className}`;
    }
    if (icon) {
      icon.textContent = iconEmoji;
      icon.className = `slot-icon ${className}`;
    }
  }

  // Update map
  if (mapSlot) {
    mapSlot.className = `map-slot ${className}`;
    const statusEl = mapSlot.querySelector('.map-slot-status');
    if (statusEl) statusEl.textContent = badgeText;
  }
}

function generateSlotCards() {
  const grid = document.getElementById('slot-grid');
  if (!grid) return;

  grid.innerHTML = '';

  SLOT_NAMES.forEach(name => {
    const card = document.createElement('div');
    card.id = `card-${name}`;
    card.className = 'slot-card unknown';

    card.innerHTML = `
      <div class="slot-card-top">
        <span class="slot-name">${slotDisplayName(name)}</span>
        <span class="slot-status-badge unknown">No Data</span>
      </div>
      <div class="slot-icon unknown">⚪</div>
      <button class="btn-book" onclick="openBookingModal('${name}')" title="Book this slot">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        Book
      </button>
    `;

    grid.appendChild(card);
  });
}

function recalculateSummary() {
  let available = 0;
  let occupied = 0;

  SLOT_NAMES.forEach(name => {
    const card = document.getElementById(`card-${name}`);
    if (!card) return;
    if (card.classList.contains('available')) available++;
    else if (card.classList.contains('occupied')) occupied++;
  });

  document.getElementById('total-count').textContent = SLOT_NAMES.length;
  document.getElementById('available-count').textContent = available;
  document.getElementById('occupied-count').textContent = occupied;

  const badge = document.getElementById('last-updated');
  if (badge) {
    badge.textContent = `Updated ${new Date().toLocaleTimeString('en-IN')}`;
  }
}

function setConnectionState(connected) {
  const dot = document.getElementById('live-dot');
  const text = document.getElementById('live-text');
  const indicator = document.getElementById('live-indicator');

  if (dot) {
    dot.className = connected ? 'live-dot connected' : 'live-dot disconnected';
  }
  if (text) {
    text.textContent = connected ? 'Live' : 'Offline';
  }
  if (indicator) {
    indicator.style.borderColor = connected ? 'var(--success)' : 'var(--danger)';
  }
}

function cleanupDashboard() {
  if (_realtimeChannel) {
    supabaseClient.removeChannel(_realtimeChannel);
    _realtimeChannel = null;
  }
}