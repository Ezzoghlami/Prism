package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryRequest;
import tn.esprit.projet_pi.DTO.StoreDto.category.CategoryResponse;
import tn.esprit.projet_pi.Services.StoreServices.CategoryService;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@CrossOrigin("*")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryResponse> list(@RequestParam(defaultValue = "false") boolean includeInactive) {
        return categoryService.listAll(includeInactive);
    }

    @GetMapping("/{id}")
    public CategoryResponse get(@PathVariable Integer id) {
        return categoryService.getById(id);
    }

    @PostMapping
    public CategoryResponse create(@RequestBody CategoryRequest req) {
        return categoryService.create(req);
    }

    @PutMapping("/{id}")
    public CategoryResponse update(@PathVariable Integer id, @RequestBody CategoryRequest req) {
        return categoryService.update(id, req);
    }

    @PatchMapping("/{id}/toggle-status")
    public CategoryResponse toggle(@PathVariable Integer id) {
        return categoryService.toggleStatus(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Integer id) {
        categoryService.delete(id);
    }
}
