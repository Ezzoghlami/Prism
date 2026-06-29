package tn.esprit.projet_pi.Repositories.hadilRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.hadilEntity.QcmQuestion;
import java.util.List;

@Repository
public interface QcmQuestionRepository extends JpaRepository<QcmQuestion, Long> {
    List<QcmQuestion> findByExamIdExam(Long examId);
    void deleteByExamIdExam(Long examId);
}
