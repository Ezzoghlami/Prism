package tn.esprit.projet_pi.Repositories.LearningRepositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;

import java.util.List;

public interface TeacherCourseClassLearningRepository extends JpaRepository<TeacherCourseClass, Long> {

    @Query("SELECT tcc FROM TeacherCourseClass tcc WHERE tcc.teacher.id = :teacherId")
    List<TeacherCourseClass> findByTeacherId(@Param("teacherId") Long teacherId);

    @Query("SELECT tcc FROM TeacherCourseClass tcc WHERE tcc.course.id = :courseId")
    List<TeacherCourseClass> findByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT tcc FROM TeacherCourseClass tcc WHERE tcc.schoolClass.id = :classId")
    List<TeacherCourseClass> findByClassId(@Param("classId") Long classId);

    @Query("""
            SELECT tcc FROM TeacherCourseClass tcc
            WHERE tcc.schoolClass.id = (
                SELECT u.classId FROM User u WHERE u.id = :studentId
            )
            """)
    List<TeacherCourseClass> findByStudentId(@Param("studentId") Long studentId);

    @Query("""
            SELECT tcc FROM TeacherCourseClass tcc
            WHERE tcc.teacher.id = :teacherId
              AND tcc.schoolClass.id = :classId
            """)
    List<TeacherCourseClass> findByTeacherIdAndClassId(
            @Param("teacherId") Long teacherId,
            @Param("classId") Long classId);

    @Query("""
            SELECT CASE WHEN COUNT(tcc) > 0 THEN true ELSE false END
            FROM TeacherCourseClass tcc
            WHERE tcc.teacher.id = :teacherId
              AND tcc.course.id = :courseId
              AND tcc.schoolClass.id = :classId
            """)
    boolean existsByTeacherIdAndCourseIdAndClassId(
            @Param("teacherId") Long teacherId,
            @Param("courseId") Long courseId,
            @Param("classId") Long classId);
}
