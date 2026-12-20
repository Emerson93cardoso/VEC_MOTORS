# Progress
- Foundation and local Compose configuration committed. PostgreSQL runs in Docker. JVM and Next run directly for local validation.
- Marketplace slice includes sessions, listing submission, moderation, favorites, comparison, price changes, alerts and offer acceptance.
- Financial slice includes Price amortization and budget matching. Matching uses a shared monthly operating estimate.
- Next tasks and gaps are tracked in roadmap.md.
- Local validation: Gradle test and bootJar passed, 4 finance tests. JaCoCo instruction coverage 100% on Finance and 14% overall, excluding browser tests. Next production build and strict type checking passed. Playwright passed three tests against live services including simultaneous acceptance and budget ceiling. Screenshots at 1440 and 390 pixels. Compose config parsed. Full Compose image build pending.
- Added draft saving and multi-image preview. Playwright checks owner upload and rejection of a buyer upload.
