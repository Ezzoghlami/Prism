// tn/esprit/Repositories/EventTargetRepository.java
package tn.esprit.projet_pi.Repositories.Event;

import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Event.EventTarget;

import java.util.Optional;

@Repository
public interface EventTargetRepository extends JpaRepository<EventTarget, Long> {

    Optional<EventTarget> findByEvent_IdEvent(Long eventId);

    // @Modifying est OBLIGATOIRE pour toute opération delete/update custom
    // Sans ça Spring Data exécute la requête mais ne la commite pas
    // @Transactional ici car c'est une opération de modification autonome
    @Modifying
    @Transactional
    @Query("DELETE FROM EventTarget et WHERE et.event.idEvent = :eventId")
    void deleteByEvent_IdEvent(@Param("eventId") Long eventId);
}