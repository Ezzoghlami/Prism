package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassResponseDto;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ITeacherCourseClassService;

import tn.esprit.projet_pi.Repositories.mohamedRepository.TeacherCourseRepository;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherCourse;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TeacherCourseClassServiceImpl implements ITeacherCourseClassService {

    private final TeacherCourseClassLearningRepository repository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final SchoolClassRepository schoolClassRepository;
    private final TeacherCourseRepository teacherCourseRepository;

    // ──────────────────────────────── Mapping ────────────────────────────────

    private TeacherCourseClassResponseDto toDto(TeacherCourseClass tcc) {
        List<String> teacherSubjects = null;
        List<Long> teacherSubjectIds = null;
        String teacherEmail = null;
        String teacherPhoto = null;
        String teacherPhone = null;

        if (tcc.getTeacher() != null) {
            User t = tcc.getTeacher();
            teacherEmail = t.getEmail();
            teacherPhoto = t.getPhoto();
            teacherPhone = t.getPhoneNumber();

            List<TeacherCourse> list = teacherCourseRepository.findByTeacherId(t.getId());
            if (list != null) {
                teacherSubjects = list.stream()
                        .filter(tc -> tc.getCourse() != null)
                        .map(tc -> tc.getCourse().getName())
                        .distinct()
                        .collect(Collectors.toList());
                teacherSubjectIds = list.stream()
                        .filter(tc -> tc.getCourse() != null)
                        .map(tc -> tc.getCourse().getId())
                        .distinct()
                        .collect(Collectors.toList());
            }
        }

        return TeacherCourseClassResponseDto.builder()
                .id(tcc.getId())
                .teacherId(tcc.getTeacher() != null ? tcc.getTeacher().getId() : null)
                .teacherName(tcc.getTeacher() != null
                        ? tcc.getTeacher().getPrenom() + " " + tcc.getTeacher().getNom() : null)
                .teacherEmail(teacherEmail)
                .teacherPhoto(teacherPhoto)
                .teacherPhone(teacherPhone)
                .teacherSubjects(teacherSubjects)
                .teacherSubjectIds(teacherSubjectIds)
                .courseId(tcc.getCourse() != null ? tcc.getCourse().getId() : null)
                .courseName(tcc.getCourse() != null ? tcc.getCourse().getName() : null)
                .courseCode(tcc.getCourse() != null ? tcc.getCourse().getCode() : null)
                .classId(tcc.getSchoolClass() != null ? tcc.getSchoolClass().getId() : null)
                .className(tcc.getSchoolClass() != null ? tcc.getSchoolClass().getName() : null)
                .build();
    }

    // ──────────────────────────────── CRUD ────────────────────────────────

    @Override
    public List<TeacherCourseClassResponseDto> getAll() {
        return repository.findAll().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public TeacherCourseClassResponseDto getById(Long id) {
        TeacherCourseClass tcc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + id));
        return toDto(tcc);
    }

    @Override
    public List<TeacherCourseClassResponseDto> getByTeacher(Long teacherId) {
        return repository.findByTeacherId(teacherId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<TeacherCourseClassResponseDto> getByCourse(Long courseId) {
        return repository.findByCourseId(courseId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<TeacherCourseClassResponseDto> getByClass(Long classId) {
        return repository.findByClassId(classId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public List<TeacherCourseClassResponseDto> getByStudent(Long studentId) {
        return repository.findByStudentId(studentId).stream().map(this::toDto).collect(Collectors.toList());
    }

    @Override
    public TeacherCourseClassResponseDto create(TeacherCourseClassRequestDto dto) {
        if (repository.existsByTeacherIdAndCourseIdAndClassId(dto.getTeacherId(), dto.getCourseId(), dto.getClassId())) {
            throw new RuntimeException("Assignment teacher/course/class already exists.");
        }

        User teacher = userRepository.findById(dto.getTeacherId())
                .orElseThrow(() -> new RuntimeException("Teacher (User) not found: " + dto.getTeacherId()));
        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new RuntimeException("Course not found: " + dto.getCourseId()));
        SchoolClass schoolClass = schoolClassRepository.findById(dto.getClassId())
                .orElseThrow(() -> new RuntimeException("SchoolClass not found: " + dto.getClassId()));

        TeacherCourseClass tcc = TeacherCourseClass.builder()
                .teacher(teacher)
                .course(course)
                .schoolClass(schoolClass)
                .build();

        return toDto(repository.save(tcc));
    }

    @Override
    public void delete(Long id) {
        repository.findById(id)
                .orElseThrow(() -> new RuntimeException("TeacherCourseClass not found: " + id));
        repository.deleteById(id);
    }
}
