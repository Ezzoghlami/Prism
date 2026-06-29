package tn.esprit.projet_pi.Entities.mohamedEntity;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Tracks whether a teacher has submitted attendance for a given slot on a given date.
 * Used by the dashboard to show which teachers have completed their attendance.
 */
@Entity
@Table(
    name = "teacher_attendance_submission",
    uniqueConstraints = @UniqueConstraint(
        columnNames = {"teacher_id", "slot_id", "submission_date"},
        name = "uq_submission_teacher_slot_date"
    )
)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TeacherAttendanceSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "teacher_id", nullable = false)
    private Long teacherId;

    @Column(name = "teacher_name")
    private String teacherName;

    @Column(name = "slot_id", nullable = false)
    private Long slotId;

    @Column(name = "class_id", nullable = false)
    private Long classId;

    @Column(name = "class_name")
    private String className;

    @Column(name = "submission_date", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private LocalDate submissionDate;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "student_count")
    private Integer studentCount;

    @Column(name = "present_count")
    private Integer presentCount;

    @Column(name = "absent_count")
    private Integer absentCount;

    @PrePersist
    @PreUpdate
    public void onSave() {
        this.submittedAt = LocalDateTime.now();
    }
}
