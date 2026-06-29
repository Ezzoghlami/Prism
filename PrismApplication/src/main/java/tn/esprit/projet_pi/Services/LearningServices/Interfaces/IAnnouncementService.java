package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementResponseDto;

import java.time.LocalDate;
import java.util.List;

public interface IAnnouncementService {

    List<AnnouncementResponseDto> getAll();

    AnnouncementResponseDto getById(Long id);

    List<AnnouncementResponseDto> getByCourseMaterial(Long courseMaterialId);

    List<AnnouncementResponseDto> getByCourseMaterialSortedByDate(Long courseMaterialId);

    List<AnnouncementResponseDto> getByDateRange(LocalDate from, LocalDate to);

    List<AnnouncementResponseDto> getRecentByCourseMaterial(Long courseMaterialId, LocalDate from);

    List<AnnouncementResponseDto> search(String keyword);

    AnnouncementResponseDto create(AnnouncementRequestDto dto);

    AnnouncementResponseDto update(Long id, AnnouncementRequestDto dto);

    void delete(Long id);

    void deleteAllByCourseMaterial(Long courseMaterialId);
}
