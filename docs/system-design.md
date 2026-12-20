# System design
~~~mermaid
flowchart LR
  Visitor --> Web[Next SSR and browser]
  Seller --> Web
  Moderator --> Web
  Web -->|same origin proxy| Security[Spring Security]
  Security --> Market[Market controller]
  Security --> Recommendation
  Recommendation --> Finance
  Market --> Finance
  Market -->|JDBC| PG[(PostgreSQL)]
  Recommendation --> PG
~~~

The current single JVM uses explicit SQL and Flyway. Modulith is on the classpath. Domain package separation and module boundary tests remain open. Catalog filtering and incremental display run on the client. Budget matching scans active rows and calculates amortization per vehicle. At scale prefilter by the maximum financed principal and use indexed keyset pagination with a stable ID tie break. Benchmark before introducing OpenSearch. Cache anonymous results separately from sessions.

~~~mermaid
sequenceDiagram
  participant Seller
  participant API
  participant Admin
  participant Buyer
  Seller->>API: Create draft, add JPEGs, submit
  Admin->>API: Approve pending listing
  Buyer->>API: Submit proposal with UUID
  Seller->>API: Accept pending proposal
  API->>API: Lock listing, accept winner, reject competitors, reserve
  API-->>Seller: Commit or conflict
~~~

Future AWS option: CloudFront to ALB with separate ECS services, private RDS, private S3 with signed media access, Secrets Manager and centralized logs. No cloud resources provisioned.
