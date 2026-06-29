package tn.esprit.projet_pi.Services.StoreServices;

import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryRequest;
import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryResponse;

import java.util.List;

public interface CategoryService {
    List<CategoryResponse> listAll(boolean includeInactive);
    CategoryResponse getById(Integer id);
    CategoryResponse create(CategoryRequest req);
    CategoryResponse update(Integer id, CategoryRequest req);
    CategoryResponse toggleStatus(Integer id);
    void delete(Integer id);
}
