package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassResponseDto;

import java.util.List;

public interface ITeacherCourseClassService {

    List<TeacherCourseClassResponseDto> getAll();

    TeacherCourseClassResponseDto getById(Long id);

    List<TeacherCourseClassResponseDto> getByTeacher(Long teacherId);

    List<TeacherCourseClassResponseDto> getByCourse(Long courseId);

    List<TeacherCourseClassResponseDto> getByClass(Long classId);

    List<TeacherCourseClassResponseDto> getByStudent(Long studentId);

    TeacherCourseClassResponseDto create(TeacherCourseClassRequestDto dto);

    void delete(Long id);
}
