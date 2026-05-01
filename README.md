# SmartPark – PWA MVP

A **Progressive Web App** for real-time smart parking slot monitoring and booking.
Built with vanilla HTML, CSS, JavaScript, and Supabase.

---

## Features

- 🔐 **User Authentication** – Sign up, login, and logout via Supabase Auth
- 🚥 **Real-Time Slot Monitoring** – Live updates via Supabase Realtime (no polling)
- 📅 **Slot Booking** – Book an available slot with date/time; conflict detection built in
- 📋 **My Bookings** – View upcoming bookings and cancel if needed
- 🌐 **PWA** – Installable on mobile/desktop, works offline (cached UI)
- 📱 **Responsive** – Clean light-mode UI, mobile‑friendly
- 🎓 **Perfect for college project demos**

---

## Project Structure
smartpark-pwa/
├── index.html ← Main HTML (auth, dashboard, modal, toast)
├── manifest.json ← PWA manifest
├── sw.js ← Service worker (offline caching)
├── css/
│ └── style.css ← All styles (light mode, clean)
├── js/
│ ├── app.js ← Supabase init, shared helpers, PWA registration
│ ├── auth.js ← Login, signup, logout handlers
│ ├── dashboard.js ← Slot cards, parking map, real-time updates
│ └── booking.js ← Booking modal, conflict check, booking list
├── icons/
│ ├── icon-192.png ← PWA icon (192×192)
│ └── icon-512.png ← PWA icon (512×512)
├── setup.sql ← Database setup (bookings table, RLS, realtime)
└── README.md ← This file


---

## Setup Instructions

### 1. Database Setup (Supabase)

1. Log in to your [Supabase Dashboard](https://app.supabase.com).
2. Open your project (`sbngkozcyiksqnmeqxaw`).
3. Go to **SQL Editor**.
4. Copy the contents of `setup.sql` and run it **all at once**.
5. This will:
   - Create the `bookings` table
   - Enable Row Level Security (RLS) with proper policies
   - Add `parking_slots` to the realtime publication

### 2. Confirm Realtime Is Enabled

1. In your Supabase dashboard, go to **Database → Replication**.
2. Ensure the `parking_slots` table is listed under the `supabase_realtime` publication.
3. If not, the `setup.sql` script handles this.

### 3. Deploy to GitHub Pages

1. Push this entire folder to a GitHub repository.
2. Go to **Settings → Pages**.
3. Select the branch (e.g., `main`) and folder (`/ (root)`).
4. Click **Save**.
5. Your site will be live at `https://<username>.github.io/<repo-name>/`.

> **Note:** GitHub Pages serves over HTTPS, which is required for service workers and PWA install prompts.

### 4. Test the App

- Open the deployed URL.
- Use the **Demo Account** (shown on the login screen):
  - Email: `demo@smartpark.com`
  - Password: `demo123`
- You can also create a new account.

---

## Demo Account

After setting up, create a demo user by signing up with these credentials
(if email confirmation is disabled in your Supabase Auth settings):

- **Email:** `demo@smartpark.com`
- **Password:** `demo123`

Or simply use the signup form to create any account.

---

## PWA Icons

Placeholder icons (192×192 and 512×512) are included in the `icons/` folder.
For a better experience, replace them with your own PNG icons.

---

## Realtime Notes

- Slot status updates are pushed from the database via Supabase Realtime.
- If the physical ESP8266 sensors update the `parking_slots` table,
  the dashboard will reflect the changes **instantly** — no page refresh needed.
- If the realtime connection drops, the live indicator turns red and
  the app attempts reconnection automatically.

---

## Browser Support

- Chrome / Edge / Brave (desktop & Android) – full PWA install support
- Safari (iOS) – "Add to Home Screen" via the share menu
- Firefox – full support

---

## License

MIT – Free to use for academic and personal projects.