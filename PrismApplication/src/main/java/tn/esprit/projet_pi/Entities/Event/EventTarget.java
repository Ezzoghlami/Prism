// tn/esprit/Entities/Event/EventTarget.java
package tn.esprit.projet_pi.Entities.Event;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;

import java.util.List;

@Entity
@Table(name = "event_targets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventTarget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_target")
    private Long idTarget;

    // L'événement auquel ce ciblage est rattaché temporairement
    @ManyToOne
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    // ─── CIBLAGE ÉTUDIANTS (optionnel) ───
    // Département des étudiants à cibler
    // Nullable si on cible uniquement des professeurs
    @ManyToOne
    @JoinColumn(name = "department_id")
    private Department department;

    // Niveaux ciblés pour les étudiants
    // ex: ["3eme", "4eme"]
    @ElementCollection
    @CollectionTable(
            name = "event_target_levels",
            joinColumns = @JoinColumn(name = "target_id")
    )
    @Column(name = "level")
    private List<String> levels;

    // ─── CIBLAGE PROFESSEURS (optionnel) ───
    // Une ou plusieurs matières
    // Tous les profs qui enseignent ces matières seront ciblés
    @ManyToMany
    @JoinTable(
            name = "event_target_courses",
            joinColumns = @JoinColumn(name = "target_id"),
            inverseJoinColumns = @JoinColumn(name = "course_id")
    )
    private List<Course> courses;
}