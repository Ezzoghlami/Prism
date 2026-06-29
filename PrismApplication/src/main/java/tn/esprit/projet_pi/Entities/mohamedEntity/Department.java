package tn.esprit.projet_pi.Entities.mohamedEntity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "departments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String code;

    private String description;

    @Column(name = "head_user_id")
    private Long headUserId;

    @ManyToOne
    @JoinColumn(name = "establishment_id", nullable = false)
    private Establishment establishment;

    @JsonIgnore
    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL)
    private List<SchoolClass> classes;

    /**
     * Grades associés à ce département (ex: 1ère, 2ème, 3ème, 4ème année)
     * Table de jointure : department_grades
     */
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "department_grades",
        joinColumns = @JoinColumn(name = "department_id"),
        inverseJoinColumns = @JoinColumn(name = "grade_id")
    )
    @JsonIgnoreProperties({"establishment"})
    private List<EstablishmentGrade> grades = new ArrayList<>();
}