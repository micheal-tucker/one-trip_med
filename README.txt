ONETRIP MED — LOCAL DEMONSTRATION
=================================

WHAT IT DOES
OneTrip Med coordinates customer medicine requests with participating pharmacies. A customer submits one request; pharmacy workspaces show it immediately. Staff can record physical stock checks, offer reservations, and verify collection with a one-time demonstration code. If sample pharmacies cannot fulfil a request, Request Relay demonstrates a supplier enquiry and explicit pharmacy confirmation. Demand Radar summarises activity created during the demo.

INTERFACES
Customer portal — search by brand, generic name, strength or dosage form; choose an exact pack variant and locality; and follow a timestamped request-to-collection timeline with each pharmacy response.

Pharmacy workspace — switch between three fictional pharmacy records, review incoming requests, physically verify the exact brand, generic, strength, dosage form and pack, and manage shared stock, reservations, collection codes, an inventory ledger and sample supplier enquiries.

Administration — view request, reservation and unfulfilled counts, a Demand Radar report table, pharmacy response times, unavailable responses and collection totals, the inventory ledger, request register and actor-labelled audit history. Figures are calculated from the current browser's demo data.

LAUNCH
Open index.html directly in a modern browser. No server, install step, backend or network connection is required. The application files are index.html, style.css and script.js. The project is distributed under the MIT License in LICENSE. The browser's localStorage keeps demo state between reloads; Reset demo clears it.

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
For a separate request, switch to Wilkinson Road Pharmacy and use “Mark unavailable” if its response is still pending. Once all three pharmacies have reported unavailable, the customer detail shows that no participating pharmacy can fulfil the request. In a pharmacy workspace, use the sample supplier enquiry controls: enter a supplier reference and note, record a supplier response, then explicitly confirm a quoted quantity and numeric price (for example, “3 units available, SLE 90 each” for a request of three). The app rejects a quote that does not cover the requested quantity. Fulfilment is only offered after an explicit pharmacy confirmation. A reservation and collection can then follow the same steps.

DEMONSTRATION DATA AND LIMITS
All pharmacies, inventory responses, prices, supplier references and responses, requests and operational statistics are fictional and simulated. This application does not contact real pharmacies or suppliers and does not provide medicine advice, dosage guidance, diagnosis or substitutions. The catalogue is intentionally small. Data is stored only in this browser; there is no account system, cross-device backend, supplier integration, payment processing or production-grade reservation service. Active reservations expire automatically in the running demo and release their allocated quantity back to available stock. Expiry is also checked when the app opens or an action is processed.
