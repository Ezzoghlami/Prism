package tn.esprit.projet_pi.Controllers.hadilController;

import lombok.AllArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.ITranscriptService;

@RestController
@RequestMapping("/transcript")
@AllArgsConstructor
public class TranscriptController {

    private final ITranscriptService transcriptService;

    // ÉTUDIANT — son propre relevé uniquement
    @GetMapping("/transcript/{studentId}/pdf")
    public ResponseEntity<byte[]> getTranscript(@PathVariable Long studentId) {

        byte[] pdf = transcriptService.generateTranscript(studentId);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"transcript_student_" + studentId + ".pdf\"")
                .header("Cache-Control", "no-cache, no-store, must-revalidate")
                .body(pdf);
    }

    // PROF — relevés de tous ses étudiants
    @GetMapping("/transcript/class/pdf/{teacherId}")
    public ResponseEntity<byte[]> getClassTranscripts(@PathVariable Long teacherId) {

        byte[] pdf = transcriptService.generateClassTranscripts(teacherId);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"transcripts_class_teacher_"
                                + teacherId + ".pdf\"")
                .header("Cache-Control", "no-cache, no-store, must-revalidate")
                .body(pdf);
    }
}
