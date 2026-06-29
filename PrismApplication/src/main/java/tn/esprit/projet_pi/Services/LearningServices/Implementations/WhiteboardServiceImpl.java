package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardResponseDto;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.Learning.Whiteboard;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.WhiteboardRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IWhiteboardService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WhiteboardServiceImpl implements IWhiteboardService {

    private final WhiteboardRepository whiteboardRepository;
    private final TeacherCourseClassLearningRepository teacherCourseClassRepository;

    // ──────────────────────────────── Mapping ────────────────────────────────

    private WhiteboardResponseDto toDto(Whiteboard wb) {
        return WhiteboardResponseDto.builder()
                .id(wb.getId())
                .title(wb.getTitle())
                .data(wb.getData())
                .visible(wb.isVisible())
                .courseMaterialId(wb.getCourseMaterial() != null ? wb.getCourseMaterial().getId() : null)
                .courseMaterialTitle(wb.getCourseMaterial() != null && wb.getCourseMaterial().getCourse() != null
                        ? wb.getCourseMaterial().getCourse().getName() : null)
                .build();
    }

    private Whiteboard toEntity(WhiteboardRequestDto dto) {
        TeacherCourseClass courseMaterial = dto.getCourseMaterialId() != null
                ? teacherCourseClassRepository.findById(dto.getCourseMaterialId())
                        .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + dto.getCourseMaterialId()))
                : null;

        Whiteboard wb = new Whiteboard();
        wb.setTitle(dto.getTitle());
        wb.setData(dto.getData());
        wb.setVisible(dto.isVisible());
        wb.setCourseMaterial(courseMaterial);
        return wb;
    }

    // ──────────────────────────────── CRUD ────────────────────────────────

    @Override
    public List<WhiteboardResponseDto> getAll() {
        return whiteboardRepository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public WhiteboardResponseDto getById(Long id) {
        Whiteboard wb = whiteboardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Whiteboard not found: " + id));
        return toDto(wb);
    }

    @Override
    public List<WhiteboardResponseDto> getByCourseMaterial(Long courseMaterialId) {
        return whiteboardRepository.findByCourseMaterialId(courseMaterialId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<WhiteboardResponseDto> getVisibleByCourseMaterial(Long courseMaterialId) {
        return whiteboardRepository.findVisibleByCourseMaterialId(courseMaterialId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<WhiteboardResponseDto> search(String keyword) {
        return whiteboardRepository.searchByTitle(keyword).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public WhiteboardResponseDto create(WhiteboardRequestDto dto) {
        return toDto(whiteboardRepository.save(toEntity(dto)));
    }

    @Override
    public WhiteboardResponseDto update(Long id, WhiteboardRequestDto dto) {
        Whiteboard wb = whiteboardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Whiteboard not found: " + id));

        TeacherCourseClass courseMaterial = dto.getCourseMaterialId() != null
                ? teacherCourseClassRepository.findById(dto.getCourseMaterialId())
                        .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + dto.getCourseMaterialId()))
                : null;

        wb.setTitle(dto.getTitle());
        wb.setData(dto.getData());
        wb.setVisible(dto.isVisible());
        wb.setCourseMaterial(courseMaterial);

        return toDto(whiteboardRepository.save(wb));
    }

    @Override
    public WhiteboardResponseDto toggleVisibility(Long id) {
        Whiteboard wb = whiteboardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Whiteboard not found: " + id));
        wb.setVisible(!wb.isVisible());
        return toDto(whiteboardRepository.save(wb));
    }

    @Override
    public void delete(Long id) {
        whiteboardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Whiteboard not found: " + id));
        whiteboardRepository.deleteById(id);
    }

    @Override
    public void deleteAllByCourseMaterial(Long courseMaterialId) {
        whiteboardRepository.deleteByCourseMaterialId(courseMaterialId);
    }
}
