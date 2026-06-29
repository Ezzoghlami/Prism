package tn.esprit.projet_pi.Entities.hadilEntity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.hadilEnums.GradeStatus;

import java.time.LocalDateTime;
import java.util.Set;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Grade {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idGrade;

    private Float score;
    private LocalDateTime gradedAt;

    @Enumerated(EnumType.STRING)
    private GradeStatus status;

    @ManyToOne
    @JoinColumn(name = "exam_id", nullable = false)
    private Exams exam;

    @ManyToOne
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    @JsonIgnore
    @OneToMany(mappedBy = "grade", cascade = CascadeType.ALL)
    private Set<Reclamation> reclamations;
}