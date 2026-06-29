package tn.esprit.projet_pi.Repositories.hadilRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.hadilEntity.QcmChoice;
import java.util.List;

@Repository
public interface QcmChoiceRepository extends JpaRepository<QcmChoice, Long> {
    List<QcmChoice> findByQuestionId(Long questionId);
}
