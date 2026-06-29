package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration.TextModerationResponseDTO;

import java.util.ArrayList;
import java.util.List;

/**
 * TextModerationService
 *
 * Calls the Sightengine text/check.json endpoint to detect profanity in
 * user-provided event descriptions.  On any connection failure or API error
 * the service returns an OFFLINE BYPASS (SAFE) so students are never blocked
 * by infrastructure issues during development / demo sessions.
 */
@Slf4j
@Service
public class TextModerationService {

    @Value("${sightengine.api.user}")
    private String apiUser;

    @Value("${sightengine.api.secret}")
    private String apiSecret;

    private static final String TEXT_API_URL =
            "https://api.sightengine.com/1.0/text/check.json";

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Checks a text snippet for offensive/profane language.
     *
     * @param text The event description submitted by the student.
     * @return {@link TextModerationResponseDTO} with status SAFE or CONTAINS_BAD_WORDS,
     *         and the list of detected bad words (empty when SAFE).
     */
    public TextModerationResponseDTO checkText(String text) {
        if (text == null || text.isBlank()) {
            log.debug("Empty text received — returning SAFE by default.");
            return TextModerationResponseDTO.builder()
                    .status("SAFE")
                    .badWords(List.of())
                    .build();
        }

        // ── Local fallback scanner ────────────────────────────────────────
        // Catches words that Sightengine soft-passes due to context modelling,
        // or when the API is unreachable. Runs BEFORE the API call.
        List<String> localHits = localScan(text);
        if (!localHits.isEmpty()) {
            log.warn("Local scanner flagged word(s): {}", localHits);
            return TextModerationResponseDTO.builder()
                    .status("CONTAINS_BAD_WORDS")
                    .badWords(localHits)
                    .build();
        }

        try {
            MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
            params.add("text", text);
            params.add("lang", "en,fr");            // 'ar' is not supported by Sightengine
            params.add("mode", "standard");          // ← required by Sightengine
            params.add("models", "profanity,sexual,violence");
            params.add("api_user", apiUser);
            params.add("api_secret", apiSecret);

            String responseBody = restTemplate.postForObject(TEXT_API_URL, params, String.class);
            log.info("Sightengine text response: {}", responseBody);

            if (responseBody == null || responseBody.isBlank()) {
                log.warn("Sightengine text API returned empty body — falling back to SAFE.");
                return safe();
            }

            JsonNode root = objectMapper.readTree(responseBody);

            if ("failure".equals(root.path("status").asText())) {
                log.error("Sightengine text API failure: {}",
                        root.path("error").path("message").asText());
                return safe();
            }

            List<String> badWords = new ArrayList<>();

            // 1. profanity.matches — exact flagged words
            JsonNode matches = root.path("profanity").path("matches");
            if (matches.isArray()) {
                for (JsonNode match : matches) {
                    String word = match.path("match").asText(null);
                    if (word != null && !word.isBlank()) {
                        badWords.add(word);
                    }
                }
            }

            // 2. sexual model probability score
            double sexualScore = root.path("sexual").path("prob").asDouble(0.0);
            if (sexualScore > 0.5) {
                log.warn("Sexual content score: {}", sexualScore);
                badWords.add("[explicit sexual language]");
            }

            // 3. violence model probability score
            double violenceScore = root.path("violence").path("prob").asDouble(0.0);
            if (violenceScore > 0.5) {
                log.warn("Violence content score: {}", violenceScore);
                badWords.add("[violent language]");
            }

            if (!badWords.isEmpty()) {
                log.warn("Sightengine flagged {} item(s): {}", badWords.size(), badWords);
                return TextModerationResponseDTO.builder()
                        .status("CONTAINS_BAD_WORDS")
                        .badWords(badWords)
                        .build();
            }

            log.info("Text description declared SAFE by Sightengine.");
            return safe();

        } catch (Exception e) {
            log.error("Error during Sightengine text moderation: {}", e.getMessage());
            log.warn("Offline bypass active — returning SAFE to avoid blocking students.");
            return safe();
        }
    }

    // ── Local banned-word scanner ────────────────────────────────────────────
    // Whole-word matching only — avoids false positives like "classic" → "ass"

    private static final List<String> BLOCKED_WORDS = List.of(
            "bitch", "bastard", "shit", "fuck", "fucking", "fucker", "ass", "asshole",
            "damn", "crap", "cunt", "dick", "cock", "pussy", "whore", "slut",
            "nigger", "nigga", "faggot", "retard", "motherfucker", "bullshit",
            "piss", "prick", "twat", "wanker", "bollocks", "arse"
    );

    private List<String> localScan(String text) {
        String lower = text.toLowerCase();
        List<String> hits = new ArrayList<>();
        for (String word : BLOCKED_WORDS) {
            // DOTALL flag makes '.' match newlines — critical for multi-line descriptions
            java.util.regex.Pattern p = java.util.regex.Pattern.compile(
                    "(?s).*\\b" + java.util.regex.Pattern.quote(word) + "\\b.*"
            );
            if (p.matcher(lower).matches()) {
                hits.add(word);
            }
        }
        return hits;
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private TextModerationResponseDTO safe() {
        return TextModerationResponseDTO.builder()
                .status("SAFE")
                .badWords(List.of())
                .build();
    }
}
