/* Local, dependency-free teaching examples for Lecture 8. */
(function () {
  'use strict';
  const el = id => document.getElementById(id);
  const format = value => value.toLocaleString('en-US');

  const amounts = [500, 1200, 300, 800, 2000];
  let count = 0;
  let total = 0;
  const next = el('receive-event');
  const reset = el('reset-events');
  const rows = Array.from(document.querySelectorAll('[data-transaction]'));

  function showTransactions(message) {
    el('transaction-count').textContent = String(count);
    el('transaction-total').textContent = 'Rs. ' + format(total);
    rows.forEach((row, index) => {
      const received = index < count;
      row.classList.toggle('received', received);
      row.querySelector('.event-state').textContent = received ? 'Received' : 'Waiting';
    });
    next.disabled = count === amounts.length;
    next.textContent = next.disabled ? 'All 5 events received' : 'Receive next event';
    reset.disabled = count === 0;
    el('transaction-status').textContent = message;
  }

  next.addEventListener('click', function () {
    if (count >= amounts.length) return;
    const previous = total;
    const amount = amounts[count];
    total += amount;
    count += 1;
    showTransactions('Event ' + count + ': Rs. ' + format(previous) + ' + Rs. ' + format(amount) + ' = Rs. ' + format(total) + '. Only the new amount is added.');
  });
  reset.addEventListener('click', function () {
    count = 0;
    total = 0;
    showTransactions('Reset complete. No events received yet; the running total is Rs. 0.');
    next.focus({preventScroll: true});
  });
  showTransactions('No events received yet. Start with a total of Rs. 0.');

  const incoming = el('incoming-rate');
  const workers = el('worker-count');
  incoming.disabled = false;
  workers.disabled = false;

  function showBackpressure() {
    const rate = Number(incoming.value);
    const workerCount = Number(workers.value);
    const capacity = workerCount * 600;
    const growth = Math.max(0, rate - capacity);
    const spare = Math.max(0, capacity - rate);
    el('incoming-value').textContent = format(rate);
    el('workers-value').textContent = String(workerCount);
    el('capacity-value').textContent = format(capacity);
    el('backlog-value').textContent = '+' + format(growth);
    el('incoming-bar').style.width = (rate / 3000 * 100) + '%';
    el('capacity-bar').style.width = (capacity / 3000 * 100) + '%';
    const status = el('backpressure-status');
    status.classList.toggle('balanced', growth === 0);
    if (growth > 0) {
      status.textContent = 'Overloaded — backlog growing';
      el('backpressure-description').textContent = 'After 10 seconds, approximately ' + format(growth * 10) + ' additional events will be waiting if these rates continue.';
    } else if (spare > 0) {
      status.textContent = 'Sufficient capacity — room to catch up';
      el('backpressure-description').textContent = 'No new backlog builds at these rates. Spare capacity of ' + format(spare) + ' events/second could drain an existing backlog under this simplified model.';
    } else {
      status.textContent = 'At capacity — no spare headroom';
      el('backpressure-description').textContent = 'Arrivals exactly match capacity. No additional backlog builds, but an existing queue cannot shrink and a new burst can create a backlog.';
    }
  }
  incoming.addEventListener('input', showBackpressure);
  workers.addEventListener('input', showBackpressure);
  showBackpressure();

  let closedBeforePrint = [];
  window.addEventListener('beforeprint', function () {
    closedBeforePrint = Array.from(document.querySelectorAll('details:not([open])'));
    closedBeforePrint.forEach(detail => { detail.open = true; });
  });
  window.addEventListener('afterprint', function () {
    closedBeforePrint.forEach(detail => { detail.open = false; });
    closedBeforePrint = [];
  });
  el('print-note').addEventListener('click', () => window.print());
})();
