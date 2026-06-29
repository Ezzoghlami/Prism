package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementResponseDto;
import tn.esprit.projet_pi.Entities.Learning.Announcement;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Repositories.LearningRepositories.AnnouncementRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IAnnouncementService;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnnouncementServiceImpl implements IAnnouncementService {

    private final AnnouncementRepository announcementRepository;
    private final TeacherCourseClassLearningRepository teacherCourseClassRepository;

    // ──────────────────────────────── Mapping ────────────────────────────────

    private AnnouncementResponseDto toDto(Announcement a) {
        return AnnouncementResponseDto.builder()
                .id(a.getId())
                .title(a.getTitle())
                .content(a.getContent())
                .date(a.getDate())
                .courseMaterialId(a.getCourseMaterial() != null ? a.getCourseMaterial().getId() : null)
                .build();
    }

    private Announcement toEntity(AnnouncementRequestDto dto) {
        TeacherCourseClass courseMaterial = dto.getCourseMaterialId() != null
                ? teacherCourseClassRepository.findById(dto.getCourseMaterialId())
                        .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + dto.getCourseMaterialId()))
                : null;

        Announcement a = new Announcement();
        a.setTitle(dto.getTitle());
        a.setContent(dto.getContent());
        a.setDate(dto.getDate() != null ? dto.getDate() : LocalDate.now());
        a.setCourseMaterial(courseMaterial);
        return a;
    }

    // ──────────────────────────────── CRUD ────────────────────────────────

    @Override
    public List<AnnouncementResponseDto> getAll() {
        return announcementRepository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public AnnouncementResponseDto getById(Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Announcement not found: " + id));
        return toDto(a);
    }

    @Override
    public List<AnnouncementResponseDto> getByCourseMaterial(Long courseMaterialId) {
        return announcementRepository.findByCourseMaterialId(courseMaterialId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<AnnouncementResponseDto> getByCourseMaterialSortedByDate(Long courseMaterialId) {
        return announcementRepository.findByCourseMaterialIdOrderByDateDesc(courseMaterialId).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<AnnouncementResponseDto> getByDateRange(LocalDate from, LocalDate to) {
        return announcementRepository.findByDateBetween(from, to).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<AnnouncementResponseDto> getRecentByCourseMaterial(Long courseMaterialId, LocalDate from) {
        return announcementRepository.findRecentByCourseModel(courseMaterialId, from).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<AnnouncementResponseDto> search(String keyword) {
        return announcementRepository.searchByTitle(keyword).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public AnnouncementResponseDto create(AnnouncementRequestDto dto) {
        return toDto(announcementRepository.save(toEntity(dto)));
    }

    @Override
    public AnnouncementResponseDto update(Long id, AnnouncementRequestDto dto) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Announcement not found: " + id));

        TeacherCourseClass courseMaterial = dto.getCourseMaterialId() != null
                ? teacherCourseClassRepository.findById(dto.getCourseMaterialId())
                        .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + dto.getCourseMaterialId()))
                : null;

        a.setTitle(dto.getTitle());
        a.setContent(dto.getContent());
        a.setDate(dto.getDate() != null ? dto.getDate() : a.getDate());
        a.setCourseMaterial(courseMaterial);

        return toDto(announcementRepository.save(a));
    }

    @Override
    public void delete(Long id) {
        announcementRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Announcement not found: " + id));
        announcementRepository.deleteById(id);
    }

    @Override
    public void deleteAllByCourseMaterial(Long courseMaterialId) {
        announcementRepository.deleteByCourseMaterialId(courseMaterialId);
    }
}
