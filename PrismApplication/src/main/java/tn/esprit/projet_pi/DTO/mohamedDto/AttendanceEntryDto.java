package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;
import tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus;

/**
 * Un enregistrement de présence pour un étudiant.
 * Envoyé par le teacher lors de la soumission.
 */
@Data
public class AttendanceEntryDto {
    private Long studentId;
    private String studentName;
    private AttendanceStatus status; // PRESENT ou ABSENT
}
