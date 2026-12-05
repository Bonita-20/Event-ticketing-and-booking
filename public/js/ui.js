/**
 * Safely creates a DOM element without ever touching innerHTML.
 *
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {Array<Node|string|number|null|undefined|false>} [children]
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;

      if (key === 'className') {
        node.className = value;
      } else if (key === 'textContent') {
        node.textContent = String(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          node.dataset[dataKey] = String(dataVal);
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        const eventName = key.slice(2).toLowerCase();
        node.addEventListener(eventName, value);
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }

  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }

  return node;
}

/**
 * Formats integer cents/kobo into Naira (e.g., 250000 -> "₦2,500").
 * Uses whole Naira when exact, or 2 decimal places when fractional.
 *
 * @param {number|null|undefined} cents
 * @returns {string}
 */
export function formatMoney(cents) {
  if (typeof cents !== 'number' || Number.isNaN(cents)) {
    return 'Free';
  }
  const naira = cents / 100;
  const hasFraction = cents % 100 !== 0;
  const formatted = naira.toLocaleString('en-NG', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  });
  return `₦${formatted}`;
}

/**
 * Formats an ISO date string for human display.
 *
 * @param {string} isoString
 * @returns {string}
 */
export function formatEventDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString('en-NG', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}