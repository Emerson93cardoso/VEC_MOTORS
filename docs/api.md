# API guide
All paths below are relative to /api. Request GET /session first. Send its token as X-CSRF-TOKEN on POST with the session cookie. Refresh after authentication. Login accepts form username and password. Other writes use JSON except JPEG multipart field file. Authenticated OpenAPI JSON is available directly from the backend at /v3/api-docs.

| Method | Route | Function |
|---|---|---|
| GET | /catalog, /history/{id}, /photos/{id} | Public active listings, prices and media |
| POST | /register, /login, /logout | Account and session |
| POST | /finance, /match | Price schedule and monthly limit |
| POST | /cars, /photos/{id}, /submit/{id}, /pause/{id} | Seller workflow |
| GET | /mine, /admin | Account and review queue |
| POST | /admin/{id}?accept=true | Moderation |
| POST | /offer/{listing}?key={uuid}, /decide/{offer}?accept=true | Negotiation |
| POST | /price/{id}, /alert/{id} | Body with amount |
| POST | /favorite/{id}?add=true | Toggle saved vehicle |

Finance uses nominal monthly cash flow with an editable effective monthly rate. The last installment clears rounding residue. Total purchase is price plus interest. Running costs exclude depreciation. Match scores award 40 for fitting, up to 40 for remaining budget share and 20 for body preference or no preference. No lender eligibility is inferred.
