ONETRIP MED — LOCAL DEMONSTRATION
=================================

WHAT IT DOES
OneTrip Med coordinates customer medicine requests with participating pharmacies. A customer submits one request; pharmacy workspaces show it immediately. Staff can record physical stock checks, offer reservations, and verify collection with a one-time demonstration code. If sample pharmacies cannot fulfil a request, Request Relay demonstrates a supplier enquiry and explicit pharmacy confirmation. Demand Radar summarises activity created during the demo.

INTERFACES
Customer portal — search the small sample catalogue, choose an exact variant, quantity and Freetown locality, then follow pharmacy responses and reservation status.

Pharmacy workspace — switch between three fictional pharmacy records, review incoming requests in an operations table, physically verify the exact requested product, set quantity and price, accept a reservation, and verify a collection code. It also contains the step-by-step simulated supplier enquiry process.

Administration — view request, reservation and unfulfilled counts, a Demand Radar report table with request and unavailable-response counts, pharmacy response and verification totals, a request register and recent activity. All figures are calculated from the current browser's demonstration requests.

LAUNCH
Open index.html directly in a modern browser. No server, install step, backend or network connection is required. The three project files are index.html, style.css and script.js. The browser's localStorage keeps demo state between reloads; Reset demo clears it.

COMPLETE CUSTOMER-TO-PHARMACY DEMONSTRATION
1. On the Customer portal, search for Otrivin and select a product variant (the adult nasal spray is selected initially).
2. Choose a quantity and a locality, then select “Send request to pharmacies”.
3. Open Pharmacy workspace. Hill Station Pharmacy is selected initially and displays the new request as pending verification. Central Pharmacy starts as unavailable; Wilkinson Road Pharmacy reports inventory availability but still requires a physical check.
4. In Hill Station Pharmacy, check the exact product field, enter available quantity and a sample SLE price, and select “Confirm stock”. This action records physical verification.
5. Select “Accept reservation” and confirm. The app allocates the requested quantity, creates a unique collection code and sets a 30-minute reservation expiry.
6. Return to Customer portal and select the request. The verified pharmacy, sample price, reservation status, code and expiry are displayed.
7. Return to Hill Station Pharmacy. Enter the displayed code and select “Verify & mark collected”. Confirm the collection action.
8. Return to Customer portal to see successful fulfilment.

REQUEST RELAY SUPPLIER PATH
For a separate request, switch to Wilkinson Road Pharmacy and use “Mark unavailable” if its response is still pending. Once all three pharmacies have reported unavailable, the customer detail shows that no participating pharmacy can fulfil the request. In a pharmacy workspace, use the sample supplier enquiry controls: enter a supplier reference and note, record a sample supplier response, then explicitly confirm supply with a quoted numeric price (for example, “2 units available, SLE 90 each”). Fulfilment is only offered after that pharmacy confirmation. A reservation and collection can then follow the same steps.

DEMONSTRATION DATA AND LIMITS
All pharmacies, inventory responses, prices, supplier references and responses, requests and operational statistics are fictional and simulated. This application does not contact real pharmacies or suppliers and does not provide medicine advice, dosage guidance, diagnosis or substitutions. The catalogue is intentionally small. Data is stored only in this browser; there is no account system, backend synchronisation, supplier integration, payment processing or production-grade reservation service. Reservation expiry is evaluated in the browser when actions or screens are processed.
