package tn.esprit.projet_pi.Entities.Learning;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "chapter_progress",
        uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "chapter_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChapterProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "chapter_id", nullable = false)
    private CourseChapter chapter;

    @Column(nullable = false)
    @Builder.Default
    private int lessonsViewed = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean tpSubmitted = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean quizPassed = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean completed = false;

    private LocalDateTime completionDate;
}
