package tn.esprit.projet_pi.Entities.mohamedEntity;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Enregistrement de présence d'un étudiant pour une séance donnée.
 */
@Entity
@Table(
    name = "attendance",
    uniqueConstraints = @UniqueConstraint(
        columnNames = {"student_id", "slot_id", "attendance_date"},
        name = "uq_attendance_student_slot_date"
    )
)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Attendance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** ID de l'étudiant (MockStudent) */
    @Column(name = "student_id", nullable = false)
    private Long studentId;

    /** Nom complet de l'étudiant (dénormalisé pour affichage rapide) */
    @Column(name = "student_name")
    private String studentName;

    /** Slot (séance) concerné */
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "slot_id", nullable = false)
    private TimetableSlot slot;

    /** ID de l'enseignant qui fait l'appel */
    @Column(name = "teacher_id", nullable = false)
    private Long teacherId;

    /** ID de la classe concernée */
    @Column(name = "class_id", nullable = false)
    private Long classId;

    /** Date de la séance */
    @Column(name = "attendance_date", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private LocalDate attendanceDate;

    /** Statut : PRESENT ou ABSENT */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AttendanceStatus status;

    /** Date/heure d'enregistrement */
    @Column(name = "recorded_at")
    private LocalDateTime recordedAt;

    @PrePersist
    @PreUpdate
    public void onSave() {
        this.recordedAt = LocalDateTime.now();
    }
}
