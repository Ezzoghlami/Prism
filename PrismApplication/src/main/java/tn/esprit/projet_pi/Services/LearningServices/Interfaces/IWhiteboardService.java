package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardResponseDto;

import java.util.List;

public interface IWhiteboardService {

    List<WhiteboardResponseDto> getAll();

    WhiteboardResponseDto getById(Long id);

    List<WhiteboardResponseDto> getByCourseMaterial(Long courseMaterialId);

    List<WhiteboardResponseDto> getVisibleByCourseMaterial(Long courseMaterialId);

    List<WhiteboardResponseDto> search(String keyword);

    WhiteboardResponseDto create(WhiteboardRequestDto dto);

    WhiteboardResponseDto update(Long id, WhiteboardRequestDto dto);

    WhiteboardResponseDto toggleVisibility(Long id);

    void delete(Long id);

    void deleteAllByCourseMaterial(Long courseMaterialId);
}
