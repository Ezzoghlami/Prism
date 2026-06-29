package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.TpSubmission;

import java.util.List;
import java.util.Optional;

public interface TpSubmissionRepository extends JpaRepository<TpSubmission, Long> {
    List<TpSubmission> findByPracticalWorkIdOrderBySubmittedAtDesc(Long tpId);
    Optional<TpSubmission> findFirstByPracticalWorkIdAndStudentIdOrderByVersionDesc(Long tpId, Long studentId);
    List<TpSubmission> findByPracticalWorkIdAndStudentIdOrderByVersionDesc(Long tpId, Long studentId);
}
