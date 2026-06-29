package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentTimeSlot;

import java.util.List;

public interface EstablishmentTimeSlotRepository
        extends JpaRepository<EstablishmentTimeSlot, Long> {

    List<EstablishmentTimeSlot> findByEstablishmentIdOrderBySlotOrder(
            Long establishmentId);

    void deleteByEstablishmentId(Long establishmentId);
}