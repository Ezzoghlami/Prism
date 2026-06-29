package tn.esprit.projet_pi.Services.StoreServices;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRequest;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductResponse;

public interface ProductService {
    Page<ProductResponse> list(Pageable pageable);
    ProductResponse getById(Integer id);
    ProductResponse create(ProductRequest req);
    ProductResponse update(Integer id, ProductRequest req);
    void delete(Integer id);
    Page<ProductResponse> search(String q, Integer categorieId, Boolean onlyActiveCategory, Boolean onlyAvailable, Double minPrice, Double maxPrice, Pageable pageable);
    ProductResponse updateStock(Integer id, int stock);
    ProductResponse toggleFeatured(Integer id);
}
