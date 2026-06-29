package tn.esprit.projet_pi.Entities.Learning;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.LearningEnums.TpSubmissionStatus;

import java.time.LocalDateTime;

@Entity
@Table(name = "tp_submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TpSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "tp_id", nullable = false)
    private PracticalWork practicalWork;

    @Column(nullable = false)
    private String fileUrl;

    private String fileName;

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    private Double grade;

    @Column(length = 2000)
    private String feedback;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TpSubmissionStatus status;

    @Column(nullable = false)
    @Builder.Default
    private int version = 1;
}
