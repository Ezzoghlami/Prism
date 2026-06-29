package tn.esprit.projet_pi.Services.MaraneServices.Implementations;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Services.MaraneServices.Interfaces.IFaceRecognitionService;

import java.io.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class FaceRecognitionServiceImpl implements IFaceRecognitionService {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${face.script.path:src/main/resources/scripts/face_verify.py}")
    private String scriptPath;

    @Value("${face.encoder.script.path:src/main/resources/scripts/face_encode.py}")
    private String encoderScriptPath;

    @Value("${face.python.command:py}")
    private String pythonCommand;

    private static final double SIMILARITY_THRESHOLD = 70.0;

    // ── ENCODE ────────────────────────────────────────────────────────────────
    @Override
    public String encode(String imageB64) {
        try {
            Map<String, String> input = Map.of("image", imageB64);
            String inputJson = objectMapper.writeValueAsString(input);

            ProcessBuilder pb = new ProcessBuilder(pythonCommand, encoderScriptPath);
            pb.redirectErrorStream(false);
            Process process = pb.start();

            try (OutputStream os = process.getOutputStream()) {
                os.write(inputJson.getBytes());
                os.flush();
            }

            String stdout;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                stdout = reader.lines().reduce("", String::concat).trim();
            }

            String stderr;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getErrorStream()))) {
                stderr = reader.lines().reduce("", String::concat).trim();
            }

            process.waitFor(30, TimeUnit.SECONDS);
            log.info("ENCODE stdout: '{}'", stdout);
            log.info("ENCODE stderr: '{}'", stderr);

            if (!stderr.isBlank()) log.warn("Encode stderr: {}", stderr);
            if (stdout.isBlank()) return null;

            Map<String, Object> result = objectMapper.readValue(stdout, Map.class);

            if (Boolean.TRUE.equals(result.get("success"))) {
                return objectMapper.writeValueAsString(result.get("embedding"));
            }

            log.error("Encode failed: {}", result.get("error"));
            return null;

        } catch (Exception e) {
            log.error("Encode error: {}", e.getMessage(), e);
            return null;
        }
    }

    // ── VERIFY ────────────────────────────────────────────────────────────────
    @Override
    public FaceVerificationResult verify(String capturedImageB64, String storedEmbeddingJson) {

        if (capturedImageB64 == null || capturedImageB64.isBlank())
            return new FaceVerificationResult(false, 0.0, "Image capturée vide");

        if (storedEmbeddingJson == null || storedEmbeddingJson.isBlank())
            return new FaceVerificationResult(false, 0.0, "Aucun embedding stocké — veuillez re-enregistrer votre visage");

        try {
            // 1. Encoder l'image capturée
            String capturedEmbeddingJson = encode(capturedImageB64);
            if (capturedEmbeddingJson == null)
                return new FaceVerificationResult(false, 0.0, "Encoding de l'image capturée échoué");

            // 2. Comparer les deux embeddings via face_verify.py
            Map<String, Object> input = new HashMap<>();
            input.put("embedding1", objectMapper.readValue(capturedEmbeddingJson, List.class));
            input.put("embedding2", objectMapper.readValue(storedEmbeddingJson, List.class));

            String inputJson = objectMapper.writeValueAsString(input);

            ProcessBuilder pb = new ProcessBuilder(pythonCommand, scriptPath);
            pb.redirectErrorStream(false);
            Process process = pb.start();

            try (OutputStream os = process.getOutputStream()) {
                os.write(inputJson.getBytes());
                os.flush();
            }

            String stdout;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                stdout = reader.lines().reduce("", String::concat).trim();
            }

            String stderr;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getErrorStream()))) {
                stderr = reader.lines().reduce("", String::concat).trim();
            }

            boolean finished = process.waitFor(60, TimeUnit.SECONDS);

            if (!finished) {
                process.destroyForcibly();
                return new FaceVerificationResult(false, 0.0, "Timeout Python");
            }

            if (!stderr.isBlank()) log.warn("Verify stderr: {}", stderr);
            if (stdout.isBlank()) return new FaceVerificationResult(false, 0.0, "No response from script");

            log.info("Verify stdout: {}", stdout);

            Map<String, Object> result = objectMapper.readValue(stdout, Map.class);
            double similarity = result.get("similarity") != null
                    ? ((Number) result.get("similarity")).doubleValue()
                    : 0.0;
            boolean verified = similarity >= SIMILARITY_THRESHOLD;

            return new FaceVerificationResult(verified, similarity, null);

        } catch (Exception e) {
            log.error("Face recognition error: {}", e.getMessage(), e);
            return new FaceVerificationResult(false, 0.0, e.getMessage());
        }
    }
}