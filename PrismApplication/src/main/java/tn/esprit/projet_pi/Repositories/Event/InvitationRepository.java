// tn/esprit/Repositories/Event/InvitationRepository.java
package tn.esprit.projet_pi.Repositories.Event;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Event.Invitation;
import tn.esprit.projet_pi.Enums.Event.*;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvitationRepository extends JpaRepository<Invitation, Long> {

    // Toutes les invitations d'un événement
    List<Invitation> findByEvent_IdEvent(Long eventId);

    // Toutes les invitations d'un utilisateur
    List<Invitation> findByUser_Id(Long userId);

    // Une invitation précise pour un user et un event
    Optional<Invitation> findByEvent_IdEventAndUser_Id(Long eventId, Long userId);

    // Vérifier doublon
    boolean existsByEvent_IdEventAndUser_Id(Long eventId, Long userId);

    // Invitations par statut pour un event
    List<Invitation> findByEvent_IdEventAndStatus(Long eventId, InvitationStatus status);

    // Compter les acceptations par rôle
    // Utilisé pour vérifier maxParticipants / maxHosts
    // ET pour le trigger d'auto-publish
    int countByEvent_IdEventAndRoleInEventAndStatus(
            Long eventId,
            InvitationRole role,
            InvitationStatus status
    );

}