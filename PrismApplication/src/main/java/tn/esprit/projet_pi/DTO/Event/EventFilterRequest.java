// tn/esprit/projet_pi/DTOs/Event/EventFilterRequest.java
package tn.esprit.projet_pi.DTO.Event;

import lombok.*;
import tn.esprit.projet_pi.Enums.Event.EventEnvironment;
import tn.esprit.projet_pi.Enums.Event.EventStatus;
import tn.esprit.projet_pi.Enums.Event.EventType;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventFilterRequest {

    // Recherche par mot-clé dans le titre (partielle, insensible à la casse)
    // null ou vide → ignoré
    private String title;

    // Plage de dates — les deux sont optionnels indépendamment
    // dateFrom seul → "à partir de cette date"
    // dateTo seul   → "avant cette date"
    // les deux      → plage exacte
    private LocalDateTime dateFrom;
    private LocalDateTime dateTo;

    // ONLINE ou ONSITE — null → ignoré
    private EventType type;

    // INDOOR ou OUTDOOR — null → ignoré
    private EventEnvironment environment;

    // DRAFT / PUBLISHED / CANCELLED — null → ignoré
    private EventStatus status;

    // Filtrer par établissement — null → tous les établissements
    private Long establishmentId;
}