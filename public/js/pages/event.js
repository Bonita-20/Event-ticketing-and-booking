import { getEvent, createBooking, pay } from '../api.js';
import { el, formatMoney, formatEventDate } from '../ui.js';

const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

const pageAlert = document.getElementById('page-alert');
const eventHeader = document.getElementById('event-header');
const tiersSection = document.getElementById('tiers-section');
const checkoutSection = document.getElementById('checkout-section');

let activeBooking = null;
let countdownTimerId = null;

function clearCountdown() {
  if (countdownTimerId !== null) {
    clearInterval(countdownTimerId);
    countdownTimerId = null;
  }
}

function renderEventDetails(event) {
  eventHeader.replaceChildren(
    el('h1', { className: 'page-title', textContent: event.title }),
    el('p', {
      className: 'subtitle',
      textContent: `${event.venue}, ${event.city} • ${formatEventDate(event.date)}`,
    })
  );

  tiersSection.replaceChildren(el('h2', { textContent: 'Select Ticket Tier' }));

  const tierList = el('div', { className: 'tier-list' });

  for (const tier of event.tiers) {
    const isSoldOut = tier.available <= 0;
    const maxAllowed = Math.min(10, tier.available);
    const inputId = `qty-${tier.id}`;

    const qtyInput = el('input', {
      id: inputId,
      type: 'number',
      min: 1,
      max: isSoldOut ? 0 : maxAllowed,
      value: isSoldOut ? 0 : 1,
      disabled: isSoldOut,
    });

    const bookBtn = el('button', {
      type: 'button',
      className: 'btn btn-primary',
      disabled: isSoldOut,
      textContent: isSoldOut ? 'Sold out' : 'Reserve tickets',
      onClick: async () => {
        pageAlert.replaceChildren();
        const qty = Number(qtyInput.value);

        if (!Number.isInteger(qty) || qty < 1 || qty > maxAllowed) {
          pageAlert.appendChild(
            el('div', {
              className: 'alert alert-error',
              textContent: `Please choose between 1 and ${maxAllowed} ticket(s).`,
            })
          );
          return;
        }

        try {
          const { booking } = await createBooking({
            tierId: tier.id,
            attendeeName: 'Guest Attendee',
            quantity: qty,
          });
          activeBooking = booking;
          await loadAndRenderEvent();
          renderCheckout();
        } catch (err) {
          pageAlert.appendChild(
            el('div', {
              className: 'alert alert-error',
              textContent: err.message,
            })
          );
        }
      },
    });

    const row = el('div', { className: `tier-row ${isSoldOut ? 'is-sold-out' : ''}` }, [
      el('div', {}, [
        el('h3', { textContent: tier.name }),
        el('p', {
          className: 'price-tag',
          textContent: formatMoney(tier.priceCents),
        }),
        el('span', {
          className: isSoldOut ? 'badge badge-sold-out' : 'badge badge-available',
          textContent: isSoldOut ? 'Sold out' : `${tier.available} seats left`,
        }),
      ]),
      el('div', { className: 'tier-controls' }, [
        el('div', { className: 'field' }, [
          el('label', { for: inputId, textContent: 'Quantity' }),
          qtyInput,
        ]),
        bookBtn,
      ]),
    ]);

    tierList.appendChild(row);
  }

  tiersSection.appendChild(tierList);
}

function renderCheckout() {
  clearCountdown();
  checkoutSection.replaceChildren();

  if (!activeBooking) return;

  const countdownEl = el('div', {
    className: 'countdown-banner',
    role: 'status',
    textContent: 'Calculating seat hold timer...',
  });

  const paymentFeedback = el('div', { role: 'alert' });

  const nameInput = el('input', {
    id: 'checkout-name',
    type: 'text',
    value: activeBooking.attendeeName,
    required: true,
  });

  const cardSelect = el('select', { id: 'mock-card-outcome' }, [
    el('option', { value: 'approve', textContent: 'Valid Mock Card (**** 4242 — Approve)' }),
    el('option', { value: 'decline', textContent: 'Declined Mock Card (**** 0002 — Decline)' }),
  ]);

  const payButton = el('button', {
    type: 'submit',
    className: 'btn btn-primary',
    textContent: `Pay ${formatMoney(activeBooking.totalCents)}`,
  });

  function updateCountdown() {
    if (!activeBooking || activeBooking.status !== 'pending') {
      clearCountdown();
      return;
    }

    const msLeft = Date.parse(activeBooking.expiresAt) - Date.now();
    if (msLeft <= 0) {
      clearCountdown();
      countdownEl.textContent = 'Seat hold expired. Please reserve tickets again.';
      payButton.disabled = true;
      return;
    }

    const totalSeconds = Math.ceil(msLeft / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    countdownEl.textContent = `Seats held for ${minutes}:${seconds} — complete payment before timer expires.`;
  }

  updateCountdown();
  countdownTimerId = setInterval(updateCountdown, 1000);

  const form = el(
    'form',
    {
      onSubmit: async (e) => {
        e.preventDefault();
        paymentFeedback.replaceChildren();

        const simulateDecline = cardSelect.value === 'decline';
        payButton.disabled = true;

        try {
          const { booking } = await pay(activeBooking.reference, { simulateDecline });
          activeBooking = booking;
          clearCountdown();

          checkoutSection.replaceChildren(
            el('div', { className: 'checkout-panel' }, [
              el('div', { className: 'alert alert-success' }, [
                el('h2', { textContent: 'Booking Confirmed!' }),
                el('p', {
                  textContent: `Reference Code: ${booking.reference} • ${booking.quantity} × ${booking.tierName} (${formatMoney(booking.totalCents)})`,
                }),
                el('p', { textContent: `Attendee: ${nameInput.value.trim() || booking.attendeeName}` }),
              ]),
              el('div', { className: 'checkout-actions' }, [
                el('a', {
                  href: '/index.html',
                  className: 'btn btn-secondary',
                  textContent: 'Browse more events',
                }),
              ]),
            ])
          );
        } catch (err) {
          payButton.disabled = false;
          paymentFeedback.appendChild(
            el('div', {
              className: 'alert alert-error',
              textContent: `${err.message} You can switch cards and try again.`,
            })
          );
        }
      },
    },
    [
      el('div', { className: 'filter-panel' }, [
        el('div', { className: 'field' }, [
          el('label', { for: 'checkout-name', textContent: 'Attendee full name' }),
          nameInput,
        ]),
        el('div', { className: 'field' }, [
          el('label', { for: 'mock-card-outcome', textContent: 'Mock payment method' }),
          cardSelect,
        ]),
      ]),
      el('div', { className: 'checkout-actions' }, [payButton]),
      paymentFeedback,
    ]
  );

  const panel = el('div', { className: 'checkout-panel' }, [
    el('h2', { textContent: `Checkout — ${activeBooking.tierName} (×${activeBooking.quantity})` }),
    el('p', {
      textContent: `Booking Reference: ${activeBooking.reference} • Total: ${formatMoney(activeBooking.totalCents)}`,
    }),
    countdownEl,
    form,
  ]);

  checkoutSection.appendChild(panel);
  panel.scrollIntoView({ behavior: 'smooth' });
}

async function loadAndRenderEvent() {
  if (!eventId) {
    pageAlert.replaceChildren(
      el('div', {
        className: 'alert alert-error',
        textContent: 'Missing event ID in URL. Please choose an event from the home page.',
      })
    );
    return;
  }

  try {
    const { event } = await getEvent(eventId);
    renderEventDetails(event);
  } catch (err) {
    pageAlert.replaceChildren(
      el('div', {
        className: 'alert alert-error',
        textContent: err.message || 'Unable to load event.',
      })
    );
  }
}

loadAndRenderEvent();