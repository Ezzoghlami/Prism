// tn/esprit/Repositories/EventRepository.java
package tn.esprit.projet_pi.Repositories.Event;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Event.Event;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;


import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    // Récupérer tous les événements d'un établissement
    List<Event> findByEstablishment_Id(Long establishmentId);

    // Récupérer les événements par statut
    List<Event> findByStatus(EventStatus status);

    // Récupérer les événements créés par un utilisateur précis
    List<Event> findByCreatedBy_Id(Long userId);

    // Récupérer les événements d'un établissement filtrés par statut
    List<Event> findByEstablishment_IdAndStatus(Long establishmentId, EventStatus status);

    // Compter les invitations acceptées avec un rôle précis pour un événement
    // Utilisé pour vérifier maxParticipants et maxHosts avant d'accepter une invitation
    @Query("""
        SELECT COUNT(i) FROM Invitation i
        WHERE i.event.idEvent = :eventId
        AND i.roleInEvent = :role
        AND i.status = 'ACCEPTED'
    """)
    int countAcceptedByRole(@Param("eventId") Long eventId, @Param("role") InvitationRole role);

    // Ajouter dans EventRepository.java

    // Récupérer tous les events auxquels un user a été invité
// Chemin : Invitation → event
// Filtre : invitation.user.id = userId
// Retourne les events distincts (un user peut avoir une seule invitation par event)
    @Query("""
    SELECT DISTINCT i.event FROM Invitation i
    WHERE i.user.id = :userId
""")
    List<Event> findEventsByInvitedUser(@Param("userId") Long userId);

    List<Event> findByVisibilityAndStatus(EventVisibility visibility, EventStatus status);

    // ─────────────────────────────────────────────────────────────
    // FILTRE MULTI-CRITÈRES — tous les paramètres sont optionnels
    //
    // Logique : si un paramètre est null → ce filtre est ignoré
    // On peut combiner n'importe quels filtres ensemble
    //
    // title       → recherche partielle insensible à la casse
    //               ex: "port" trouve "Portes Ouvertes"
    //
    // dateFrom    → events dont eventDate >= dateFrom
    // dateTo      → events dont eventDate <= dateTo
    //               utiliser les deux ensemble pour une plage de dates
    //               utiliser seulement dateFrom pour "à partir de"
    //               utiliser seulement dateTo pour "avant"
    //
    // type        → ONLINE ou ONSITE
    // environment → INDOOR ou OUTDOOR
    // status      → DRAFT / PUBLISHED / CANCELLED
    //
    // establishmentId → filtrer par établissement (optionnel)
    // ─────────────────────────────────────────────────────────────
    @Query("""
        SELECT e FROM Event e
        WHERE
            (:title IS NULL OR LOWER(e.title) LIKE LOWER(CONCAT('%', :title, '%')))
        AND (:dateFrom IS NULL OR e.eventDate >= :dateFrom)
        AND (:dateTo IS NULL OR e.eventDate <= :dateTo)
        AND (:type IS NULL OR e.type = :type)
        AND (:environment IS NULL OR e.eventEnvironment = :environment)
        AND (:status IS NULL OR e.status = :status)
        AND (:establishmentId IS NULL OR e.establishment.id = :establishmentId)
        ORDER BY e.eventDate ASC
    """)
    List<Event> filterEvents(
            @Param("title") String title,
            @Param("dateFrom") LocalDateTime dateFrom,
            @Param("dateTo") LocalDateTime dateTo,
            @Param("type") EventType type,
            @Param("environment") EventEnvironment environment,
            @Param("status") EventStatus status,
            @Param("establishmentId") Long establishmentId
    );
}