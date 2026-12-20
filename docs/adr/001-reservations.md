# Reservation consistency
Serialize acceptance on the listing row. Reject other pending offers before commit. A unique partial index provides a second guard. Duplicate submission keys must match buyer, listing and amount.
