package tn.esprit.projet_pi.Entities.Learning;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "flashcards")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Flashcard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String question;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String answer;

    /** Spaced repetition level (0 = new, higher = more mastered) */
    @Column(nullable = false)
    @Builder.Default
    private int reviewLevel = 0;

    /** Date when this card should next be reviewed */
    @Column
    private LocalDate nextReviewDate;

    /** Interval in days for the next review */
    @Column(nullable = false)
    @Builder.Default
    private int intervalDays = 1;

    /** Ease factor for SM-2 algorithm */
    @Column(nullable = false)
    @Builder.Default
    private double easeFactor = 2.5;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id", nullable = false)
    private CourseLesson lesson;
}
