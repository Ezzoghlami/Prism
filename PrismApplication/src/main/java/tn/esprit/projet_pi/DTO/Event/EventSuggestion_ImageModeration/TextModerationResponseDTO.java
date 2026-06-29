package tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TextModerationResponseDTO {
    /** SAFE | CONTAINS_BAD_WORDS */
    private String status;
    /** Explicit words detected by the Sightengine profanity model */
    private List<String> badWords;
}
