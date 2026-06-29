package tn.esprit.projet_pi.Entities.hadilEntity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamStatus;
import tn.esprit.projet_pi.Enums.hadilEnums.ExamType;

import java.time.LocalDateTime;
import java.util.Set;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Exams {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idExam;

    private String title;
    private LocalDateTime startedAt;
    private LocalDateTime finishedAt;
    private int duration;
    private float coefficient = 1.0f;

    @Enumerated(EnumType.STRING)
    private ExamType examType;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ExamStatus status = ExamStatus.OPEN;

    @ManyToOne
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    @Column(name = "school_class_id", nullable = false)
    private Long schoolClassId;

    @ManyToOne
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(name = "pdf_path", length = 512)
    private String pdfPath;

    @Column(name = "correction_pdf_path", length = 512)
    private String correctionPdfPath;

    @JsonIgnore
    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL)
    private Set<Grade> grades;

    @JsonIgnore
    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL)
    private Set<ExamAttempt> attempts;
    @JsonIgnore
    @OneToMany(mappedBy = "exam", cascade = CascadeType.ALL)
    private Set<QcmQuestion> qcmQuestions;
}
