package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.external.*;
import tn.esprit.projet_pi.Entities.StoreEntities.Categorie;
import tn.esprit.projet_pi.Entities.StoreEntities.ExternalProduct;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;
import tn.esprit.projet_pi.Mappers.StoreMappers.ExternalProductMapper;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CategorieRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ExternalProductRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductAiService;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductImportService;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ExternalProductServiceImpl implements ExternalProductService {

    private final ExternalProductRepository externalProductRepository;
    private final ExternalProductImportService externalProductImportService;
    private final ExternalProductAiService externalProductAiService;
    private final ExternalProductMapper externalProductMapper;
    private final CategorieRepository categorieRepository;
    private final ProduitRepository produitRepository;
    private final StoreSecurityService storeSecurityService;

    public ExternalProductServiceImpl(ExternalProductRepository externalProductRepository,
                                      ExternalProductImportService externalProductImportService,
                                      ExternalProductAiService externalProductAiService,
                                      ExternalProductMapper externalProductMapper,
                                      CategorieRepository categorieRepository,
                                      ProduitRepository produitRepository,
                                      StoreSecurityService storeSecurityService) {
        this.externalProductRepository = externalProductRepository;
        this.externalProductImportService = externalProductImportService;
        this.externalProductAiService = externalProductAiService;
        this.externalProductMapper = externalProductMapper;
        this.categorieRepository = categorieRepository;
        this.produitRepository = produitRepository;
        this.storeSecurityService = storeSecurityService;
    }

    @Override
    @Transactional
    public ExternalProductImportResponse importFromFile(MultipartFile file, String source) {
        storeSecurityService.requireAdmin();
        List<ExternalProductImportService.ExternalProductSeed> seeds = externalProductImportService.parse(file, source);
        if (seeds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No valid rows found in import file");
        }

        List<ExternalProduct> entities = seeds.stream()
                .map(seed -> ExternalProduct.builder()
                        .externalName(seed.externalName())
                        .externalCategory(seed.externalCategory())
                        .externalPrice(seed.externalPrice())
                        .externalImageUrl(seed.externalImageUrl())
                        .source(seed.source())
                        .externalRating(seed.externalRating())
                        .externalSalesCount(seed.externalSalesCount())
                        .status(ImportStatus.PENDING)
                        .build())
                .toList();

        externalProductRepository.saveAll(entities);
        String finalSource = (source == null || source.isBlank()) ? "external-import" : source.trim();
        return new ExternalProductImportResponse(
                entities.size(),
                finalSource,
                "External products imported successfully"
        );
    }

    @Override
    @Transactional
    public ExternalProductAnalyzeResponse analyzePendingProducts() {
        storeSecurityService.requireAdmin();
        List<ExternalProduct> pending = externalProductRepository.findByStatusOrderByCreatedAtDesc(ImportStatus.PENDING);
        if (pending.isEmpty()) {
            return new ExternalProductAnalyzeResponse(0, "No pending products to analyze");
        }

        externalProductAiService.analyze(pending);
        externalProductRepository.saveAll(pending);
        return new ExternalProductAnalyzeResponse(pending.size(), "AI scoring completed");
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExternalProductResponse> listForAdmin(ImportStatus status) {
        storeSecurityService.requireAdmin();
        List<ExternalProduct> rows = status == null
                ? externalProductRepository.findAllByOrderByCreatedAtDesc()
                : externalProductRepository.findByStatusOrderByCreatedAtDesc(status);
        return rows.stream().map(externalProductMapper::toResponse).toList();
    }

    @Override
    @Transactional
    public ExternalProductResponse approve(Integer id) {
        storeSecurityService.requireAdmin();
        ExternalProduct row = findById(id);
        row.setStatus(ImportStatus.APPROVED);
        row.setApprovedAt(LocalDateTime.now());
        return externalProductMapper.toResponse(externalProductRepository.save(row));
    }

    @Override
    @Transactional
    public ExternalProductResponse reject(Integer id) {
        storeSecurityService.requireAdmin();
        ExternalProduct row = findById(id);
        row.setStatus(ImportStatus.REJECTED);
        row.setApprovedAt(null);
        return externalProductMapper.toResponse(externalProductRepository.save(row));
    }

    @Override
    @Transactional
    public ExternalProductResponse publishApproved(Integer id, Integer initialStock, String imageUrl) {
        storeSecurityService.requireAdmin();
        ExternalProduct row = findById(id);
        if (row.getStatus() != ImportStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only APPROVED external products can be published");
        }
        if (row.getPublishedProductId() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "External product is already published");
        }

        Categorie category = resolveOrCreateCategory(row.getExternalCategory());
        String ref = buildUniqueRef(row);
        int stock = (initialStock == null) ? 10 : initialStock;
        if (stock < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initial stock must be >= 0");
        }
        String finalImage = (imageUrl == null || imageUrl.isBlank())
                ? row.getExternalImageUrl()
                : imageUrl.trim();

        Produit product = Produit.builder()
                .libelle(row.getExternalName())
                .prix(Math.max(0.0d, row.getExternalPrice()))
                .stock(stock)
                .ref(ref)
                .imageName(finalImage)
                .categorie(category)
                .build();
        Produit saved = produitRepository.save(product);

        row.setExternalImageUrl(finalImage);
        row.setPublishedProductId(saved.getId());
        row.setPublishedAt(LocalDateTime.now());
        return externalProductMapper.toResponse(externalProductRepository.save(row));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExternalProductResponse> listApprovedForPublic() {
        return externalProductRepository.findByStatusOrderByAiScoreDescCreatedAtDesc(ImportStatus.APPROVED)
                .stream()
                .map(externalProductMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ExternalProductResponse> searchForAdmin(ImportStatus status, String source, String q, Double minScore, Double maxScore, Pageable pageable) {
        storeSecurityService.requireAdmin();
        return externalProductRepository.search(status, source, q, minScore, maxScore, pageable)
                .map(externalProductMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public ExternalProductStatsResponse getStats() {
        storeSecurityService.requireAdmin();
        long total = externalProductRepository.count();
        long pending = externalProductRepository.countByStatus(ImportStatus.PENDING);
        long approved = externalProductRepository.countByStatus(ImportStatus.APPROVED);
        long rejected = externalProductRepository.countByStatus(ImportStatus.REJECTED);
        long published = externalProductRepository.countByPublishedProductIdIsNotNull();
        double avg = externalProductRepository.averageAiScore() == null ? 0d : externalProductRepository.averageAiScore();
        List<ExternalProductSourceCountResponse> sources = externalProductRepository.countBySource().stream()
                .map(it -> new ExternalProductSourceCountResponse(String.valueOf(it[0]), ((Number) it[1]).longValue()))
                .toList();
        return new ExternalProductStatsResponse(total, pending, approved, rejected, published, avg, sources);
    }

    @Override
    @Transactional
    public ExternalBulkStatusResponse bulkStatus(List<Integer> ids, String action) {
        storeSecurityService.requireAdmin();
        if (ids == null || ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No ids provided");
        }
        String normalized = action == null ? "" : action.trim().toUpperCase();
        int processed = 0;
        int skipped = 0;
        for (Integer id : ids) {
            ExternalProduct row = externalProductRepository.findById(id).orElse(null);
            if (row == null) {
                skipped++;
                continue;
            }
            if ("APPROVE".equals(normalized)) {
                row.setStatus(ImportStatus.APPROVED);
                row.setApprovedAt(LocalDateTime.now());
                externalProductRepository.save(row);
                processed++;
                continue;
            }
            if ("REJECT".equals(normalized)) {
                row.setStatus(ImportStatus.REJECTED);
                row.setApprovedAt(null);
                externalProductRepository.save(row);
                processed++;
                continue;
            }
            skipped++;
        }
        return new ExternalBulkStatusResponse(ids.size(), processed, skipped);
    }

    private ExternalProduct findById(Integer id) {
        return externalProductRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "External product not found"));
    }

    private Categorie resolveOrCreateCategory(String categoryName) {
        String normalized = (categoryName == null || categoryName.isBlank()) ? "Imported" : categoryName.trim();
        return categorieRepository.findFirstByNomIgnoreCase(normalized)
                .map(existing -> {
                    if (!existing.isActive()) {
                        existing.setActive(true);
                        return categorieRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> categorieRepository.save(Categorie.builder()
                        .nom(normalized)
                        .isActive(true)
                        .build()));
    }

    private String buildUniqueRef(ExternalProduct row) {
        String base = "EXT-" + row.getId() + "-" + sanitizeForRef(row.getExternalName());
        String ref = base;
        int suffix = 1;
        while (produitRepository.existsByRef(ref)) {
            ref = base + "-" + suffix;
            suffix++;
        }
        return ref;
    }

    private String sanitizeForRef(String text) {
        if (text == null || text.isBlank()) {
            return "PRODUCT";
        }
        String normalized = text.toUpperCase().replaceAll("[^A-Z0-9]+", "-");
        normalized = normalized.replaceAll("^-+", "").replaceAll("-+$", "");
        if (normalized.isBlank()) {
            return "PRODUCT";
        }
        return normalized.length() > 24 ? normalized.substring(0, 24) : normalized;
    }
}
