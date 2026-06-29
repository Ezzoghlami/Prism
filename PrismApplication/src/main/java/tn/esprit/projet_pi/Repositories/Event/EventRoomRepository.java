// tn/esprit/Repositories/Event/EventRoomRepository.java
package tn.esprit.projet_pi.Repositories.Event;


import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Event.EventRoom;

import java.util.List;

@Repository
public interface EventRoomRepository extends JpaRepository<EventRoom, Long> {

    // Salles actuellement dans EventRoom (pour l'event en cours)
    List<EventRoom> findByEvent_IdEvent(Long eventId);

    // Vider TOUT EventRoom avant d'assigner un nouvel event
    // EventRoom est temporaire — un seul event actif à la fois
    // Comme EventTarget, il est écrasé à chaque nouvelle assignation
    @Modifying
    @Query("DELETE FROM EventRoom er")
    void clearAll();

    // Supprimer par eventId — utilisé pour réassigner les salles
    // du MÊME event sans vider les autres (cas de reassign)
    @Modifying
    @Query("DELETE FROM EventRoom er WHERE er.event.idEvent = :eventId")
    void deleteByEvent_IdEvent(@org.springframework.data.repository.query.Param("eventId") Long eventId);
}