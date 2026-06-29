package tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImageModerationRequestDTO {
    private String imageUrl;
}
