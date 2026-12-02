(() => {
  'use strict';

  const products = [
    { id: 'otrivin', name: 'Otrivin', brand: 'Otrivin', generic: 'Xylometazoline hydrochloride', variants: [
      { label: 'Otrivin Adult Nasal Spray 0.1% · 10 ml', strength: '0.1%', form: 'Nasal spray', pack: '10 ml' },
      { label: 'Otrivin Children Nasal Drops 0.05% · 10 ml', strength: '0.05%', form: 'Nasal drops', pack: '10 ml' }
    ] },
    { id: 'paracetamol', name: 'Paracetamol', brand: 'Paracetamol', generic: 'Paracetamol', variants: [{ label: 'Paracetamol Tablets · 500 mg · 16 tablets', strength: '500 mg', form: 'Tablets', pack: '16 tablets' }] },
    { id: 'ors', name: 'ORS', brand: 'Oral Rehydration Salts', generic: 'Glucose-electrolyte solution', variants: [{ label: 'Oral Rehydration Salts · Sachets · pack of 10', strength: 'Standard sachet', form: 'Powder for solution', pack: '10 sachets' }] },
    { id: 'cetirizine', name: 'Cetirizine', brand: 'Cetirizine', generic: 'Cetirizine hydrochloride', variants: [{ label: 'Cetirizine Tablets · 10 mg · 10 tablets', strength: '10 mg', form: 'Tablets', pack: '10 tablets' }] }
  ];
  const pharmacies = [
    { id: 'hill', name: 'Hill Station Pharmacy', locality: 'Hill Station' },
    { id: 'central', name: 'Central Pharmacy', locality: 'Central Freetown' },
    { id: 'wilkinson', name: 'Wilkinson Road Pharmacy', locality: 'Wilkinson Road' }
  ];
  const initialActivity = [
    { text: 'Demonstration environment ready. Pharmacy records are fictional.', time: Date.now() }
  ];
  const state = loadState();
  let selectedProduct = products[0];
  let selectedRequestId = state.requests[0]?.id || null;
  let toastTimer;
  let confirmAction = null;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem('onetrip-med-demo-v1'));
      if (saved && Array.isArray(saved.requests)) {
        saved.inventory ||= {};
        saved.usedCodes ||= saved.requests.map(request => request.collectionCode).filter(Boolean);
        return saved;
      }
    } catch (_) { /* Start with clean sample state if storage is unavailable. */ }
    return { requests: [], activity: initialActivity, pharmacyId: 'hill', inventory: {}, usedCodes: [] };
  }
  function saveState() {
    try { localStorage.setItem('onetrip-med-demo-v1', JSON.stringify(state)); } catch (_) { /* App remains usable without storage. */ }
  }
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function formatTime(timestamp) {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(timestamp));
  }
  function makeId() {
    const date = new Date();
    const prefix = `OTM-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-`;
    let sequence = state.requests.length + 1;
    let id = `${prefix}${String(sequence).padStart(4, '0')}`;
    while (state.requests.some(request => request.id === id)) id = `${prefix}${String(++sequence).padStart(4, '0')}`;
    return id;
  }
  function makeCollectionCode(requestId) {
    let seed = [...requestId].reduce((total, character) => (total * 31 + character.charCodeAt(0)) >>> 0, 7);
    let code = '';
    state.usedCodes ||= [];
    do { code = `OT${String(100000 + seed % 900000).padStart(6, '0')}`; seed += 1; }
    while (state.usedCodes.includes(code) || state.requests.some(request => request.id !== requestId && request.collectionCode === code));
    state.usedCodes.push(code);
    return code;
  }
  function logActivity(text, actor = 'System', requestId = '') {
    state.activity.unshift({ text, actor, requestId, time: Date.now() });
    state.activity = state.activity.slice(0, 30);
  }
  function recordRequestEvent(request, type, title, detail, actor) {
    const event = { type, title, detail, actor, time: Date.now() };
    request.events ||= [];
    request.events.push(event);
    logActivity(`${title} · ${detail}`, actor, request.id);
    return event;
  }
  function getRequest(id) { return state.requests.find(request => request.id === id); }
  function getPharmacy(id) { return pharmacies.find(pharmacy => pharmacy.id === id); }
  function getResponse(request, pharmacyId) { return request.responses.find(response => response.pharmacyId === pharmacyId); }
  function inventoryKey(pharmacyId, productName) { return `${pharmacyId}::${productName}`; }
  function activeReservedQuantity(pharmacyId, productName) {
    return state.requests.reduce((total, request) => total + (request.reservedBy === pharmacyId && request.productName === productName && !request.collectedAt && !isExpired(request.reservation) ? Number(request.quantity) : 0), 0);
  }
  function getInventory(pharmacyId, productName) { return state.inventory[inventoryKey(pharmacyId, productName)]; }
  function statusLabel(status) {
    return ({ reported: 'Reported', pending: 'Pending verification', verified: 'Verified', reserved: 'Reserved', collected: 'Collected', unavailable: 'Unavailable', sourcing: 'Sourcing', rejected: 'Unavailable' })[status] || 'Pending verification';
  }
  function statusClass(status) { return `status-${status === 'rejected' ? 'rejected' : status}`; }
  function chip(status) { return `<span class="status-chip ${statusClass(status)}">${escapeHtml(statusLabel(status))}</span>`; }
  function activeStatus(request) {
    if (request.collectedAt) return 'collected';
    if (request.reservedBy) return 'reserved';
    if (request.responses.some(response => response.status === 'verified')) return 'verified';
    if (request.sourcingStatus === 'confirmed') return 'verified';
    if (request.sourcingStatus) return 'sourcing';
    if (request.responses.every(response => ['unavailable', 'rejected'].includes(response.status)) && request.responses.length) return request.sourcingStatus ? 'sourcing' : 'unavailable';
    return request.responses.some(response => response.status === 'pending') ? 'pending' : 'reported';
  }
  function isExpired(reservation) { return reservation?.expiresAt && Date.now() > reservation.expiresAt; }
  function currentPharmacy() { return getPharmacy(state.pharmacyId) || pharmacies[0]; }

  function expireReservations() {
    let changed = false;
    for (const request of state.requests) {
      if (!request.reservedBy || request.collectedAt || !isExpired(request.reservation)) continue;
      const pharmacy = getPharmacy(request.reservedBy);
      const response = getResponse(request, request.reservedBy);
      request.reservedBy = null; request.reservation = null; request.collectionCode = null;
      if (response) response.status = response.verifiedAt ? 'verified' : 'unavailable';
      recordRequestEvent(request, 'reservation-expired', 'Reservation expired and released', `${pharmacy?.name || 'Pharmacy'} returned the reserved quantity to available stock.`, pharmacy?.name || 'System');
      changed = true;
    }
    return changed;
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3000);
  }
  function askConfirm(title, message, action, confirmText = 'Confirm') {
    const dialog = document.getElementById('confirmDialog');
    document.getElementById('dialogTitle').textContent = title;
    document.getElementById('dialogText').textContent = message;
    document.getElementById('dialogConfirm').textContent = confirmText;
    confirmAction = action;
    dialog.showModal();
  }

  function renderProducts(filter = '') {
    const results = document.getElementById('productResults');
    const term = filter.trim().toLowerCase();
    const matching = products.filter(product => [product.name, product.brand, product.generic, ...product.variants.map(variant => `${variant.label} ${variant.strength} ${variant.form} ${variant.pack}`)].some(value => value.toLowerCase().includes(term)));
    results.innerHTML = matching.map(product => `<button type="button" role="option" aria-selected="${selectedProduct.id === product.id}" class="product-option ${selectedProduct.id === product.id ? 'selected' : ''}" data-product="${escapeHtml(product.id)}"><strong>${escapeHtml(product.brand)}</strong><small>${escapeHtml(product.generic)}</small></button>`).join('') || '<span class="fine-print">No demonstration products match that search.</span>';
    if (!matching.some(product => product.name === selectedProduct.name) && matching.length) selectedProduct = matching[0];
    const variant = document.getElementById('variant');
    variant.innerHTML = (selectedProduct?.variants || []).map((item, index) => `<option value="${index}">${escapeHtml(item.label)}</option>`).join('');
    results.querySelectorAll('[data-product]').forEach(button => button.addEventListener('click', () => {
      selectedProduct = products.find(product => product.id === button.dataset.product) || products[0];
      renderProducts(document.getElementById('medicineSearch').value);
    }));
    renderProductIdentity();
  }
  function renderProductIdentity() {
    const variant = selectedProduct?.variants[Number(document.getElementById('variant').value)];
    const identity = document.getElementById('productIdentity');
    if (!identity || !variant) return;
    identity.innerHTML = `<span><small>BRAND</small><b>${escapeHtml(selectedProduct.brand)}</b></span><span><small>GENERIC</small><b>${escapeHtml(selectedProduct.generic)}</b></span><span><small>STRENGTH</small><b>${escapeHtml(variant.strength)}</b></span><span><small>FORM / PACK</small><b>${escapeHtml(variant.form)} · ${escapeHtml(variant.pack)}</b></span>`;
  }

  function renderCustomer() {
    const list = document.getElementById('customerRequests');
    document.getElementById('requestCount').textContent = state.requests.length;
    if (!state.requests.length) {
      list.innerHTML = '<div class="request-empty"><strong>No requests yet</strong>Your submitted medicine requests will appear here.</div>';
      document.getElementById('requestDetail').classList.add('hidden');
      return;
    }
    list.innerHTML = state.requests.map(request => `<article class="request-row ${selectedRequestId === request.id ? 'selected' : ''}" data-request="${escapeHtml(request.id)}"><div><strong>${escapeHtml(request.productName)}</strong><small>${escapeHtml(request.locality)} · ${escapeHtml(request.id)}</small></div><div class="request-status">${chip(activeStatus(request))}</div></article>`).join('');
    list.querySelectorAll('[data-request]').forEach(row => row.addEventListener('click', () => { selectedRequestId = row.dataset.request; renderCustomer(); }));
    const request = getRequest(selectedRequestId) || state.requests[0];
    selectedRequestId = request.id;
    renderRequestDetail(request);
  }

  function renderRequestDetail(request) {
    const detail = document.getElementById('requestDetail');
    detail.classList.remove('hidden');
    const current = activeStatus(request);
    const verified = request.responses.find(response => response.status === 'verified');
    const reserved = request.responses.find(response => response.pharmacyId === request.reservedBy);
    let fulfillment = '';
    if (reserved) {
      const pharmacy = getPharmacy(reserved.pharmacyId);
      fulfillment = `<div class="collection-box"><strong>${request.collectedAt ? 'Medicine collected successfully' : 'Reservation confirmed'} · ${escapeHtml(pharmacy.name)}</strong>
        ${request.collectedAt ? `<p>Collected at ${formatTime(request.collectedAt)}. This request is complete.</p>` : `<div class="collection-code" aria-label="Collection code">${escapeHtml(request.collectionCode)}</div><p>Show this code at the pharmacy before <b>${formatTime(request.reservation.expiresAt)}</b>. ${escapeHtml(reserved.quantity)} item(s) reserved at SLE ${escapeHtml(reserved.price)} each.</p>`}</div>`;
    } else if (verified) {
      fulfillment = `<div class="collection-box"><strong>Stock physically verified · ${escapeHtml(getPharmacy(verified.pharmacyId).name)}</strong><p>${escapeHtml(verified.quantity)} in stock · SLE ${escapeHtml(verified.price)} each. The pharmacy can now accept your reservation.</p></div>`;
    } else if (request.sourcingStatus) {
      fulfillment = `<div class="collection-box"><strong>Supplier enquiry · ${escapeHtml(request.sourcingStatus === 'confirmed' ? 'Supply confirmed by pharmacy' : request.sourcingStatus === 'quoted' ? 'Supplier replied' : 'Enquiry sent')}</strong><p>${request.sourcingStatus === 'confirmed' ? 'The pharmacy explicitly confirmed it can supply the requested medicine. Contact the pharmacy workspace to complete its reservation.' : request.sourcingStatus === 'quoted' ? `Supplier response recorded: ${escapeHtml(request.supplierMessage || 'Response received')}. The pharmacy must explicitly confirm supply before fulfilment.` : 'A sample supplier enquiry is in progress. No supply has been confirmed.'}</p></div>`;
    } else if (current === 'unavailable') {
      fulfillment = '<div class="collection-box"><strong>No participating pharmacy currently has stock</strong><p>Request Relay lets a pharmacy send an illustrative supplier enquiry. Supplier responses in this prototype are simulated.</p></div>';
    }
    const responseLines = request.responses.map(response => {
      const pharmacy = getPharmacy(response.pharmacyId);
      const detailText = response.status === 'verified' || response.status === 'reserved' || response.status === 'collected' ? `${response.quantity} available · SLE ${response.price} each${response.verifiedAt ? ` · verified ${formatTime(response.verifiedAt)}` : ''}` : response.status === 'unavailable' ? 'Could not fulfil this request' : response.status === 'reported' ? 'Inventory reports availability; physical check required' : response.status === 'pending' ? 'Physical stock check required' : response.status === 'sourcing' ? 'Checking with an authorised sample supplier' : 'Request delivered to pharmacy';
      return `<div class="response-line"><div><strong>${escapeHtml(pharmacy.name)}</strong><small>${escapeHtml(detailText)}</small></div>${chip(response.status)}</div>`;
    }).join('');
    const events = request.events || [];
    const latestEvent = types => [...events].reverse().find(event => types.includes(event.type));
    const verifiedEvent = latestEvent(['stock-verified', 'supplier-confirmed']);
    const reservationEvent = latestEvent(['reservation', 'reservation-expired']);
    const collectionEvent = latestEvent(['collection']);
    const timeline = [
      ['submitted', 'Request submitted', `Customer submitted ${request.productName}`, true, events.find(event => event.type === 'submitted')],
      ['distributed', 'Pharmacies contacted', `${request.responses.length} participating pharmacies received the request`, true, events.find(event => event.type === 'distributed')],
      ['stock-verified', 'Stock verified', 'Pharmacy physically confirmed the exact requested product', Boolean(verifiedEvent), verifiedEvent],
      ['reservation', reservationEvent?.type === 'reservation-expired' ? 'Reservation expired' : 'Reservation confirmed', reservationEvent?.detail || 'Pharmacy allocated the requested quantity', Boolean(reservationEvent), reservationEvent],
      ['collection', 'Collection', request.collectedAt ? 'Customer collection confirmed' : request.reservedBy ? 'Awaiting customer collection' : reservationEvent?.type === 'reservation-expired' ? 'Previous reservation expired; stock is available for another reservation' : 'Available after reservation confirmation', Boolean(collectionEvent), collectionEvent]
    ];
    let timelineActive = true;
    const timelineMarkup = timeline.map(([type, title, fallback, complete, event]) => {
      const active = timelineActive && !complete;
      if (!complete) timelineActive = false;
      const detailText = event?.detail || fallback;
      const actorText = event ? `${event.actor} · ${formatTime(event.time)}` : complete && type === 'submitted' ? `Customer · ${formatTime(request.createdAt)}` : complete && type === 'distributed' ? `Request Relay · ${formatTime(request.createdAt)}` : active ? 'In progress' : 'Waiting';
      return `<li class="timeline-item ${complete ? 'complete' : active ? 'current' : ''}"><span class="timeline-marker">${complete ? '✓' : ''}</span><div><strong>${title}</strong><p>${escapeHtml(detailText)}</p><small>${escapeHtml(actorText)}</small></div></li>`;
    }).join('');
    detail.innerHTML = `<div class="detail-top"><div><span class="eyebrow">REQUEST DETAILS</span><h2>${escapeHtml(request.productName)}</h2><span class="reference">${escapeHtml(request.id)} · Submitted ${formatTime(request.createdAt)}</span></div>${chip(current)}</div>
      <section class="timeline-section" aria-label="Request tracking timeline"><h3>Request timeline</h3><ol class="request-timeline">${timelineMarkup}</ol></section>
      <div class="detail-columns"><div><div class="detail-facts"><div class="fact"><span>PRODUCT</span><strong>${escapeHtml(request.productName)}</strong></div><div class="fact"><span>QUANTITY</span><strong>${escapeHtml(request.quantity)}</strong></div><div class="fact"><span>LOCALITY</span><strong>${escapeHtml(request.locality)}</strong></div><div class="fact"><span>RESPONSES</span><strong>${request.responses.length} pharmacies</strong></div></div>${fulfillment}</div><div><span class="eyebrow">PHARMACY RESPONSES</span><div class="response-stack" style="margin-top:8px">${responseLines}</div></div></div>`;
  }

  function renderPharmacy() {
    const selector = document.getElementById('pharmacySelect');
    const chosen = currentPharmacy();
    selector.innerHTML = pharmacies.map(pharmacy => `<option value="${pharmacy.id}" ${chosen.id === pharmacy.id ? 'selected' : ''}>${escapeHtml(pharmacy.name)}</option>`).join('');
    const relevant = state.requests.map(request => ({ request, response: getResponse(request, chosen.id) })).filter(item => item.response);
    document.getElementById('pharmacyOpenCount').textContent = `${relevant.filter(item => !['collected', 'unavailable'].includes(item.response.status)).length} open requests`;
    const collected = relevant.filter(item => item.response.status === 'collected').length;
    const pending = relevant.filter(item => ['pending', 'reported'].includes(item.response.status)).length;
    const reserved = relevant.filter(item => item.response.status === 'reserved').length;
    const content = document.getElementById('pharmacyContent');
    const inventoryRows = Object.entries(state.inventory).filter(([key]) => key.startsWith(`${chosen.id}::`)).map(([key, stock]) => {
      const productName = key.slice(chosen.id.length + 2);
      const reservedQty = activeReservedQuantity(chosen.id, productName);
      const available = Math.max(0, Number(stock.onHand) - reservedQty);
      return `<tr><td>${escapeHtml(productName)}</td><td>${Number(stock.onHand)}</td><td>${reservedQty}</td><td>${available}</td><td>SLE ${escapeHtml(stock.price)}</td><td>${formatTime(stock.lastVerifiedAt)}</td></tr>`;
    }).join('');
    content.innerHTML = `<div class="pharmacy-summary"><div class="summary-tile"><span>Incoming requests</span><strong>${relevant.length}</strong></div><div class="summary-tile"><span>Awaiting stock check</span><strong>${pending}</strong></div><div class="summary-tile"><span>Reserved / collected</span><strong>${reserved + collected}</strong></div></div>
      <h2 class="pharmacy-section-title">Incoming medicine requests</h2>${relevant.length ? `<div class="table-scroll panel table-panel"><table class="data-table pharmacy-table"><thead><tr><th>Reference / received</th><th>Requested medicine</th><th>Qty</th><th>Customer locality</th><th>StockLock status</th><th>Actions</th></tr></thead><tbody>${relevant.map(({ request, response }) => pharmacyCard(request, response, chosen)).join('')}</tbody></table></div>` : '<div class="empty-panel"><strong>No incoming requests yet</strong>Submit a customer request to see it appear at all three sample pharmacies.</div>'}
      <h2 class="pharmacy-section-title">Inventory ledger</h2><div class="table-scroll panel table-panel"><table class="data-table"><thead><tr><th>Exact product</th><th>On hand</th><th>Reserved</th><th>Available</th><th>Price / unit</th><th>Last physical check</th></tr></thead><tbody>${inventoryRows || '<tr><td class="table-empty" colspan="6">No physical inventory checks have been recorded at this pharmacy.</td></tr>'}</tbody></table></div>`;
    bindPharmacyActions();
  }

  function pharmacyCard(request, response, pharmacy) {
    const canVerify = response.status === 'pending' || response.status === 'reported';
    const isSupplier = ['unavailable', 'sourcing'].includes(response.status) && !request.reservedBy;
    const reservation = request.reservedBy === pharmacy.id;
    let extra = '';
    if (canVerify) extra = `<p class="workflow-help"><b>StockLock check:</b> Confirm the exact item on the shelf. Inventory reports alone do not verify stock.</p><div class="verification-fields"><div><label for="product-${request.id}">Exact product checked</label><input id="product-${request.id}" value="${escapeHtml(request.productName)}" aria-label="Exact product checked"></div><div><label for="qty-${request.id}">Available quantity</label><input id="qty-${request.id}" type="number" min="1" max="99" value="${escapeHtml(request.quantity)}"></div><div><label for="price-${request.id}">Price (SLE each)</label><input id="price-${request.id}" type="number" min="0.01" step="0.01" placeholder="e.g. 85"></div><button class="button button-primary" data-action="verify" data-request="${escapeHtml(request.id)}">Confirm stock</button><button class="button button-secondary" data-action="unavailable" data-request="${escapeHtml(request.id)}">Mark unavailable</button></div>`;
    if (reservation) extra = `<div class="collection-box"><strong>${request.collectedAt ? 'Collected' : isExpired(request.reservation) ? 'Reservation expired' : 'Reservation active'} · code ${escapeHtml(request.collectionCode)}</strong><p>${request.collectedAt ? `Collected at ${formatTime(request.collectedAt)}.` : `Expires ${formatTime(request.reservation.expiresAt)}. Ask the customer for their collection code.`}</p>${!request.collectedAt ? `<div class="card-actions" style="margin-top:10px"><input id="code-${request.id}" placeholder="Enter collection code" aria-label="Collection code"><button class="button button-primary" data-action="collect" data-request="${escapeHtml(request.id)}">Verify &amp; mark collected</button></div>` : ''}</div>`;
    if (isSupplier) extra += supplierBox(request, response);
    const responseLabel = response.status === 'pending' ? 'Pending verification' : statusLabel(response.status);
    return `<tr><td class="mono-cell">${escapeHtml(request.id)}<small>${formatTime(response.receivedAt)}</small></td><td>${escapeHtml(request.productName)}</td><td>${escapeHtml(request.quantity)}</td><td>${escapeHtml(request.locality)}</td><td>${chip(response.status)}</td><td><details class="request-actions"><summary>Manage</summary><div class="table-action-panel">${responseLabel === 'Pending verification' || response.status === 'reported' ? '<p class="workflow-help">Inventory may report availability, but only a shelf check can verify exact stock.</p>' : ''}${response.status === 'verified' && !request.reservedBy ? `<button class="button button-primary" data-action="reserve" data-request="${escapeHtml(request.id)}">Accept reservation</button>` : ''}${response.status === 'reserved' && isExpired(request.reservation) ? `<button class="button button-secondary" data-action="release" data-request="${escapeHtml(request.id)}">Release expired reservation</button>` : ''}${extra}</div></details></td></tr>`;
  }

  function supplierBox(request, response) {
    const status = request.sourcingStatus;
    const message = request.supplierMessage;
    const steps = [
      ['Enquiry sent', Boolean(status)],
      ['Supplier response', ['quoted', 'confirmed'].includes(status)],
      ['Pharmacy confirms supply', status === 'confirmed']
    ].map(([label, complete], index) => `<span class="relay-step ${complete ? 'complete' : ''}"><b>${complete ? '✓' : index + 1}</b>${label}</span>`).join('');
    return `<div class="source-box"><h4>Request Relay · sample supplier enquiry</h4><div class="relay-steps">${steps}</div>${!status ? `<p class="workflow-help">This sends a sample enquiry only. The pharmacy must record a response and explicitly confirm it can supply before offering fulfilment.</p><div class="source-controls"><div><label for="supplier-${request.id}">Supplier reference</label><input id="supplier-${request.id}" placeholder="e.g. Sample Supplier A"></div><div><label for="supplier-note-${request.id}">Enquiry details</label><input id="supplier-note-${request.id}" placeholder="Product and quantity requested"></div><button class="button button-secondary" data-action="source" data-request="${escapeHtml(request.id)}">Send enquiry</button></div>` : `<p class="source-status"><strong>${status === 'confirmed' ? 'Pharmacy confirmed supply' : status === 'quoted' ? 'Sample supplier response recorded' : 'Enquiry sent'}</strong>${message ? ` · ${escapeHtml(message)}` : ''}</p>`}${status === 'sent' ? `<div class="source-controls" style="margin-top:10px"><div><label for="supplier-reply-${request.id}">Sample supplier response</label><input id="supplier-reply-${request.id}" placeholder="e.g. 2 units available, SLE 90 each"></div><button class="button button-secondary" data-action="supplier-reply" data-request="${escapeHtml(request.id)}">Record response</button></div>` : ''}${status === 'quoted' ? `<div class="source-controls" style="margin-top:10px"><div><label for="supplier-confirm-${request.id}">Confirm supply details</label><input id="supplier-confirm-${request.id}" value="${escapeHtml(message || '')}" aria-label="Supply confirmation details"></div><button class="button button-primary" data-action="supplier-confirm" data-request="${escapeHtml(request.id)}">Confirm can supply</button></div>` : ''}<p class="fine-print">Demo only. Supplier contact and response are simulated; only an explicit pharmacy confirmation progresses to fulfilment.</p></div>`;
  }

  function bindPharmacyActions() {
    const container = document.getElementById('pharmacyContent');
    container.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => handlePharmacyAction(button.dataset.action, button.dataset.request)));
  }

  function handlePharmacyAction(action, id) {
    const request = getRequest(id);
    if (!request) return;
    const pharmacy = currentPharmacy();
    const response = getResponse(request, pharmacy.id);
    if (action === 'verify') {
      const product = document.getElementById(`product-${id}`).value.trim();
      const quantity = Number(document.getElementById(`qty-${id}`).value);
      const price = Number(document.getElementById(`price-${id}`).value);
      if (product !== request.productName) { showToast('Product must match the exact requested variant.'); return; }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99 || !Number.isFinite(price) || price <= 0) { showToast('Enter a valid stock quantity and price.'); return; }
      const reservedQty = activeReservedQuantity(pharmacy.id, request.productName);
      state.inventory[inventoryKey(pharmacy.id, request.productName)] = { onHand: quantity + reservedQty, price, lastVerifiedAt: Date.now() };
      response.status = 'verified'; response.quantity = quantity; response.price = price; response.verifiedAt = Date.now();
      response.respondedAt ||= response.verifiedAt;
      recordRequestEvent(request, 'stock-verified', 'Stock physically verified', `${pharmacy.name} verified ${quantity} unit(s) at SLE ${price} each.`, pharmacy.name);
      selectedRequestId = id; saveState(); renderAll(); showToast('Stock physically verified. The customer can now reserve.'); return;
    }
    if (action === 'unavailable') {
      askConfirm('Mark this medicine unavailable?', 'Confirm that your pharmacy cannot fulfil this request. The customer will see the updated response.', () => {
        response.status = 'unavailable'; response.respondedAt = Date.now(); response.unavailableAt = response.respondedAt;
        recordRequestEvent(request, 'unavailable', 'Availability response received', `${pharmacy.name} could not fulfil the request.`, pharmacy.name);
        saveState(); renderAll(); showToast('Unavailable response sent to the customer.');
      }, 'Mark unavailable'); return;
    }
    if (action === 'reserve') {
      if (request.reservedBy) { showToast('This request already has an active reservation.'); return; }
      if (response.status !== 'verified') { showToast('Physically verify stock before accepting a reservation.'); return; }
      let stock = getInventory(pharmacy.id, request.productName);
      if (!stock) {
        stock = { onHand: Number(response.quantity) + activeReservedQuantity(pharmacy.id, request.productName), price: Number(response.price), lastVerifiedAt: response.verifiedAt || Date.now() };
        state.inventory[inventoryKey(pharmacy.id, request.productName)] = stock;
      }
      const available = Number(stock.onHand) - activeReservedQuantity(pharmacy.id, request.productName);
      if (available < Number(request.quantity)) { showToast(`Only ${available} available; ${request.quantity} requested. Update stock or ask the customer to submit a new quantity.`); return; }
      const expiry = Date.now() + 30 * 60 * 1000;
      request.reservedBy = pharmacy.id;
      request.reservation = { expiresAt: expiry, createdAt: Date.now() };
      request.collectionCode = makeCollectionCode(request.id);
      response.status = 'reserved'; response.reservedQuantity = Number(request.quantity);
      request.reservationCreatedAt = request.reservation.createdAt;
      recordRequestEvent(request, 'reservation', 'Reservation confirmed', `${pharmacy.name} allocated ${response.reservedQuantity} unit(s).`, pharmacy.name);
      saveState(); renderAll(); showToast(`Reservation accepted · code ${request.collectionCode}`); return;
    }
    if (action === 'collect') {
      const code = document.getElementById(`code-${id}`).value.trim().toUpperCase();
      if (isExpired(request.reservation)) { showToast('Reservation expired. Release it and create a new offer.'); return; }
      if (code !== request.collectionCode) { showToast('Collection code does not match. Check the customer code.'); return; }
      askConfirm('Mark medicine as collected?', 'Confirm that the customer presented the correct collection code and collected the reserved medicine.', () => {
        if (request.reservedBy !== pharmacy.id || isExpired(request.reservation) || code !== request.collectionCode) {
          if (expireReservations()) saveState();
          renderAll(); showToast('Reservation expired or changed. Check its current status before collecting.'); return;
        }
        const stock = getInventory(pharmacy.id, request.productName);
        if (stock) stock.onHand = Math.max(0, Number(stock.onHand) - Number(request.quantity));
        request.collectedAt = Date.now(); response.status = 'collected';
        recordRequestEvent(request, 'collection', 'Medicine collected', `${pharmacy.name} verified the collection code.`, pharmacy.name);
        saveState(); renderAll(); showToast('Collection confirmed. Request fulfilled.');
      }, 'Mark collected'); return;
    }
    if (action === 'release') {
      askConfirm('Release this reservation?', 'This reservation has expired. Releasing it returns the verified offer to the customer.', () => {
        request.reservedBy = null; request.reservation = null; request.collectionCode = null; response.status = 'verified'; response.reservedQuantity = null;
        recordRequestEvent(request, 'reservation-expired', 'Reservation expired and released', `${pharmacy.name} returned the reserved quantity to available stock.`, pharmacy.name);
        saveState(); renderAll(); showToast('Expired reservation released.');
      }, 'Release reservation'); return;
    }
    if (action === 'source') {
      const supplier = document.getElementById(`supplier-${id}`).value.trim();
      const note = document.getElementById(`supplier-note-${id}`).value.trim();
      if (!supplier || !note) { showToast('Enter a supplier reference and enquiry note.'); return; }
      request.sourcingStatus = 'sent'; request.supplier = supplier; request.supplierMessage = `Enquiry sent to ${supplier}: ${note}`;
      response.status = 'sourcing'; response.respondedAt ||= Date.now();
      recordRequestEvent(request, 'supplier-enquiry', 'Supplier enquiry sent', `${pharmacy.name} contacted ${supplier} with a sample enquiry.`, pharmacy.name);
      saveState(); renderAll(); showToast('Sample supplier enquiry sent.'); return;
    }
    if (action === 'supplier-reply') {
      const reply = document.getElementById(`supplier-reply-${id}`).value.trim();
      if (!reply) { showToast('Enter the supplier’s sample response.'); return; }
      request.sourcingStatus = 'quoted'; request.supplierMessage = reply;
      recordRequestEvent(request, 'supplier-response', 'Supplier response recorded', reply, pharmacy.name);
      saveState(); renderAll(); showToast('Supplier response recorded. Pharmacy confirmation is still required.'); return;
    }
    if (action === 'supplier-confirm') {
      const confirmation = document.getElementById(`supplier-confirm-${id}`).value.trim();
      if (!confirmation) { showToast('Enter supply details before confirming.'); return; }
      if (request.reservedBy) { showToast('This request already has a reservation.'); return; }
      const price = parsePrice(confirmation);
      if (!price) { showToast('Include a numeric quoted price in the supply details.'); return; }
      const supplyQuantity = parseSupplyQuantity(confirmation);
      if (!supplyQuantity) { showToast('Include the number of units, for example “2 units available, SLE 90 each”.'); return; }
      if (supplyQuantity < Number(request.quantity)) { showToast(`Supplier can provide ${supplyQuantity}; ${request.quantity} requested. This request cannot be fulfilled with that quote.`); return; }
      request.sourcingStatus = 'confirmed'; request.supplierMessage = confirmation;
      response.status = 'verified'; response.quantity = supplyQuantity; response.price = price;
      response.verifiedAt = Date.now(); response.supplierConfirmed = true;
      const reservedQty = activeReservedQuantity(pharmacy.id, request.productName);
      state.inventory[inventoryKey(pharmacy.id, request.productName)] = { onHand: supplyQuantity + reservedQty, price, lastVerifiedAt: response.verifiedAt, supplierSourced: true };
      recordRequestEvent(request, 'supplier-confirmed', 'Pharmacy confirmed supplier fulfilment', `${pharmacy.name} confirmed ${confirmation}.`, pharmacy.name);
      saveState(); renderAll(); showToast('Pharmacy confirmed it can supply this medicine.');
    }
  }

  function parsePrice(value) {
    const currencyMatch = value.match(/(?:sle|le|s\/|\$)\s*(\d+(?:\.\d{1,2})?)/i);
    const numericMatches = [...value.matchAll(/\b(\d+(?:\.\d{1,2})?)\b/g)];
    return Number(currencyMatch?.[1] || numericMatches.at(-1)?.[1] || 0);
  }
  function parseSupplyQuantity(value) {
    const match = value.match(/\b(\d+)\s*(?:units?|items?|packs?)\b/i) || value.match(/\bqty\s*[:=]\s*(\d+)\b/i);
    return match ? Number(match[1]) : 0;
  }

  function renderAdmin() {
    const requests = state.requests;
    const reservations = requests.filter(request => request.reservedBy && !isExpired(request.reservation)).length;
    const unfulfilled = requests.filter(request => ['unavailable', 'sourcing'].includes(activeStatus(request))).length;
    document.getElementById('adminMetrics').innerHTML = [
      ['Medicine requests', requests.length, 'Submitted in this local demo', '↗'],
      ['Participating pharmacies', pharmacies.length, 'Fictional sample partners', '▤'],
      ['Successful reservations', reservations, 'Current active reservations', '✓'],
      ['Unfulfilled requests', unfulfilled, 'Unavailable or sourcing', '…']
    ].map(([label, value, foot, glyph]) => `<article class="metric-card"><div class="metric-label">${label}<span class="metric-glyph">${glyph}</span></div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></article>`).join('');
    const demand = products.map(product => {
      const matching = requests.filter(request => request.productName.startsWith(product.name));
      const unavailable = matching.reduce((count, request) => count + request.responses.filter(response => response.unavailableAt || ['unavailable', 'rejected'].includes(response.status)).length, 0);
      return { name: product.name, count: matching.length, unavailable };
    });
    document.getElementById('demandRadar').innerHTML = demand.map(item => `<tr><td>${escapeHtml(item.name)}</td><td>${item.count}</td><td>${item.unavailable}</td><td>${item.unavailable ? '<span class="table-signal signal-watch">Repeated unavailable</span>' : '<span class="table-signal">No repeated issue</span>'}</td></tr>`).join('');
    document.getElementById('responsePerformance').innerHTML = pharmacies.map(pharmacy => {
      const responses = requests.map(request => getResponse(request, pharmacy.id)).filter(Boolean);
      const answered = responses.filter(response => !['pending', 'reported'].includes(response.status)).length;
      const timed = responses.filter(response => response.respondedAt || response.verifiedAt).map(response => Math.max(0, (Number(response.respondedAt || response.verifiedAt) - Number(response.receivedAt)) / 60000));
      const average = timed.length ? `${(timed.reduce((total, value) => total + value, 0) / timed.length).toFixed(1)} min` : '—';
      const unavailable = responses.filter(response => response.unavailableAt || ['unavailable', 'rejected'].includes(response.status)).length;
      const fulfilled = requests.filter(request => request.reservedBy === pharmacy.id && request.collectedAt).length;
      return `<tr><td>${escapeHtml(pharmacy.name)}</td><td>${escapeHtml(pharmacy.locality)}</td><td>${responses.length}</td><td>${answered}</td><td>${average}</td><td>${unavailable}</td><td>${fulfilled}</td></tr>`;
    }).join('');
    const inventory = Object.entries(state.inventory).map(([key, stock]) => {
      const separator = key.indexOf('::');
      const pharmacy = getPharmacy(key.slice(0, separator));
      const productName = key.slice(separator + 2);
      const reserved = activeReservedQuantity(pharmacy?.id, productName);
      return `<tr><td>${escapeHtml(pharmacy?.name || 'Unknown pharmacy')}</td><td>${escapeHtml(productName)}</td><td>${Number(stock.onHand)}</td><td>${reserved}</td><td>${Math.max(0, Number(stock.onHand) - reserved)}</td><td>SLE ${escapeHtml(stock.price)}</td><td>${formatTime(stock.lastVerifiedAt)}</td></tr>`;
    }).join('');
    document.getElementById('adminInventoryRows').innerHTML = inventory || '<tr><td class="table-empty" colspan="7">No physical inventory checks have been recorded.</td></tr>';
    document.getElementById('adminRequestRows').innerHTML = requests.map(request => {
      const reservation = request.reservedBy ? `${getPharmacy(request.reservedBy).name}${request.collectedAt ? ' · collected' : isExpired(request.reservation) ? ' · expired' : ` · until ${formatTime(request.reservation.expiresAt)}`}` : '—';
      return `<tr><td class="mono-cell">${escapeHtml(request.id)}</td><td>${escapeHtml(request.productName)}</td><td>${escapeHtml(request.quantity)}</td><td>${escapeHtml(request.locality)}</td><td>${chip(activeStatus(request))}</td><td>${escapeHtml(reservation)}</td></tr>`;
    }).join('') || '<tr><td class="table-empty" colspan="6">No requests have been submitted in this demonstration.</td></tr>';
    const activity = state.activity || initialActivity;
    document.getElementById('activityFeed').innerHTML = activity.slice(0, 12).map(item => `<tr><td>${formatTime(item.time)}</td><td>${escapeHtml(item.actor || 'System')}</td><td>${escapeHtml(item.text)}</td><td class="mono-cell">${escapeHtml(item.requestId || '—')}</td></tr>`).join('') || '<tr><td class="table-empty" colspan="4">Activity will appear here as the demonstration progresses.</td></tr>';
  }

  function renderAll() {
    renderCustomer(); renderPharmacy(); renderAdmin(); saveState();
  }

  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-view]').forEach(item => item.classList.toggle('active', item === button));
    document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === `${button.dataset.view}View`));
    document.getElementById('main').focus({ preventScroll: true });
  }));
  document.getElementById('medicineSearch').addEventListener('input', event => renderProducts(event.target.value));
  document.getElementById('variant').addEventListener('change', renderProductIdentity);
  document.getElementById('clearSearch').addEventListener('click', () => { document.getElementById('medicineSearch').value = ''; renderProducts(''); document.getElementById('medicineSearch').focus(); });
  document.getElementById('requestForm').addEventListener('submit', event => {
    event.preventDefault();
    const message = document.getElementById('formMessage'); message.textContent = '';
    const variantIndex = Number(document.getElementById('variant').value);
    const quantity = Number(document.getElementById('quantity').value);
    const locality = document.getElementById('locality').value;
    const searchTerm = document.getElementById('medicineSearch').value.trim().toLowerCase();
    const catalogueMatch = products.some(product => [product.name, product.brand, product.generic, ...product.variants.map(variant => `${variant.label} ${variant.strength} ${variant.form} ${variant.pack}`)].some(value => value.toLowerCase().includes(searchTerm)));
    if (!selectedProduct || !selectedProduct.variants[variantIndex] || (searchTerm && !catalogueMatch)) { message.textContent = 'Choose an exact product from the demonstration catalogue before submitting.'; return; }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) { message.textContent = 'Enter a quantity between 1 and 20.'; return; }
    if (!locality) { message.textContent = 'Choose your locality so nearby pharmacies can respond.'; return; }
    const now = Date.now();
    const exactVariant = selectedProduct.variants[variantIndex];
    const request = { id: makeId(), productName: exactVariant.label, catalogueId: selectedProduct.id, brand: selectedProduct.brand, genericName: selectedProduct.generic, strength: exactVariant.strength, dosageForm: exactVariant.form, packSize: exactVariant.pack, quantity, locality, createdAt: now, events: [], responses: pharmacies.map((pharmacy, index) => ({ pharmacyId: pharmacy.id, status: index === 0 ? 'pending' : index === 1 ? 'unavailable' : 'reported', receivedAt: now, respondedAt: index === 1 ? now : null, unavailableAt: index === 1 ? now : null, source: 'Request Relay' })) };
    state.requests.unshift(request); selectedRequestId = request.id;
    recordRequestEvent(request, 'submitted', 'Request submitted', `Customer requested ${request.productName}, quantity ${quantity}.`, 'Customer');
    recordRequestEvent(request, 'distributed', 'Pharmacies contacted', 'Request Relay delivered the request to three participating pharmacies.', 'Request Relay');
    saveState(); renderAll(); showToast(`Request ${request.id} sent to three pharmacies.`);
    document.getElementById('requestDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  document.getElementById('pharmacySelect').addEventListener('change', event => { state.pharmacyId = event.target.value; saveState(); renderPharmacy(); });
  document.getElementById('dialogConfirm').addEventListener('click', event => {
    if (event.currentTarget.value === 'confirm' && confirmAction) { const action = confirmAction; confirmAction = null; action(); }
  });
  document.getElementById('resetDemo').addEventListener('click', () => askConfirm('Reset demonstration data?', 'This clears all requests and activity in this browser and restores the initial empty demo. This cannot be undone.', () => {
    state.requests = []; state.activity = [...initialActivity]; state.pharmacyId = 'hill'; state.inventory = {}; state.usedCodes = []; selectedRequestId = null;
    saveState(); renderAll(); showToast('Demonstration data reset.');
  }, 'Reset demo'));

  renderProducts('Otrivin');
  if (expireReservations()) saveState();
  renderAll();
  setInterval(() => {
    if (expireReservations()) { saveState(); renderAll(); showToast('A reservation expired and returned to available stock.'); }
  }, 1000);
})();
