/**
 * booking.js – SmartPark
 * Booking modal, conflict checking, booking list, cancellation.
 */

let _currentBookingSlot = null;

async function openBookingModal(slotName) {
  const { data } = await supabaseClient.auth.getUser();
  if (!data?.user) {
    showToast('Please sign in to book a slot.', 'error');
    return;
  }

  _currentBookingSlot = slotName;

  document.getElementById('modal-slot-name').textContent =
    `Slot: ${slotDisplayName(slotName)}`;
  document.getElementById('modal-error').classList.add('hidden');
  document.getElementById('modal-error').textContent = '';

  const today = new Date();
  document.getElementById('booking-date').value = today.toISOString().split('T')[0];

  const nowHour = today.getHours();
  const startHour = String(nowHour).padStart(2, '0');
  const endHour = String(Math.min(nowHour + 1, 23)).padStart(2, '0');
  document.getElementById('booking-start').value = `${startHour}:00`;
  document.getElementById('booking-end').value = `${endHour}:00`;

  updateDurationHint();
  document.getElementById('booking-modal').classList.remove('hidden');
}

function closeBookingModal() {
  document.getElementById('booking-modal').classList.add('hidden');
  _currentBookingSlot = null;
}

function closeModalOnBackdrop(e) {
  if (e.target === document.getElementById('booking-modal')) {
    closeBookingModal();
  }
}

function updateDurationHint() {
  const date = document.getElementById('booking-date').value;
  const start = document.getElementById('booking-start').value;
  const end = document.getElementById('booking-end').value;
  const hint = document.getElementById('duration-hint');

  if (!date || !start || !end) {
    hint.textContent = 'Duration: –';
    return;
  }

  const startISO = `${date}T${start}:00`;
  const endISO = `${date}T${end}:00`;
  hint.textContent = `Duration: ${formatDuration(startISO, endISO)}`;
}

document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('booking-date');
  const startInput = document.getElementById('booking-start');
  const endInput = document.getElementById('booking-end');
  if (dateInput) dateInput.addEventListener('change', updateDurationHint);
  if (startInput) startInput.addEventListener('change', updateDurationHint);
  if (endInput) endInput.addEventListener('change', updateDurationHint);
});

async function confirmBooking() {
  const date = document.getElementById('booking-date').value;
  const start = document.getElementById('booking-start').value;
  const end = document.getElementById('booking-end').value;
  const errorEl = document.getElementById('modal-error');

  if (!date || !start || !end) {
    errorEl.textContent = 'Please fill in all fields.';
    errorEl.classList.remove('hidden');
    return;
  }

  const startISO = `${date}T${start}:00`;
  const endISO = `${date}T${end}:00`;
  const now = new Date();
  const startDate = new Date(startISO);

  if (startDate <= now) {
    errorEl.textContent = 'Start time must be in the future.';
    errorEl.classList.remove('hidden');
    return;
  }

  if (startDate >= new Date(endISO)) {
    errorEl.textContent = 'End time must be after start time.';
    errorEl.classList.remove('hidden');
    return;
  }

  errorEl.classList.add('hidden');

  setButtonLoading('confirm-booking-btn', true);

  const { data: overlaps, error: overlapError } = await supabaseClient
    .from('bookings')
    .select('id')
    .eq('slot_name', _currentBookingSlot)
    .neq('status', 'cancelled')
    .lt('start_time', endISO)
    .gt('end_time', startISO)
    .limit(1);

  if (overlapError) {
    setButtonLoading('confirm-booking-btn', false);
    errorEl.textContent = 'Could not verify availability. Please try again.';
    errorEl.classList.remove('hidden');
    return;
  }

  if (overlaps && overlaps.length > 0) {
    setButtonLoading('confirm-booking-btn', false);
    errorEl.textContent = 'This time slot is already booked. Please choose a different time.';
    errorEl.classList.remove('hidden');
    return;
  }

  const { data: userData } = await supabaseClient.auth.getUser();
  const userId = userData?.user?.id;

  const { error: insertError } = await supabaseClient
    .from('bookings')
    .insert({
      user_id: userId,
      slot_name: _currentBookingSlot,
      start_time: startISO,
      end_time: endISO,
      status: 'confirmed'
    });

  setButtonLoading('confirm-booking-btn', false);

  if (insertError) {
    errorEl.textContent = insertError.message || 'Booking failed. Please try again.';
    errorEl.classList.remove('hidden');
    return;
  }

  showToast(`Slot ${slotDisplayName(_currentBookingSlot)} booked successfully!`, 'success');
  closeBookingModal();
  loadMyBookings();
}

async function loadMyBookings() {
  const container = document.getElementById('bookings-list');
  if (!container) return;

  const { data: userData } = await supabaseClient.auth.getUser();
  if (!userData?.user) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <p>Sign in to view your bookings.</p>
      </div>`;
    return;
  }

  const { data, error } = await supabaseClient
    .from('bookings')
    .select('*')
    .eq('user_id', userData.user.id)
    .order('start_time', { ascending: true })
    .limit(20);

  if (error) {
    container.innerHTML = `<div class="empty-state"><p>Unable to load bookings.</p></div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <p>No bookings yet. Book an available slot above.</p>
      </div>`;
    return;
  }

  container.innerHTML = data.map(booking => `
    <div class="booking-item">
      <div class="booking-slot-badge">${slotDisplayName(booking.slot_name)}</div>
      <div class="booking-details">
        <div class="booking-title">${slotDisplayName(booking.slot_name)}</div>
        <div class="booking-time">
          ${formatDateTime(booking.start_time)} → ${formatDateTime(booking.end_time)}
        </div>
      </div>
      <span class="booking-status ${booking.status}">${booking.status}</span>
      ${booking.status === 'confirmed' ? `
        <button class="btn-cancel" onclick="cancelBooking('${booking.id}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          Cancel
        </button>
      ` : ''}
    </div>
  `).join('');
}

async function cancelBooking(bookingId) {
  const { error } = await supabaseClient
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId);

  if (error) {
    showToast('Could not cancel booking. Please try again.', 'error');
    return;
  }

  showToast('Booking cancelled.', 'info');
  loadMyBookings();
}