package tn.esprit.projet_pi.Entities.Learning;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "course_practical_works")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PracticalWork {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "LONGTEXT")
    private String instructions;

    @Column(nullable = false)
    private LocalDateTime deadline;

    private String fileUrl;
    private String fileName;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "chapter_id", nullable = false)
    private CourseChapter chapter;

    @OneToMany(mappedBy = "practicalWork", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<TpSubmission> submissions = new ArrayList<>();
}
