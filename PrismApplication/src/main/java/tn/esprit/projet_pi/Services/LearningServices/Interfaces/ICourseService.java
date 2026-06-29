package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.CourseRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseWithAssignmentRequestDto;

import java.util.List;

public interface ICourseService {

    List<CourseResponseDto> getAll();

    CourseResponseDto getById(Long id);

    CourseResponseDto getByCode(String code);

    List<CourseResponseDto> getByDepartment(Long departmentId);

    List<CourseResponseDto> getByEstablishment(Long establishmentId);

    List<CourseResponseDto> getByClass(Long classId);

    List<CourseResponseDto> getBySemester(Integer semester);

    List<CourseResponseDto> search(String keyword);

    CourseResponseDto create(CourseRequestDto dto);

    CourseResponseDto createWithAssignment(CourseWithAssignmentRequestDto dto);

    CourseResponseDto update(Long id, CourseRequestDto dto);

    CourseResponseDto updateWithAssignment(Long id, CourseWithAssignmentRequestDto dto);

    void delete(Long id);
}
