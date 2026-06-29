package tn.esprit.projet_pi.Entities.Learning;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherCourse;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "courses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String courseId;

    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String code;

    private String description;

    @Column(columnDefinition = "json")
    private String metadata;

    private Integer coefficient;

    private Integer semester;

    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne
    @JoinColumn(name = "establishment_id")
    private Establishment establishment;

    @JsonIgnore
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<TeacherCourse> teacherCourses = new ArrayList<>();


}