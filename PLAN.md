# Nouba
One Worker serves Vite assets and routes /api/{shop} to one SQLite Durable Object named by a random shop key. A separate creation counter limits provisioning. Synchronous storage transactions serialize changes. Keep the queue reducer independent of storage and time.
 
## Data
Shop settings and credential hashes, open day with ordered waiting numbers and desk slots, ticket records with capability hashes, browser hashes, timestamps and first estimates. Store command receipts and one reversible snapshot. Discard live records at close, retain anonymous timings for 90 days. Use alarms for expiry and code rotation while displays are connected.
 
## Protocol
Same-origin JSON POST commands with random id, action and validated arguments, including expected current number for Next. Return errors on stale actions. Hibernating WebSockets carry full role-specific snapshots after connect and changes. Private credentials travel by cookies or fragment-derived credentials. Never replay offline mutations.
 
## Risks
Shared networks, guessed codes, stale tabs, lost acknowledgments, small samples, clock boundaries, interrupted service and sleeping phones. Test pure invariants, real Worker requests, restarts and isolated browsers. Keep a bounded day for small businesses. Closing destroys capabilities and must be final.
 
## Print direction
Ink #132820, butter yellow #FFDA42, paper #FFFEF7, mint #B8EAD4, forest #006344 and vermilion #FF6045. Heavy sans type, perforations, registration marks, paper shadows and a rolling call strip.
