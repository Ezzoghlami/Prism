package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.esprit.projet_pi.Entities.Learning.Course;

import java.util.List;
import java.util.Optional;

@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    List<Course> findByDepartmentId(Long departmentId);

    List<Course> findByEstablishmentId(Long establishmentId);
    List<Course> findByEstablishment_Id(Long establishmentId);

    Optional<Course> findByCode(String code);

    List<Course> findBySemester(Integer semester);

    List<Course> findByNameContainingIgnoreCase(String name);
}
