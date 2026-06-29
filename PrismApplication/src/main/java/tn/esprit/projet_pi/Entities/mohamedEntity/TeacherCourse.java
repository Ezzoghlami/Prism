package tn.esprit.projet_pi.Entities.mohamedEntity;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;

@Entity
@Table(name = "teacher_courses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder

public class TeacherCourse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @ManyToOne
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    @ManyToOne
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    public Long getCourseId() {
        return course != null ? course.getId() : null;
    }

    public void setCourseId(Long courseId) {
        if (courseId == null) {
            this.course = null;
            return;
        }
        Course c = new Course();
        c.setId(courseId);
        this.course = c;
    }
}