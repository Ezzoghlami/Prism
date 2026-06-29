package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.Learning.Whiteboard;

import java.util.List;

public interface WhiteboardRepository extends JpaRepository<Whiteboard, Long> {

    List<Whiteboard> findByCourseMaterialId(Long courseMaterialId);

    List<Whiteboard> findByCourseMaterialIdAndVisible(Long courseMaterialId, boolean visible);

    @Query("SELECT w FROM Whiteboard w WHERE w.courseMaterial.id = :courseMaterialId AND w.visible = true")
    List<Whiteboard> findVisibleByCourseMaterialId(@Param("courseMaterialId") Long courseMaterialId);

    @Query("SELECT w FROM Whiteboard w WHERE LOWER(w.title) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Whiteboard> searchByTitle(@Param("keyword") String keyword);

    void deleteByCourseMaterialId(Long courseMaterialId);
}
