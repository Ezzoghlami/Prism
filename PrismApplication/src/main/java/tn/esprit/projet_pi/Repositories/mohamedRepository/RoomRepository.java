package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.Room;

import java.util.List;

public interface RoomRepository extends JpaRepository<Room, Long> {
    List<Room> findByEstablishment_IdAndIsAvailableTrue(Long establishmentId);
    List<Room> findByEstablishmentId(Long establishmentId);
    List<Room> findByEstablishmentIdAndIsAvailableTrue(Long establishmentId);
    List<Room> findByEstablishmentIdAndCapacityGreaterThanEqual(Long establishmentId, int capacity);
}