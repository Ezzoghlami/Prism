package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryRequest;
import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryResponse;
import tn.esprit.projet_pi.Entities.StoreEntities.Categorie;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CategorieRepository;
import tn.esprit.projet_pi.Services.StoreServices.CategoryService;

import java.util.List;

@Service
public class CategoryServiceImpl implements CategoryService {

    private final CategorieRepository categorieRepository;
    private final StoreSecurityService storeSecurityService;

    public CategoryServiceImpl(CategorieRepository categorieRepository, StoreSecurityService storeSecurityService) {
        this.categorieRepository = categorieRepository;
        this.storeSecurityService = storeSecurityService;
    }

    @Override
    public List<CategoryResponse> listAll(boolean includeInactive) {
        return categorieRepository.findAll().stream()
                .filter(c -> includeInactive || c.isActive())
                .map(this::toResponse)
                .toList();
    }

    @Override
    public CategoryResponse getById(Integer id) {
        return toResponse(findEntity(id));
    }

    @Override
    public CategoryResponse create(CategoryRequest req) {
        storeSecurityService.requireAdmin();
        String name = normalizeName(req.nom());
        if (categorieRepository.existsByNomIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name already exists");
        }
        Categorie entity = Categorie.builder()
                .nom(name)
                .isActive(true)
                .build();
        return toResponse(categorieRepository.save(entity));
    }

    @Override
    public CategoryResponse update(Integer id, CategoryRequest req) {
        storeSecurityService.requireAdmin();
        Categorie entity = findEntity(id);
        String name = normalizeName(req.nom());
        if (!entity.getNom().equalsIgnoreCase(name) && categorieRepository.existsByNomIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name already exists");
        }
        entity.setNom(name);
        return toResponse(categorieRepository.save(entity));
    }

    @Override
    public CategoryResponse toggleStatus(Integer id) {
        storeSecurityService.requireAdmin();
        Categorie entity = findEntity(id);
        entity.setActive(!entity.isActive());
        return toResponse(categorieRepository.save(entity));
    }

    @Override
    public void delete(Integer id) {
        storeSecurityService.requireAdmin();
        if (!categorieRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found");
        }
        categorieRepository.deleteById(id);
    }

    private Categorie findEntity(Integer id) {
        return categorieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private String normalizeName(String name) {
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name is required");
        }
        return name.trim();
    }

    private CategoryResponse toResponse(Categorie c) {
        return new CategoryResponse(c.getId(), c.getNom(), c.isActive());
    }
}
