# Persistence
Flyway V1 owns the schema. The demo denormalizes model attributes onto listings.
~~~mermaid
erDiagram
users ||--o{ listings : owns
users ||--o{ offers : submits
listings ||--o{ offers : receives
listings ||--o{ images : contains
listings ||--o{ history : records
users ||--o{ favorites : saves
favorites }o--|| listings : links
alerts }o--|| listings : watches
users ||--o{ alerts : sets
users ||--o{ notifications : receives
~~~
A partial unique index enforces one accepted offer per listing. A row lock serializes acceptance and offer creation.
