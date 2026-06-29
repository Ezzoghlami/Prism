package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeResponseDto;
import tn.esprit.projet_pi.Entities.Learning.ContentNode;
import tn.esprit.projet_pi.Entities.Learning.NodeType;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Repositories.LearningRepositories.ContentNodeRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IContentNodeService;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ContentNodeServiceImpl implements IContentNodeService {

    private final ContentNodeRepository contentNodeRepository;
    private final TeacherCourseClassLearningRepository teacherCourseClassRepository;
    private final ApplicationUploadPaths uploadPaths;
    private final ObjectMapper objectMapper;

    // ──────────────────────────────── Mapping ────────────────────────────────

    private ContentNodeResponseDto toDto(ContentNode node) {
        List<ContentNodeResponseDto> childDtos = node.getChildren() != null
                ? node.getChildren().stream().map(this::toDto).collect(Collectors.toList())
                : List.of();

        return ContentNodeResponseDto.builder()
                .id(node.getId())
                .title(node.getTitle())
                .data(node.getData())
                .nodeType(node.getNodeType())
                .parentId(node.getParent() != null ? node.getParent().getId() : null)
                .courseModelId(node.getCourseModel() != null ? node.getCourseModel().getId() : null)
                .children(childDtos)
                .build();
    }

    // ──────────────────────────────── CRUD ────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> getAll() {
        return contentNodeRepository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ContentNodeResponseDto getById(Long id) {
        ContentNode node = contentNodeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ContentNode not found: " + id));
        return toDtoWithoutChildren(node);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> getByCourseModel(Long courseModelId) {
        return contentNodeRepository.findByCourseModelId(courseModelId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> getRootNodesByCourseModel(Long courseModelId) {
        return contentNodeRepository.findRootNodesByCourseModelId(courseModelId).stream()
                .map(this::toDtoWithoutChildren).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> getVisiblePdfResourcesByCourseModel(Long courseModelId) {
        teacherCourseClassRepository.findById(courseModelId)
                .orElseThrow(() -> new RuntimeException("Course session not found: " + courseModelId));

        return contentNodeRepository.findByCourseModelId(courseModelId).stream()
                .filter(node -> node.getNodeType() == NodeType.FILE_PDF)
                .filter(this::isNodeVisibleForStudents)
                .map(this::toDtoWithoutChildren)
                .collect(Collectors.toList());
    }

    private boolean isNodeVisibleForStudents(ContentNode node) {
        if (node.getData() == null || node.getData().isBlank()) {
            return true;
        }
        try {
            var json = objectMapper.readTree(node.getData());
            if (json.has("isVisible") && json.get("isVisible").isBoolean()) {
                return json.get("isVisible").asBoolean();
            }
        } catch (Exception ignored) {
            // legacy content without JSON metadata
        }
        return true;
    }

    private ContentNodeResponseDto toDtoWithoutChildren(ContentNode node) {
        return ContentNodeResponseDto.builder()
                .id(node.getId())
                .title(node.getTitle())
                .data(node.getData())
                .nodeType(node.getNodeType())
                .parentId(node.getParent() != null ? node.getParent().getId() : null)
                .courseModelId(node.getCourseModel() != null ? node.getCourseModel().getId() : null)
                .children(List.of())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> getChildren(Long parentId) {
        return contentNodeRepository.findByParentId(parentId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContentNodeResponseDto> search(String keyword) {
        return contentNodeRepository.searchByTitle(keyword).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ContentNodeResponseDto create(ContentNodeRequestDto dto) {
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw new RuntimeException("Title is required.");
        }
        if (dto.getCourseModelId() == null) {
            throw new RuntimeException("Course session (courseModelId) is required.");
        }

        ContentNode node = new ContentNode();
        node.setTitle(dto.getTitle().trim());
        node.setData(dto.getData());
        node.setNodeType(dto.getNodeType() != null ? dto.getNodeType() : NodeType.FILE_PDF);

        if (dto.getParentId() != null) {
            ContentNode parent = contentNodeRepository.findById(dto.getParentId())
                    .orElseThrow(() -> new RuntimeException("Parent node not found: " + dto.getParentId()));
            node.setParent(parent);
        }

        TeacherCourseClass courseModel = teacherCourseClassRepository.findById(dto.getCourseModelId())
                .orElseThrow(() -> new RuntimeException("Course session not found: " + dto.getCourseModelId()));
        node.setCourseModel(courseModel);

        return toDtoWithoutChildren(contentNodeRepository.save(node));
    }

    @Override
    @Transactional
    public ContentNodeResponseDto uploadPdf(Long courseModelId, String title, boolean visible, MultipartFile file) {
        if (courseModelId == null) {
            throw new RuntimeException("Course session (courseModelId) is required.");
        }
        if (title == null || title.isBlank()) {
            throw new RuntimeException("Title is required.");
        }
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("PDF file is required.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        String lowerName = originalName.toLowerCase();
        String contentType = file.getContentType();
        boolean isPdf = lowerName.endsWith(".pdf")
                || (contentType != null && contentType.equalsIgnoreCase("application/pdf"));
        if (!isPdf) {
            throw new RuntimeException("Only PDF files are allowed.");
        }

        TeacherCourseClass courseModel = teacherCourseClassRepository.findById(courseModelId)
                .orElseThrow(() -> new RuntimeException("Course session not found: " + courseModelId));

        try {
            Path sessionDir = uploadPaths.getLearningDirectory().resolve(String.valueOf(courseModelId));
            Files.createDirectories(sessionDir);

            String storedName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = sessionDir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String publicUrl = "/uploads/learning/" + courseModelId + "/" + storedName;

            Map<String, Object> dataMap = new LinkedHashMap<>();
            dataMap.put("url", publicUrl);
            dataMap.put("fileName", originalName);
            dataMap.put("isVisible", visible);
            dataMap.put("description", "Support de cours PDF");

            ContentNode node = new ContentNode();
            node.setTitle(title.trim());
            node.setNodeType(NodeType.FILE_PDF);
            node.setData(objectMapper.writeValueAsString(dataMap));
            node.setCourseModel(courseModel);

            return toDtoWithoutChildren(contentNodeRepository.save(node));
        } catch (IOException e) {
            throw new RuntimeException("Could not store PDF file: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    public ContentNodeResponseDto update(Long id, ContentNodeRequestDto dto) {
        ContentNode node = contentNodeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ContentNode not found: " + id));

        node.setTitle(dto.getTitle());
        node.setData(dto.getData());
        node.setNodeType(dto.getNodeType());

        if (dto.getParentId() != null) {
            ContentNode parent = contentNodeRepository.findById(dto.getParentId())
                    .orElseThrow(() -> new RuntimeException("Parent node not found: " + dto.getParentId()));
            node.setParent(parent);
        } else {
            node.setParent(null);
        }

        if (dto.getCourseModelId() != null) {
            TeacherCourseClass courseModel = teacherCourseClassRepository.findById(dto.getCourseModelId())
                    .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + dto.getCourseModelId()));
            node.setCourseModel(courseModel);
        }

        return toDto(contentNodeRepository.save(node));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        if (!contentNodeRepository.existsById(id)) {
            throw new RuntimeException("ContentNode not found: " + id);
        }
        contentNodeRepository.deleteByIdWithoutLoading(id);
    }

    @Override
    @Transactional
    public void deleteAllByCourseModel(Long courseModelId) {
        contentNodeRepository.deleteByCourseModelId(courseModelId);
    }
}
