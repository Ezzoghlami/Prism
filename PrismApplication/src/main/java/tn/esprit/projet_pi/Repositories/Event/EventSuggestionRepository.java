// tn/esprit/Repositories/Event/EventSuggestionRepository.java
package tn.esprit.projet_pi.Repositories.Event;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Event.EventSuggestion;
import tn.esprit.projet_pi.Enums.Event.*;


import java.util.List;

@Repository
public interface EventSuggestionRepository extends JpaRepository<EventSuggestion, Long> {

    // Suggestions visibles par l'admin (image SAFE uniquement)
    List<EventSuggestion> findByIsVisibleToAdminTrue();

    // Suggestions d'un utilisateur précis
    List<EventSuggestion> findByProposedBy_Id(Long userId);

    // Suggestions par statut de décision admin
    List<EventSuggestion> findByStatus(SuggestionStatus status);

    // Suggestions par statut de modération d'image
    List<EventSuggestion> findByImageModerationStatus(ImageModerationStatus status);

    // Suggestions SAFE + en attente de décision admin
    // C'est ce que l'admin voit dans son tableau de bord
    List<EventSuggestion> findByIsVisibleToAdminTrueAndStatus(SuggestionStatus status);

    // Suggestions d'un établissement
    List<EventSuggestion> findByEstablishment_Id(Long establishmentId);
}