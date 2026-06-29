package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Data;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;


import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class AIPredictionService {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private static final long PYTHON_TIMEOUT_SECONDS = 45;

    @Data
    public static class StudentProfile {
        String filiere;
        String specialite;
        String niveau_etude;
        String annee_univ;
        String competences_prog;

        String outils_frameworks;
        String bases_donnees;
        String domain_recherche;
        String experiences_projets;
        boolean certifications;
        boolean stages_precedents;
    }

    public List<Map<String, Object>> getRecommendations(StudentProfile profile, List<Stage> jobs) {
        try {
            // 1. Prepare Payload
            Map<String, Object> payload = new HashMap<>();
            payload.put("student_profile", profile);
            payload.put("jobs", jobs);

            String jsonPayload = objectMapper.writeValueAsString(payload);

            // 2. Python & Script Path
            String pythonPath = "python";
            String scriptPath = resolveScriptPath();
            if (scriptPath == null) {
                System.err.println("AI recommendation script not found. Checked common project locations.");
                return new ArrayList<>();
            }

            // 3. Execute Process
            ProcessBuilder pb = new ProcessBuilder(pythonPath, scriptPath);
            pb.redirectErrorStream(true);
            Process process = pb.start();

            // Write JSON to stdin
            try (OutputStream os = process.getOutputStream()) {
                os.write(jsonPayload.getBytes(StandardCharsets.UTF_8));
                os.flush();
            } catch (IOException ioEx) {
                String processOutput = readProcessOutput(process);
                System.err.println("Failed writing payload to AI process stdin: " + ioEx.getMessage());
                if (!processOutput.isBlank()) {
                    System.err.println("AI process output before failure: " + processOutput);
                }
                process.destroyForcibly();
                return new ArrayList<>();
            }

            boolean finished = process.waitFor(PYTHON_TIMEOUT_SECONDS, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                System.err.println("AI process timed out after " + PYTHON_TIMEOUT_SECONDS + " seconds.");
                return new ArrayList<>();
            }

            String output = readProcessOutput(process);
            int exitCode = process.exitValue();
            if (exitCode != 0) {
                System.err.println("Python script exited with code " + exitCode);
                System.err.println("Output: " + output);
                return new ArrayList<>();
            }

            if (output == null || output.isBlank()) {
                System.err.println("Python script returned empty output.");
                return new ArrayList<>();
            }

            int jsonStart = output.indexOf('[');
            if (jsonStart == -1) {
                jsonStart = output.indexOf('{');
            }
            if (jsonStart != -1) {
                output = output.substring(jsonStart);
            }

            // 4. Parse Results
            JsonNode rootNode = objectMapper.readTree(output);
            if (rootNode.has("error")) {
                System.err.println("AI Error: " + rootNode.get("error").asText());
                return new ArrayList<>();
            }

            return objectMapper.convertValue(rootNode, List.class);

        } catch (Exception e) {
            System.err.println("Failed to get AI recommendations: " + e.getMessage());
            e.printStackTrace();
            return new ArrayList<>();
        }
    }

    private String resolveScriptPath() {
        Path[] candidates = new Path[] {
            Paths.get("src", "main", "resources", "scripts", "recommendation_engine.py"),
            Paths.get("PrismApplication", "src", "main", "resources", "scripts", "recommendation_engine.py")
        };
        for (Path candidate : candidates) {
            Path absolute = candidate.toAbsolutePath().normalize();
            if (Files.exists(absolute)) {
                return absolute.toString();
            }
        }
        return null;
    }

    private String readProcessOutput(Process process) {
        try (InputStream is = process.getInputStream()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "";
        }
    }
}
