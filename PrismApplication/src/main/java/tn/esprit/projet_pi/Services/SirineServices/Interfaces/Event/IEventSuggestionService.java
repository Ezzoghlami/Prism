// tn/esprit/Services/Interfaces/Event/IEventSuggestionService.java
package tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event;

import tn.esprit.projet_pi.DTO.Event.EventEntity.*;
import tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration.EventSuggestionRequestDTO;
import tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration.EventSuggestionResponseDTO;

import java.util.List;

public interface IEventSuggestionService {

    // Utilisateur soumet une suggestion
    // → modération Google Vision automatique
    // → email résultat modération au proposeur
    EventSuggestionResponseDTO submitSuggestion(EventSuggestionRequestDTO dto);

    // Récupérer une suggestion par ID (avec vérification optionnelle du userId pour les étudiants)
    EventSuggestionResponseDTO getSuggestionById(Long id, Long userId);

    // Toutes les suggestions — vue admin complète
    List<EventSuggestionResponseDTO> getAllSuggestions();

    // Suggestions SAFE uniquement — tableau de bord admin
    List<EventSuggestionResponseDTO> getVisibleSuggestions();

    // Suggestions SAFE + PENDING — ce qui attend une décision admin
    List<EventSuggestionResponseDTO> getPendingForAdmin();

    // Suggestions d'un utilisateur précis
    List<EventSuggestionResponseDTO> getSuggestionsByUser(Long userId);

    // Admin approuve → crée Event DRAFT + email approbation
    EventSuggestionResponseDTO approveSuggestion(Long suggestionId, Long adminId);

    // Admin rejette + commentaire → email refus
    EventSuggestionResponseDTO rejectSuggestion(Long suggestionId, String adminComment);

    // Mettre à jour une suggestion (uniquement si PENDING et appartient au user)
    EventSuggestionResponseDTO updateSuggestion(Long id, EventSuggestionRequestDTO dto, Long userId);

    // Supprimer une suggestion (BLOCKED ou REJECTED seulement, et appartient au user)
    void deleteSuggestion(Long id, Long userId);
}