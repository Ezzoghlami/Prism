package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Enums.mohamedEnums.EstablishmentStatus;
import java.util.List;

public interface EstablishmentRepository extends JpaRepository<Establishment, Long> {
    List<Establishment> findByStatus(EstablishmentStatus status);
    boolean existsByEmail(String email);
}