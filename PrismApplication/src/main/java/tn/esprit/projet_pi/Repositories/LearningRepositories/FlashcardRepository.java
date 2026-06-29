package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Learning.Flashcard;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface FlashcardRepository extends JpaRepository<Flashcard, Long> {

    List<Flashcard> findByLessonId(Long lessonId);

    List<Flashcard> findByLessonIdAndNextReviewDateLessThanEqual(Long lessonId, LocalDate date);

    /** Get all cards due for review for a student (across all lessons of a course chapter) */
    List<Flashcard> findByNextReviewDateLessThanEqualAndLesson_Chapter_Course_Id(
            LocalDate date, Long courseId);

    void deleteAllByLessonId(Long lessonId);

    long countByLessonId(Long lessonId);
}
