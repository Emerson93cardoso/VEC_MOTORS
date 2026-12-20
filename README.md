# VEC Motors

Brazilian vehicle marketplace with monthly affordability matching. Local demonstration with 30 fictional listings. All reference prices are synthetic. No financial transactions or credit offers.

![Desktop storefront](docs/screens/1440.png)

[Mobile screenshot](docs/screens/390.png) · [Architecture](docs/system-design.md) · [API](docs/api.md) · [Roadmap](docs/roadmap.md)

## Quick start

Use Docker Compose v2. Copy .env.example to .env and assign two distinct random local passwords of at least 16 characters. Keep these private. Run:

~~~sh
docker compose up --build
~~~

Open http://localhost:3000 after http://localhost:18080/actuator/health reports UP. PostgreSQL retains data across restarts. Demo passwords are set only on first insertion.

Sign in as seller@example.test, admin@example.test or buyer@example.test with DEMO_PASSWORD. Use separate browser profiles to test different roles. Create a listing with Anunciar, approve it in Minha conta as admin and send an offer as buyer. The seller can reserve the car by accepting. Meu carro ideal uses a single monthly running-cost assumption. Use Ver detalhes to calculate a specific scenario with fuel, insurance and taxes.

## Development

Java 21, Gradle 9.2.1, Spring Boot 4.0.5, PostgreSQL 17, Node 24, Next 16.5.3, React 19.3.1, TypeScript 5.9 and Tailwind 4.3. See [development](docs/development.md). Public deployments are outside this demo's scope.

Hero photograph from [Unsplash](https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600&q=85) under the [Unsplash license](https://unsplash.com/license). Demo listings use original illustrative SVGs. User photos are JPEG.
