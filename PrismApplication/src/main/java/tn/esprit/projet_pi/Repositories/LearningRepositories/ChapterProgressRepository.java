package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.ChapterProgress;

import java.util.List;
import java.util.Optional;

public interface ChapterProgressRepository extends JpaRepository<ChapterProgress, Long> {
    Optional<ChapterProgress> findByStudentIdAndChapterId(Long studentId, Long chapterId);
    List<ChapterProgress> findByStudentIdAndChapter_CourseId(Long studentId, Long courseId);
    long countByStudentIdAndChapter_CourseIdAndCompletedTrue(Long studentId, Long courseId);
}
