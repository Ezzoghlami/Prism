package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;

import java.time.LocalDate;
import java.util.List;

/**
 * Requête de soumission de présence envoyée par l'enseignant.
 * Contient les infos du slot et la liste des présences étudiants.
 */
@Data
public class AttendanceSubmitRequest {

    /** ID du slot (séance) concerné */
    private Long slotId;

    /** ID de la classe */
    private Long classId;

    /** Nom de la classe (pour affichage dashboard) */
    private String className;

    /** Date de la séance */
    private LocalDate attendanceDate;

    /** Liste des présences (un entry par étudiant) */
    private List<AttendanceEntryDto> entries;
}
