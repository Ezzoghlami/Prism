// tn/esprit/DTOs/Event/EventSuggestionRequestDTO.java
package tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventSuggestionRequestDTO {

    private String title;
    private String description;

    // ONLINE ou ONSITE
    private EventType type;

    private Boolean isPaid;
    private Double pricePerTicket;
    private Integer maxTickets;

    // Établissement où l'événement se tiendrait
    private Long establishmentId;

    @NotNull(message = "Event date is required")
    @Future(message = "Event date must be in the future")
    private LocalDateTime eventDate;

    // URL de l'image — déclenche la modération Google Vision automatiquement
    // Peut être null (pas d'image = SAFE par défaut)
    private String imageUrl;

    // Motivation du proposeur, détails supplémentaires
    private String proposerComment;

    // ID de l'utilisateur qui soumet la suggestion
    private Long proposedById;

    // Email pour recevoir les notifications
    // (modération + décision admin)
    private String emailProposer;
}