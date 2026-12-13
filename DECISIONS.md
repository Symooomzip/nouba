# Decisions
- All configured desks are staffed for the day. Pause is shop-wide. A waiting customer can cancel. A call is controlled by the desk.
- Six-digit PIN or a one-use recovery credential. Recovery replaces both secrets and revokes existing access. Owner access uses the desk PIN. One room link at a time.
- Undo applies to the most recent queue action only. Any intervening customer change invalidates it. Undone walk-in numbers stay retired. Closing is final because undo would require keeping deleted tokens. Pairing and revocation are security operations outside the queue.
- Small shops have a maximum of 500 issued tickets per day. A browser identifier stays in local storage. Clearing browser data bypasses this limit on active tickets. Use the private ticket link to transfer control.
- Room codes have six digits. Limits count mistakes per address, never successful use by others. Ten new and twenty unfinished tickets per address is a compromise between fake tickets and shared Wi-Fi.
- A waiting TV holds a socket in an object named after its six-digit code, for ten minutes. Connecting a TV replaces the previous room link.
- Closing marks a called ticket done with no end time, so it never becomes a service duration.
- QR codes use URL fragments to keep capabilities out of request paths. Commands use POST. The WebSocket handshake includes a role and optional credential as subprotocols. The server echoes only the role.
