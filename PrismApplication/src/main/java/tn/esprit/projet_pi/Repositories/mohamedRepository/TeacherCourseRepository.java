package tn.esprit.projet_pi.Repositories.mohamedRepository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherCourse;

import java.util.List;

public interface TeacherCourseRepository extends JpaRepository<TeacherCourse, Long> {

    @Query("SELECT tc FROM TeacherCourse tc WHERE tc.course.id = :courseId")
    List<TeacherCourse> findByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT tc FROM TeacherCourse tc WHERE tc.teacher.id = :teacherId")
    List<TeacherCourse> findByTeacherId(@Param("teacherId") Long teacherId);

    @Query("SELECT CASE WHEN COUNT(tc) > 0 THEN true ELSE false END FROM TeacherCourse tc WHERE tc.teacher.id = :teacherId AND tc.course.id = :courseId")
    boolean existsByTeacherIdAndCourseId(@Param("teacherId") Long teacherId, @Param("courseId") Long courseId);

}
