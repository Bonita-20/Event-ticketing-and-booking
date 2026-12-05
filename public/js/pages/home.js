import { listEvents } from '../api.js';
import { el, formatMoney, formatEventDate } from '../ui.js';

const filterForm = document.getElementById('filter-form');
const qInput = document.getElementById('filter-q');
const citySelect = document.getElementById('filter-city');
const maxPriceInput = document.getElementById('filter-max-price');
const sortSelect = document.getElementById('filter-sort');
const resultsCount = document.getElementById('results-count');
const errorBox = document.getElementById('error-box');
const eventList = document.getElementById('event-list');

function renderEvents(events) {
  eventList.replaceChildren();
  resultsCount.textContent = `Showing ${events.length} published event${events.length === 1 ? '' : 's'}`;

  if (events.length === 0) {
    eventList.appendChild(
      el('div', { className: 'empty-state' }, [
        el('p', { textContent: 'No events match your current filters.' }),
      ])
    );
    return;
  }

  for (const event of events) {
    const soldOut = event.availableSeats <= 0;

    const card = el('article', { className: 'card' }, [
      el('div', {}, [
        el('h2', { textContent: event.title }),
        el('ul', { className: 'meta-list' }, [
          el('li', { textContent: `${event.venue}, ${event.city}` }),
          el('li', { textContent: formatEventDate(event.date) }),
          el('li', {}, [
            el('span', {
              className: soldOut ? 'badge badge-sold-out' : 'badge badge-available',
              textContent: soldOut
                ? 'Sold out'
                : `${event.availableSeats} of ${event.totalCapacity} seats left`,
            }),
          ]),
        ]),
      ]),
      el('div', { className: 'card-footer' }, [
        el('span', {
          className: 'price-tag',
          textContent:
            event.minPriceCents !== null
              ? `From ${formatMoney(event.minPriceCents)}`
              : 'No tiers yet',
        }),
        el('a', {
          href: `/event.html?id=${encodeURIComponent(event.id)}`,
          className: 'btn btn-primary',
          textContent: 'View tickets',
        }),
      ]),
    ]);

    eventList.appendChild(card);
  }
}

async function refreshEvents() {
  errorBox.replaceChildren();

  const rawNaira = maxPriceInput.value.trim();
  const maxPriceCents = rawNaira !== '' ? Math.round(Number(rawNaira) * 100) : null;

  try {
    const { events } = await listEvents({
      q: qInput.value,
      city: citySelect.value,
      maxPriceCents,
      sort: sortSelect.value,
    });
    renderEvents(events);
  } catch (err) {
    errorBox.appendChild(
      el('div', {
        className: 'alert alert-error',
        textContent: err.message || 'Failed to load events.',
      })
    );
  }
}

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  refreshEvents();
});

citySelect.addEventListener('change', refreshEvents);
sortSelect.addEventListener('change', refreshEvents);

// Initial load
refreshEvents();