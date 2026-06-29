package tn.esprit.projet_pi.Services.hadilService.hadilInterfaces;

public interface ITranscriptService {
    byte[] generateTranscript(Long studentId);
    byte[] generateClassTranscripts(Long teacherId);
}
