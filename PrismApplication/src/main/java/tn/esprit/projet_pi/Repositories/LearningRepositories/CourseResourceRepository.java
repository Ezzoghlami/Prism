package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.esprit.projet_pi.Entities.Learning.CourseResource;

import java.util.List;

public interface CourseResourceRepository extends JpaRepository<CourseResource, Long> {
    List<CourseResource> findByChapterId(Long chapterId);
}
