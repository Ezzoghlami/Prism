package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.LearningDto.CourseAssignmentDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseWithAssignmentRequestDto;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseService;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseServiceImpl implements ICourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final EstablishmentRepository establishmentRepository;
    private final TeacherCourseClassLearningRepository teacherCourseClassRepository;
    private final UserRepository userRepository;
    private final SchoolClassRepository schoolClassRepository;
    private final TimetableSlotRepository timetableSlotRepository;

    // ──────────────────────────────── Mapping ────────────────────────────────

    private Set<Long> getTeacherClassIds(Long teacherId) {
        return timetableSlotRepository.findByTeacherId(teacherId).stream()
                .map(TimetableSlot::getTimetable)
                .filter(Objects::nonNull)
                .map(t -> t.getSchoolClass())
                .filter(Objects::nonNull)
                .map(SchoolClass::getId)
                .collect(Collectors.toSet());
    }

    private void validateTeacherClassAssignments(Long teacherId, List<Long> classIds) {
        Set<Long> allowedClassIds = getTeacherClassIds(teacherId);
        if (allowedClassIds.isEmpty()) {
            throw new RuntimeException("You have no classes assigned in the timetable. Cannot assign courses.");
        }
        for (Long classId : classIds) {
            if (!allowedClassIds.contains(classId)) {
                SchoolClass sc = schoolClassRepository.findById(classId).orElse(null);
                String classLabel = sc != null ? sc.getName() : String.valueOf(classId);
                throw new RuntimeException("You are not assigned to teach class: " + classLabel);
            }
        }
    }

    private List<CourseAssignmentDto> loadAssignments(Long courseId) {
        return teacherCourseClassRepository.findByCourseId(courseId).stream()
                .map(tcc -> CourseAssignmentDto.builder()
                        .sessionId(tcc.getId())
                        .teacherId(tcc.getTeacher() != null ? tcc.getTeacher().getId() : null)
                        .teacherName(tcc.getTeacher() != null
                                ? tcc.getTeacher().getPrenom() + " " + tcc.getTeacher().getNom() : null)
                        .classId(tcc.getSchoolClass() != null ? tcc.getSchoolClass().getId() : null)
                        .className(tcc.getSchoolClass() != null ? tcc.getSchoolClass().getName() : null)
                        .build())
                .collect(Collectors.toList());
    }

    private CourseResponseDto toDto(Course c) {
        return CourseResponseDto.builder()
                .id(c.getId())
                .courseId(c.getCourseId())
                .name(c.getName())
                .code(c.getCode())
                .description(c.getDescription())
                .metadata(c.getMetadata())
                .coefficient(c.getCoefficient())
                .semester(c.getSemester())
                .departmentId(c.getDepartment() != null ? c.getDepartment().getId() : null)
                .departmentName(c.getDepartment() != null ? c.getDepartment().getName() : null)
                .establishmentId(c.getEstablishment() != null ? c.getEstablishment().getId() : null)
                .establishmentName(c.getEstablishment() != null ? c.getEstablishment().getName() : null)
                .assignments(loadAssignments(c.getId()))
                .build();
    }

    private void normalizeCourseRequest(CourseRequestDto dto) {
        if (dto.getCourseId() == null || dto.getCourseId().isBlank()) {
            dto.setCourseId(dto.getCode() != null && !dto.getCode().isBlank()
                    ? dto.getCode()
                    : dto.getName());
        }
        if (dto.getMetadata() == null || dto.getMetadata().isBlank()) {
            dto.setMetadata("{}");
        }
        if (dto.getEstablishmentId() == null && dto.getDepartmentId() != null) {
            departmentRepository.findById(dto.getDepartmentId()).ifPresent(dept -> {
                if (dept.getEstablishment() != null) {
                    dto.setEstablishmentId(dept.getEstablishment().getId());
                }
            });
        }
    }

    private Course toEntity(CourseRequestDto dto) {
        normalizeCourseRequest(dto);

        Department dept = dto.getDepartmentId() != null
                ? departmentRepository.findById(dto.getDepartmentId())
                        .orElseThrow(() -> new RuntimeException("Department not found: " + dto.getDepartmentId()))
                : null;

        Establishment est = dto.getEstablishmentId() != null
                ? establishmentRepository.findById(dto.getEstablishmentId())
                        .orElseThrow(() -> new RuntimeException("Establishment not found: " + dto.getEstablishmentId()))
                : null;

        if (est == null && dept != null && dept.getEstablishment() != null) {
            est = dept.getEstablishment();
        }

        return Course.builder()
                .courseId(dto.getCourseId())
                .name(dto.getName())
                .code(dto.getCode())
                .description(dto.getDescription())
                .metadata(dto.getMetadata())
                .coefficient(dto.getCoefficient())
                .semester(dto.getSemester())
                .department(dept)
                .establishment(est)
                .build();
    }

    private CourseRequestDto toCourseRequest(CourseWithAssignmentRequestDto dto) {
        CourseRequestDto request = CourseRequestDto.builder()
                .courseId(dto.getCourseId())
                .name(dto.getName())
                .code(dto.getCode())
                .description(dto.getDescription())
                .metadata(dto.getMetadata())
                .coefficient(dto.getCoefficient())
                .semester(dto.getSemester())
                .departmentId(dto.getDepartmentId())
                .establishmentId(dto.getEstablishmentId())
                .build();
        normalizeCourseRequest(request);
        return request;
    }

    private void syncAssignments(Course course, Long teacherId, List<Long> classIds) {
        if (teacherId == null) {
            throw new RuntimeException("Teacher is required to assign a course to classes.");
        }
        if (classIds == null || classIds.isEmpty()) {
            throw new RuntimeException("At least one class must be selected.");
        }

        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher (User) not found: " + teacherId));

        validateTeacherClassAssignments(teacherId, classIds);

        Set<Long> desiredClassIds = new HashSet<>(classIds);
        List<TeacherCourseClass> existing = teacherCourseClassRepository.findByCourseId(course.getId());

        for (TeacherCourseClass tcc : existing) {
            Long classId = tcc.getSchoolClass() != null ? tcc.getSchoolClass().getId() : null;
            if (classId == null || !desiredClassIds.contains(classId)
                    || (tcc.getTeacher() != null && !tcc.getTeacher().getId().equals(teacherId))) {
                teacherCourseClassRepository.delete(tcc);
            } else {
                desiredClassIds.remove(classId);
            }
        }

        for (Long classId : desiredClassIds) {
            if (teacherCourseClassRepository.existsByTeacherIdAndCourseIdAndClassId(
                    teacherId, course.getId(), classId)) {
                continue;
            }
            SchoolClass schoolClass = schoolClassRepository.findById(classId)
                    .orElseThrow(() -> new RuntimeException("SchoolClass not found: " + classId));

            TeacherCourseClass tcc = TeacherCourseClass.builder()
                    .teacher(teacher)
                    .course(course)
                    .schoolClass(schoolClass)
                    .build();
            teacherCourseClassRepository.save(tcc);
        }
    }

    // ──────────────────────────────── CRUD ────────────────────────────────

    @Override
    public List<CourseResponseDto> getAll() {
        return courseRepository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public CourseResponseDto getById(Long id) {
        Course c = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Course not found: " + id));
        return toDto(c);
    }

    @Override
    public CourseResponseDto getByCode(String code) {
        Course c = courseRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Course not found with code: " + code));
        return toDto(c);
    }

    @Override
    public List<CourseResponseDto> getByDepartment(Long departmentId) {
        return courseRepository.findByDepartmentId(departmentId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<CourseResponseDto> getByEstablishment(Long establishmentId) {
        return courseRepository.findByEstablishmentId(establishmentId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<CourseResponseDto> getByClass(Long classId) {
        return teacherCourseClassRepository.findByClassId(classId).stream()
                .map(TeacherCourseClass::getCourse)
                .filter(course -> course != null)
                .distinct()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<CourseResponseDto> getBySemester(Integer semester) {
        return courseRepository.findBySemester(semester).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<CourseResponseDto> search(String keyword) {
        return courseRepository.findByNameContainingIgnoreCase(keyword).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public CourseResponseDto create(CourseRequestDto dto) {
        if (courseRepository.findByCode(dto.getCode()).isPresent()) {
            throw new RuntimeException("Course with code '" + dto.getCode() + "' already exists.");
        }
        return toDto(courseRepository.save(toEntity(dto)));
    }

    @Override
    @Transactional
    public CourseResponseDto createWithAssignment(CourseWithAssignmentRequestDto dto) {
        CourseResponseDto created = create(toCourseRequest(dto));
        Course course = courseRepository.findById(created.getId())
                .orElseThrow(() -> new RuntimeException("Course not found after creation."));
        syncAssignments(course, dto.getTeacherId(), dto.getClassIds() != null ? dto.getClassIds() : new ArrayList<>());
        return toDto(course);
    }

    @Override
    public CourseResponseDto update(Long id, CourseRequestDto dto) {
        normalizeCourseRequest(dto);

        Course existing = courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Course not found: " + id));

        if (!existing.getCode().equals(dto.getCode()) && courseRepository.findByCode(dto.getCode()).isPresent()) {
            throw new RuntimeException("Course with code '" + dto.getCode() + "' already exists.");
        }

        Department dept = dto.getDepartmentId() != null
                ? departmentRepository.findById(dto.getDepartmentId()).orElse(null) : null;
        Establishment est = dto.getEstablishmentId() != null
                ? establishmentRepository.findById(dto.getEstablishmentId()).orElse(null) : null;
        if (est == null && dept != null && dept.getEstablishment() != null) {
            est = dept.getEstablishment();
        }

        existing.setCourseId(dto.getCourseId());
        existing.setName(dto.getName());
        existing.setCode(dto.getCode());
        existing.setDescription(dto.getDescription());
        existing.setMetadata(dto.getMetadata());
        existing.setCoefficient(dto.getCoefficient());
        existing.setSemester(dto.getSemester());
        existing.setDepartment(dept);
        existing.setEstablishment(est);

        return toDto(courseRepository.save(existing));
    }

    @Override
    @Transactional
    public CourseResponseDto updateWithAssignment(Long id, CourseWithAssignmentRequestDto dto) {
        CourseResponseDto updated = update(id, toCourseRequest(dto));
        Course course = courseRepository.findById(updated.getId())
                .orElseThrow(() -> new RuntimeException("Course not found: " + id));
        syncAssignments(course, dto.getTeacherId(), dto.getClassIds() != null ? dto.getClassIds() : new ArrayList<>());
        return toDto(course);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        courseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Course not found: " + id));
        teacherCourseClassRepository.findByCourseId(id).forEach(teacherCourseClassRepository::delete);
        courseRepository.deleteById(id);
    }
}
