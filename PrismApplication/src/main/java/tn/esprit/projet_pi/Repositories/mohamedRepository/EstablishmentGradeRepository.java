package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;

import java.util.List;

public interface EstablishmentGradeRepository
        extends JpaRepository<EstablishmentGrade, Long> {

    List<EstablishmentGrade> findByEstablishmentId(Long establishmentId);

    List<EstablishmentGrade> findByEstablishmentIdOrderByGradeOrder(
            Long establishmentId);

    void deleteByEstablishmentId(Long establishmentId);
}
