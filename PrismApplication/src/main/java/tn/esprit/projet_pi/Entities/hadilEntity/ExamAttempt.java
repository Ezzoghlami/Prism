package tn.esprit.projet_pi.Entities.hadilEntity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.hadilEnums.AttemptStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "exam_attempts")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ExamAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idAttempt;

    @ManyToOne
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnore
    private User student;

    @ManyToOne
    @JoinColumn(name = "exam_id", nullable = false)
    @JsonIgnore
    private Exams exam;

    private LocalDateTime startTime;
    private LocalDateTime endTime;

    private int durationUsed;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AttemptStatus attemptStatus;

    @Builder.Default
    private boolean fraudFlag = false;

    @Builder.Default
    private boolean submissionStatus = false;

    @Builder.Default
    private int tabSwitchCount = 0;

    @Column(columnDefinition = "TEXT")
    private String writtenAnswer;
}