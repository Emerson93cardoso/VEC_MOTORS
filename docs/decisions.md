# Decisions
- Keep the first slice runnable with PostgreSQL and no commercial API keys.
- Use JDBC for explicit locking and Spring Security sessions for same-origin authentication.
- Store demo JPEGs in PostgreSQL temporarily. Track migration to object storage before scaling.
- See [reservation invariant](adr/001-reservations.md).
