package tn.esprit.projet_pi.Services.MaraneServices.Interfaces;

public interface IFaceRecognitionService {

    FaceVerificationResult verify(String capturedImageB64, String storedEmbeddingJson);

    String encode(String imageB64);

    record FaceVerificationResult(
            boolean verified,
            double similarity,
            String errorMessage
    ) {}
}