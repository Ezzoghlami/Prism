package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.CourseChapter;

import java.util.List;

public interface CourseChapterRepository extends JpaRepository<CourseChapter, Long> {
    List<CourseChapter> findByCourseIdOrderByOrderIndexAsc(Long courseId);
    long countByCourseId(Long courseId);
}
