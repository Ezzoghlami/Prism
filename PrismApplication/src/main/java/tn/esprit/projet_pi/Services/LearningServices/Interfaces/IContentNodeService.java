package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.ContentNodeResponseDto;

import java.util.List;

public interface IContentNodeService {

    List<ContentNodeResponseDto> getAll();

    ContentNodeResponseDto getById(Long id);

    List<ContentNodeResponseDto> getByCourseModel(Long courseModelId);

    List<ContentNodeResponseDto> getRootNodesByCourseModel(Long courseModelId);

    List<ContentNodeResponseDto> getVisiblePdfResourcesByCourseModel(Long courseModelId);

    List<ContentNodeResponseDto> getChildren(Long parentId);

    List<ContentNodeResponseDto> search(String keyword);

    ContentNodeResponseDto create(ContentNodeRequestDto dto);

    ContentNodeResponseDto uploadPdf(Long courseModelId, String title, boolean visible, MultipartFile file);

    ContentNodeResponseDto update(Long id, ContentNodeRequestDto dto);

    void delete(Long id);

    void deleteAllByCourseModel(Long courseModelId);
}
