package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeResponseDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IContentNodeService;

import java.util.List;

@RestController
@RequestMapping("/api/learning/content-nodes")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ContentNodeController {

    private static final Logger log = LoggerFactory.getLogger(ContentNodeController.class);
    private final IContentNodeService contentNodeService;

    // ─────────────────────────── GET ───────────────────────────

    @GetMapping
    public ResponseEntity<List<ContentNodeResponseDto>> getAll() {
        return ResponseEntity.ok(contentNodeService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ContentNodeResponseDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(contentNodeService.getById(id));
    }

    @GetMapping("/by-course-model/{courseModelId}")
    public ResponseEntity<List<ContentNodeResponseDto>> getByCourseModel(@PathVariable Long courseModelId) {
        return ResponseEntity.ok(contentNodeService.getByCourseModel(courseModelId));
    }

    @GetMapping("/roots/by-course-model/{courseModelId}")
    public ResponseEntity<List<ContentNodeResponseDto>> getRoots(@PathVariable Long courseModelId) {
        return ResponseEntity.ok(contentNodeService.getRootNodesByCourseModel(courseModelId));
    }

    @GetMapping("/visible-pdfs/by-course-model/{courseModelId}")
    public ResponseEntity<List<ContentNodeResponseDto>> getVisiblePdfs(@PathVariable Long courseModelId) {
        return ResponseEntity.ok(contentNodeService.getVisiblePdfResourcesByCourseModel(courseModelId));
    }

    @GetMapping("/children/{parentId}")
    public ResponseEntity<List<ContentNodeResponseDto>> getChildren(@PathVariable Long parentId) {
        return ResponseEntity.ok(contentNodeService.getChildren(parentId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<ContentNodeResponseDto>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(contentNodeService.search(keyword));
    }

    // ─────────────────────────── POST ───────────────────────────

    @PostMapping
    public ResponseEntity<?> create(@RequestBody ContentNodeRequestDto dto) {
        try {
            log.info("Creating ContentNode: title={}, nodeType={}, courseModelId={}, parentId={}",
                    dto.getTitle(), dto.getNodeType(), dto.getCourseModelId(), dto.getParentId());
            return ResponseEntity.ok(contentNodeService.create(dto));
        } catch (RuntimeException e) {
            log.error("Failed to create ContentNode: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping(value = "/upload-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam("title") String title,
            @RequestParam("courseModelId") Long courseModelId,
            @RequestParam(value = "isVisible", defaultValue = "true") boolean isVisible) {
        try {
            log.info("Uploading PDF: title={}, courseModelId={}, size={}", title, courseModelId, file.getSize());
            return ResponseEntity.ok(contentNodeService.uploadPdf(courseModelId, title, isVisible, file));
        } catch (RuntimeException e) {
            log.error("Failed to upload PDF: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── PUT ───────────────────────────

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody ContentNodeRequestDto dto) {
        try {
            return ResponseEntity.ok(contentNodeService.update(id, dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── DELETE ───────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        contentNodeService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/by-course-model/{courseModelId}")
    public ResponseEntity<Void> deleteAllByCourseModel(@PathVariable Long courseModelId) {
        contentNodeService.deleteAllByCourseModel(courseModelId);
        return ResponseEntity.noContent().build();
    }
}
