package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory token store for whiteboard external access.
 * Tokens are valid for 24 hours and lazily evicted on access.
 */
@Component
public class WhiteboardTokenStore {

    private record TokenEntry(Long whiteboardId, Instant expiry) {}

    private final ConcurrentHashMap<String, TokenEntry> store = new ConcurrentHashMap<>();

    /**
     * Issue a new 24h token for the given whiteboard ID.
     */
    public String issue(Long whiteboardId) {
        // Revoke any existing tokens for this whiteboard to avoid stale accumulation
        store.entrySet().removeIf(e -> e.getValue().whiteboardId().equals(whiteboardId));

        String token = UUID.randomUUID().toString().replace("-", "");
        store.put(token, new TokenEntry(whiteboardId, Instant.now().plus(24, ChronoUnit.HOURS)));
        return token;
    }

    /**
     * Resolve a token to a whiteboard ID. Returns empty if token is missing or expired.
     */
    public Optional<Long> resolve(String token) {
        TokenEntry entry = store.get(token);
        if (entry == null) return Optional.empty();

        if (entry.expiry().isBefore(Instant.now())) {
            store.remove(token);
            return Optional.empty();
        }
        return Optional.of(entry.whiteboardId());
    }

    /**
     * Explicitly revoke a token.
     */
    public void revoke(String token) {
        store.remove(token);
    }
}
