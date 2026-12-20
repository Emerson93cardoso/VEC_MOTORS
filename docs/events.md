# Events
Price updates currently insert history and in-app notifications in one transaction. No broker is required.
~~~mermaid
flowchart LR
PriceChange --> History
PriceChange --> ThresholdCheck --> Notifications
~~~
Planned outbox: append a versioned envelope with event UUID, aggregate ID, timestamp and correlation ID in the business transaction. Publish by listing key to Kafka. Deduplicate by consumer and event ID, retry transient failures with bounded backoff, dead-letter exhausted records and monitor lag. Never publish contact data.
