package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.PracticalWork;

import java.util.List;
import java.util.Optional;

public interface PracticalWorkRepository extends JpaRepository<PracticalWork, Long> {
    List<PracticalWork> findByChapterId(Long chapterId);
    Optional<PracticalWork> findFirstByChapterId(Long chapterId);
}
