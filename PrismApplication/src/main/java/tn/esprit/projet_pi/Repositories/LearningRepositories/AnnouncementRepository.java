package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.Learning.Announcement;

import java.time.LocalDate;
import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    List<Announcement> findByCourseMaterialId(Long courseMaterialId);

    List<Announcement> findByCourseMaterialIdOrderByDateDesc(Long courseMaterialId);

    List<Announcement> findByDateBetween(LocalDate from, LocalDate to);

    @Query("SELECT a FROM Announcement a WHERE a.courseMaterial.id = :courseModelId AND a.date >= :fromDate ORDER BY a.date DESC")
    List<Announcement> findRecentByCourseModel(@Param("courseModelId") Long courseModelId,
                                               @Param("fromDate") LocalDate fromDate);

    @Query("SELECT a FROM Announcement a WHERE LOWER(a.title) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Announcement> searchByTitle(@Param("keyword") String keyword);

    void deleteByCourseMaterialId(Long courseMaterialId);
}
