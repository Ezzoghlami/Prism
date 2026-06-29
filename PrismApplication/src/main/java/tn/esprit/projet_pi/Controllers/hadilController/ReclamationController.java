package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Enums.hadilEnums.*;
import tn.esprit.projet_pi.Entities.hadilEntity.*;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.IReclamationServices;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/reclamation")
@AllArgsConstructor
public class ReclamationController {

    private final IReclamationServices reclamationServices;

    @PostMapping("/add")
    public Reclamation addReclamation(@RequestBody Reclamation reclamation) {
        return reclamationServices.addReclamation(reclamation);
    }

    @PutMapping("/update")
    public Reclamation updateReclamation(@RequestBody Reclamation reclamation) {
        return reclamationServices.updateReclamation(reclamation);
    }

    @GetMapping("/retrieve/{idReclamation}")
    public Reclamation retriveReclamation(@PathVariable("idReclamation") Long idReclamation) {
        return reclamationServices.retriveReclamation(idReclamation);
    }

    @DeleteMapping("/remove/{idReclamation}")
    public void deleteReclamation(@PathVariable("idReclamation") Long idReclamation) {
        reclamationServices.deleteReclamation(idReclamation);
    }

    @GetMapping("/retrieveall")
    public List<Reclamation> retriveAllReclamations() {
        return reclamationServices.retriveAllReclamations();
    }

    /** Étudiant récupère ses réclamations */
    @GetMapping("/student/{studentId}")
    public List<Reclamation> getReclamationsByStudent(@PathVariable("studentId") Long studentId) {
        return reclamationServices.getReclamationsByStudent(studentId);
    }

    @GetMapping("/student/{studentId}/pending")
    public List<Reclamation> getPendingStudentReclamations(@PathVariable("studentId") Long studentId) {
        return reclamationServices.getStudentReclamationsByStatuses(studentId, Arrays.asList(ReclamationStatus.PENDING, ReclamationStatus.IN_PROGRESS));
    }

    @GetMapping("/student/{studentId}/resolved")
    public List<Reclamation> getResolvedStudentReclamations(@PathVariable("studentId") Long studentId) {
        return reclamationServices.getStudentReclamationsByStatuses(studentId, Arrays.asList(ReclamationStatus.ACCEPTED, ReclamationStatus.REJECTED));
    }

    /** Prof récupère les réclamations qui lui sont adressées */
    @GetMapping("/teacher/{teacherId}")
    public List<Reclamation> getReclamationsByTeacher(@PathVariable("teacherId") Long teacherId) {
        return reclamationServices.getReclamationsByTeacher(teacherId);
    }

    @GetMapping("/teacher/{teacherId}/pending")
    public List<Reclamation> getPendingTeacherReclamations(@PathVariable("teacherId") Long teacherId) {
        return reclamationServices.getTeacherReclamationsByStatuses(teacherId, Arrays.asList(ReclamationStatus.PENDING, ReclamationStatus.IN_PROGRESS));
    }

    @GetMapping("/teacher/{teacherId}/resolved")
    public List<Reclamation> getResolvedTeacherReclamations(@PathVariable("teacherId") Long teacherId) {
        return reclamationServices.getTeacherReclamationsByStatuses(teacherId, Arrays.asList(ReclamationStatus.ACCEPTED, ReclamationStatus.REJECTED));
    }

    /** Prof traite une réclamation — vérifie qu'il enseigne bien la classe */
    @PutMapping("/handle/{reclamationId}/{teacherId}")
    public Reclamation handleReclamation(
            @PathVariable("reclamationId") Long reclamationId,
            @PathVariable("teacherId") Long teacherId,
            @RequestParam ReclamationStatus status,
            @RequestParam String comment,
            @RequestParam(required = false) Float updatedScore) {
        return reclamationServices.handleReclamation(reclamationId, teacherId, status, comment, updatedScore);
    }

    @GetMapping("/teacher/{teacherId}/class/{schoolClassId}")
    public List<Reclamation> getTeacherReclamationsByClass(
            @PathVariable("teacherId") Long teacherId,
            @PathVariable("schoolClassId") Long schoolClassId) {
        return reclamationServices.getTeacherReclamationsByClass(teacherId, schoolClassId);
    }

    @GetMapping("/teacher/{teacherId}/class/{schoolClassId}/pending")
    public List<Reclamation> getTeacherPendingReclamationsByClass(
            @PathVariable("teacherId") Long teacherId,
            @PathVariable("schoolClassId") Long schoolClassId) {
        return reclamationServices.getTeacherPendingReclamationsByClass(teacherId, schoolClassId);
    }
}
