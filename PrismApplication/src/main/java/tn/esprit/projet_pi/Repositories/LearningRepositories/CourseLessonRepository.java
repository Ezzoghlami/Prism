package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.CourseLesson;

import java.util.List;

public interface CourseLessonRepository extends JpaRepository<CourseLesson, Long> {
    List<CourseLesson> findByChapterIdOrderByOrderIndexAsc(Long chapterId);
    long countByChapterId(Long chapterId);
}
