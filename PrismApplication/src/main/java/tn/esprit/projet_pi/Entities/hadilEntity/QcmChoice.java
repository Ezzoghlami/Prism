package tn.esprit.projet_pi.Entities.hadilEntity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class QcmChoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "question_id", nullable = false)
    @JsonIgnore
    private QcmQuestion question;

    @Column(name = "choice_text", nullable = false)
    private String choiceText;

    @com.fasterxml.jackson.annotation.JsonProperty("isCorrect")
    @Column(name = "is_correct")
    private boolean isCorrect = false;
}
