package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.Learning.Whiteboard;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.WhiteboardRepository;
import tn.esprit.projet_pi.Services.LearningServices.Implementations.WhiteboardTokenStore;

import java.util.Map;
import java.util.Optional;

/**
 * External whiteboard API — accessed via short-lived tokens (24h).
 * These endpoints are intended for external systems (e.g. the Excalidraw service).
 *
 * NOTE: Make sure these routes are added to Spring Security's permitAll() list:
 *   /api/learning/whiteboards/external/**
 */
@RestController
@RequestMapping("/api/learning/whiteboards/external")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class WhiteboardExternalController {

    private final WhiteboardRepository whiteboardRepository;
    private final TeacherCourseClassLearningRepository sessionRepository;
    private final WhiteboardTokenStore tokenStore;

    // ──────────────────────────────────────────────────────────────
    // POST /init/{sessionId}
    // Creates a blank whiteboard for a session and returns a token.
    // ──────────────────────────────────────────────────────────────

    @PostMapping("/init/{sessionId}")
    public ResponseEntity<?> init(@PathVariable Long sessionId) {
        TeacherCourseClass session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found: " + sessionId));

        Whiteboard wb = new Whiteboard();
        wb.setTitle("");
        wb.setData(null);
        wb.setVisible(false);
        wb.setCourseMaterial(session);
        wb = whiteboardRepository.save(wb);

        String token = tokenStore.issue(wb.getId());

        return ResponseEntity.ok(Map.of(
                "whiteboardId", wb.getId(),
                "token", token,
                "expiresIn", "24h"
        ));
    }

    // ──────────────────────────────────────────────────────────────
    // GET /{id}/issue
    // Issues (or re-issues) a 24h token for an existing whiteboard.
    // ──────────────────────────────────────────────────────────────

    @GetMapping("/{id}/issue")
    public ResponseEntity<?> issueToken(@PathVariable Long id) {
        if (!whiteboardRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        String token = tokenStore.issue(id);
        return ResponseEntity.ok(Map.of(
                "whiteboardId", id,
                "token", token,
                "expiresIn", "24h"
        ));
    }

    // ──────────────────────────────────────────────────────────────
    // GET /{token}
    // Fetch the whiteboard content using a valid token.
    // ──────────────────────────────────────────────────────────────

    @GetMapping("/{token}")
    public ResponseEntity<?> getContent(@PathVariable String token) {
        Optional<Long> whiteboardId = tokenStore.resolve(token);
        if (whiteboardId.isEmpty()) {
            return ResponseEntity.status(401).body("Token invalid or expired.");
        }

        Whiteboard wb = whiteboardRepository.findById(whiteboardId.get())
                .orElse(null);
        if (wb == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(Map.of(
                "whiteboardId", wb.getId(),
                "title", wb.getTitle() != null ? wb.getTitle() : "",
                "data", wb.getData() != null ? wb.getData() : ""
        ));
    }

    // ──────────────────────────────────────────────────────────────
    // PUT /{token}
    // Push new JSON content into the whiteboard data field.
    // Body: { "data": "{...excalidraw json...}" }
    // ──────────────────────────────────────────────────────────────

    @PutMapping("/{token}")
    public ResponseEntity<?> updateContent(
            @PathVariable String token,
            @RequestBody Map<String, String> body) {

        Optional<Long> whiteboardId = tokenStore.resolve(token);
        if (whiteboardId.isEmpty()) {
            return ResponseEntity.status(401).body("Token invalid or expired.");
        }

        Whiteboard wb = whiteboardRepository.findById(whiteboardId.get())
                .orElse(null);
        if (wb == null) {
            return ResponseEntity.notFound().build();
        }

        String newData = body.get("data");
        if (newData == null) {
            return ResponseEntity.badRequest().body("Missing 'data' field in request body.");
        }

        // Optionally update title too if provided
        if (body.containsKey("title")) {
            wb.setTitle(body.get("title"));
        }

        wb.setData(newData);
        whiteboardRepository.save(wb);

        return ResponseEntity.ok(Map.of(
                "whiteboardId", wb.getId(),
                "message", "Whiteboard updated successfully."
        ));
    }
}
