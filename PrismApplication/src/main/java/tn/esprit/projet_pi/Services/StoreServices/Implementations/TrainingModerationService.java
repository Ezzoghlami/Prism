package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import tn.esprit.projet_pi.DTO.StoreDto.training.TrainingProposalRequest;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class TrainingModerationService {

    private static final Logger log = LoggerFactory.getLogger(TrainingModerationService.class);

    private final ObjectMapper objectMapper;
    private final ApplicationUploadPaths uploadPaths;
    private final String pythonCommand;
    private final String scriptPath;
    private final double threshold;
    private final long timeoutMs;
    private final String textModel;
    private final String imageModel;
    private final double textWeight;
    private final double imageWeight;
    private final boolean enableHf;
    private final String failPolicy;

    public TrainingModerationService(
            ObjectMapper objectMapper,
            ApplicationUploadPaths uploadPaths,
            @Value("${store.moderation.python.command:py}") String pythonCommand,
            @Value("${store.moderation.script.path:scripts/training_moderation.py}") String scriptPath,
            @Value("${store.moderation.threshold:0.65}") double threshold,
            @Value("${store.moderation.timeout-ms:12000}") long timeoutMs,
            @Value("${store.moderation.text-model:unitary/toxic-bert}") String textModel,
            @Value("${store.moderation.image-model:Falconsai/nsfw_image_detection}") String imageModel,
            @Value("${store.moderation.text-weight:0.55}") double textWeight,
            @Value("${store.moderation.image-weight:0.45}") double imageWeight,
            @Value("${store.moderation.enable-hf:true}") boolean enableHf,
            @Value("${store.moderation.fail-policy:pending_review}") String failPolicy
    ) {
        this.objectMapper = objectMapper;
        this.uploadPaths = uploadPaths;
        this.pythonCommand = pythonCommand;
        this.scriptPath = scriptPath;
        this.threshold = threshold;
        this.timeoutMs = timeoutMs;
        this.textModel = textModel;
        this.imageModel = imageModel;
        this.textWeight = textWeight;
        this.imageWeight = imageWeight;
        this.enableHf = enableHf;
        this.failPolicy = failPolicy == null ? "pending_review" : failPolicy.trim().toLowerCase();
    }

    public ModerationResult moderate(TrainingProposalRequest request) {
        try {
            Path resolvedScript = resolveScriptPath();
            Path imagePath = resolveImagePath(request.imageName());
            String payload = objectMapper.writeValueAsString(new ModerationPayload(
                    trimOrEmpty(request.title()),
                    trimOrEmpty(request.description()),
                    imagePath == null ? "" : imagePath.toString(),
                    textModel,
                    imageModel,
                    textWeight,
                    imageWeight,
                    enableHf
            ));

            ProcessBuilder pb = new ProcessBuilder(
                    pythonCommand,
                    resolvedScript.toString(),
                    payload
            );
            Process process = pb.start();
            boolean finished = process.waitFor(timeoutMs, TimeUnit.MILLISECONDS);
            if (!finished) {
                process.destroyForcibly();
                log.warn("Training moderation timeout after {} ms", timeoutMs);
                return moderationUnavailable("moderation_timeout");
            }
            String stdout = read(process.getInputStream());
            String stderr = read(process.getErrorStream());
            if (process.exitValue() != 0) {
                log.warn("Training moderation script failed (exit={}): {}", process.exitValue(), stderr);
                return moderationUnavailable("moderation_script_error");
            }
            if (stderr != null && !stderr.isBlank()) {
                log.info("Training moderation script stderr: {}", stderr);
            }

            JsonNode json = objectMapper.readTree(stdout);
            boolean safe = json.path("safe").asBoolean(false);
            double score = json.path("score").asDouble(0d);
            boolean reviewRequired = json.path("review_required").asBoolean(false);
            String mode = json.path("mode").asText("unknown");
            List<String> reasons = new ArrayList<>();
            JsonNode reasonsNode = json.path("reasons");
            if (reasonsNode.isArray()) {
                reasonsNode.forEach(node -> reasons.add(node.asText("")));
            }
            if (reviewRequired) {
                log.info("Training moderation decision=pending_review, mode={}, score={}, reasons={}", mode, score, reasons);
                return ModerationResult.pendingReview(score, reasons.isEmpty() ? List.of("moderation_review_required") : reasons, mode);
            }
            boolean flagged = !safe || score >= threshold;
            if (!flagged) {
                log.info("Training moderation decision=clean, mode={}, score={}, reasons={}", mode, score, reasons);
                return ModerationResult.clean(score, reasons, mode);
            }
            log.info("Training moderation decision=blocked, mode={}, score={}, reasons={}", mode, score, reasons);
            return ModerationResult.blocked(score, reasons.isEmpty() ? List.of("inappropriate_content") : reasons, mode);
        } catch (Exception e) {
            log.error("Training moderation execution failed: {}", e.getMessage(), e);
            return moderationUnavailable("moderation_unavailable");
        }
    }

    private Path resolveScriptPath() {
        Path configured = Paths.get(scriptPath);
        if (configured.isAbsolute()) {
            return configured.normalize();
        }
        Path projectRoot = Paths.get("").toAbsolutePath().normalize();
        return projectRoot.resolve(configured).normalize();
    }

    private Path resolveImagePath(String imageName) {
        if (!StringUtils.hasText(imageName)) {
            return null;
        }
        String clean = imageName.trim().replace("\\", "/");
        if (clean.startsWith("products/")) {
            clean = clean.substring("products/".length());
        }
        return uploadPaths.getProductsDirectory().resolve(clean).normalize();
    }

    private static String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private static String read(java.io.InputStream stream) {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                if (!sb.isEmpty()) {
                    sb.append('\n');
                }
                sb.append(line);
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private record ModerationPayload(
            String title,
            String description,
            String imagePath,
            String textModel,
            String imageModel,
            double textWeight,
            double imageWeight,
            boolean enableHf
    ) {}

    public record ModerationResult(ModerationDecision decision, double score, List<String> reasons, String source) {
        static ModerationResult blocked(double score, List<String> reasons, String source) {
            return new ModerationResult(ModerationDecision.BLOCKED, score, reasons, source == null ? "python" : source);
        }

        static ModerationResult pendingReview(double score, List<String> reasons, String source) {
            return new ModerationResult(ModerationDecision.PENDING_REVIEW, score, reasons, source == null ? "python" : source);
        }

        static ModerationResult clean(double score, List<String> reasons, String source) {
            return new ModerationResult(ModerationDecision.CLEAN, score, reasons, source == null ? "python" : source);
        }

        public boolean blocked() {
            return decision == ModerationDecision.BLOCKED;
        }

        public boolean pendingReview() {
            return decision == ModerationDecision.PENDING_REVIEW;
        }
    }

    public enum ModerationDecision {
        BLOCKED,
        PENDING_REVIEW,
        CLEAN
    }

    private ModerationResult moderationUnavailable(String source) {
        if ("reject".equalsIgnoreCase(failPolicy) || "fail_closed_reject".equalsIgnoreCase(failPolicy)) {
            return ModerationResult.blocked(0d, List.of(source), source);
        }
        return ModerationResult.pendingReview(0d, List.of(source), source);
    }
}
