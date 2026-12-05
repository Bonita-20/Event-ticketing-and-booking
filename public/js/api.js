import { MOCK_EVENTS } from './mockData.js';

const STORAGE_KEY = 'ticketing_mock_db_v1';

function loadState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback if storage is unavailable
  }

  const initial = {
    events: structuredClone(MOCK_EVENTS),
    bookings: {},
  };
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function apiError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function summarizeEvent(event) {
  let minPriceCents = null;
  let totalCapacity = 0;
  let availableSeats = 0;

  for (const tier of event.tiers) {
    totalCapacity += tier.capacity;
    availableSeats += Math.max(0, tier.capacity - tier.sold);
    if (minPriceCents === null || tier.priceCents < minPriceCents) {
      minPriceCents = tier.priceCents;
    }
  }

  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    date: event.date,
    published: event.published,
    tierCount: event.tiers.length,
    minPriceCents,
    totalCapacity,
    availableSeats,
  };
}

function generateReference() {
  const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BK-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

/**
 * Lists published events with optional search, city, maxPriceCents, and sort criteria.
 * Matches GET /api/events response shape: Promise<{ events: EventSummary[] }>
 */
export async function listEvents({ q = '', city = '', maxPriceCents = null, sort = 'date' } = {}) {
  const state = loadState();
  const queryTerm = q.trim().toLowerCase();
  const cityTerm = city.trim().toLowerCase();

  let summaries = state.events
    .filter((e) => e.published)
    .map(summarizeEvent)
    .filter((ev) => {
      if (queryTerm) {
        const inTitle = ev.title.toLowerCase().includes(queryTerm);
        const inVenue = ev.venue.toLowerCase().includes(queryTerm);
        if (!inTitle && !inVenue) return false;
      }
      if (cityTerm && ev.city.toLowerCase() !== cityTerm) {
        return false;
      }
      if (maxPriceCents !== null && maxPriceCents !== '') {
        const max = Number(maxPriceCents);
        if (!Number.isInteger(max) || max < 0) {
          throw apiError('VALIDATION', 'Maximum price must be a whole number.');
        }
        if (ev.minPriceCents === null || ev.minPriceCents > max) {
          return false;
        }
      }
      return true;
    });

  // Stable sort with title tie-breaker
  summaries = [...summaries].sort((a, b) => {
    if (sort === 'price') {
      if (a.minPriceCents === null) return 1;
      if (b.minPriceCents === null) return -1;
      if (a.minPriceCents !== b.minPriceCents) return a.minPriceCents - b.minPriceCents;
    } else if (sort === 'availability') {
      if (a.availableSeats !== b.availableSeats) return b.availableSeats - a.availableSeats;
    } else {
      const diff = Date.parse(a.date) - Date.parse(b.date);
      if (diff !== 0) return diff;
    }
    return a.title.localeCompare(b.title);
  });

  return { events: summaries };
}

/**
 * Fetches full details and tiers for a single published event.
 * Matches GET /api/events/:id response shape: Promise<{ event }>
 */
export async function getEvent(eventId) {
  const state = loadState();
  const event = state.events.find((e) => e.id === eventId && e.published);
  if (!event) {
    throw apiError('NOT_FOUND', 'Event not found.');
  }

  return {
    event: {
      ...event,
      tiers: event.tiers.map((t) => ({
        ...t,
        available: Math.max(0, t.capacity - t.sold),
      })),
    },
  };
}

/**
 * Creates a pending booking and holds seats for 5 minutes.
 * Matches POST /api/bookings response shape: Promise<{ booking }>
 */
export async function createBooking({ tierId, attendeeName, quantity }) {
  const state = loadState();

  if (typeof attendeeName !== 'string' || attendeeName.trim().length === 0) {
    throw apiError('VALIDATION', 'Please enter your full name.');
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    throw apiError('VALIDATION', 'Quantity must be between 1 and 10 tickets.');
  }

  let targetEvent = null;
  let targetTier = null;

  for (const ev of state.events) {
    const found = ev.tiers.find((t) => t.id === tierId);
    if (found) {
      targetEvent = ev;
      targetTier = found;
      break;
    }
  }

  if (!targetEvent || !targetTier) {
    throw apiError('NOT_FOUND', 'Selected ticket tier was not found.');
  }

  const remaining = targetTier.capacity - targetTier.sold;
  if (remaining < quantity) {
    throw apiError(
      'SOLD_OUT',
      `Only ${remaining} seat(s) left in ${targetTier.name}.`
    );
  }

  targetTier.sold += quantity;

  const holdDurationMs = 5 * 60 * 1000; // 5-minute seat hold
  const now = Date.now();
  const booking = {
    id: `bk-${now}`,
    reference: generateReference(),
    eventId: targetEvent.id,
    eventTitle: targetEvent.title,
    tierId: targetTier.id,
    tierName: targetTier.name,
    attendeeName: attendeeName.trim(),
    quantity,
    totalCents: targetTier.priceCents * quantity,
    status: 'pending',
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + holdDurationMs).toISOString(),
  };

  state.bookings[booking.reference] = booking;
  saveState(state);

  return { booking: { ...booking } };
}

/**
 * Processes mock payment for a pending booking.
 * Matches POST /api/bookings/:reference/pay response shape: Promise<{ booking }>
 */
export async function pay(reference, { simulateDecline = false } = {}) {
  const state = loadState();
  const booking = state.bookings[reference];

  if (!booking) {
    throw apiError('NOT_FOUND', `Booking ${reference} not found.`);
  }

  if (booking.status === 'paid') {
    throw apiError('INVALID_TRANSITION', 'This booking has already been paid.');
  }

  if (booking.status === 'cancelled' || Date.now() > Date.parse(booking.expiresAt)) {
    booking.status = 'cancelled';
    saveState(state);
    throw apiError('INVALID_TRANSITION', 'Your seat hold expired. Please select tickets again.');
  }

  if (simulateDecline) {
    throw apiError(
      'PAYMENT_DECLINED',
      'Your mock card was declined. Please try again with a valid card.'
    );
  }

  booking.status = 'paid';
  booking.transactionId = `tx_${Date.now()}`;
  booking.paidAt = new Date().toISOString();
  saveState(state);

  return { booking: { ...booking } };
}