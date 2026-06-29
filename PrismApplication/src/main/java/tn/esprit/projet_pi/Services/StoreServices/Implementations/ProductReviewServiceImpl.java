package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewRequest;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewResponse;
import tn.esprit.projet_pi.DTO.StoreDto.review.ProductReviewSummaryResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.ProductReview;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProductReviewRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Services.StoreServices.ProductReviewService;

import java.util.List;

@Service
public class ProductReviewServiceImpl implements ProductReviewService {

    private final ProductReviewRepository productReviewRepository;
    private final ProduitRepository produitRepository;
    private final StoreSecurityService storeSecurityService;

    public ProductReviewServiceImpl(
            ProductReviewRepository productReviewRepository,
            ProduitRepository produitRepository,
            StoreSecurityService storeSecurityService
    ) {
        this.productReviewRepository = productReviewRepository;
        this.produitRepository = produitRepository;
        this.storeSecurityService = storeSecurityService;
    }

    @Override
    @Transactional(readOnly = true)
    public ProductReviewSummaryResponse listByProduct(Integer productId) {
        Produit product = findProduct(productId);
        User me = storeSecurityService.currentUser();
        return buildSummary(product.getId(), me.getId());
    }

    @Override
    @Transactional
    public ProductReviewSummaryResponse upsertMine(Integer productId, ProductReviewRequest request) {
        validateRequest(request);
        Produit product = findProduct(productId);
        User me = storeSecurityService.currentUser();

        ProductReview review = productReviewRepository.findByProduitIdAndAuthorId(product.getId(), me.getId())
                .orElseGet(() -> ProductReview.builder().produit(product).author(me).build());
        review.setRating(request.rating());
        review.setComment(request.comment() == null ? null : request.comment().trim());
        productReviewRepository.save(review);
        return buildSummary(product.getId(), me.getId());
    }

    @Override
    @Transactional
    public ProductReviewSummaryResponse deleteMine(Integer productId) {
        Produit product = findProduct(productId);
        User me = storeSecurityService.currentUser();
        productReviewRepository.findByProduitIdAndAuthorId(product.getId(), me.getId())
                .ifPresent(productReviewRepository::delete);
        return buildSummary(product.getId(), me.getId());
    }

    @Override
    @Transactional
    public void deleteAsAdmin(Integer reviewId) {
        storeSecurityService.requireAdmin();
        ProductReview review = productReviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
        productReviewRepository.delete(review);
    }

    private Produit findProduct(Integer productId) {
        return produitRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private void validateRequest(ProductReviewRequest request) {
        if (request == null || request.rating() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating is required");
        }
        if (request.rating() < 1 || request.rating() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }
        if (request.comment() != null && request.comment().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment is too long");
        }
    }

    private ProductReviewSummaryResponse buildSummary(Integer productId, Long meId) {
        List<ProductReviewResponse> reviews = productReviewRepository.findByProduitIdOrderByUpdatedAtDesc(productId)
                .stream()
                .map(r -> new ProductReviewResponse(
                        r.getId(),
                        r.getAuthor().getId(),
                        buildAuthorName(r.getAuthor()),
                        r.getRating(),
                        r.getComment(),
                        r.getAuthor().getId().equals(meId),
                        r.getCreatedAt(),
                        r.getUpdatedAt()
                ))
                .toList();
        Double avg = productReviewRepository.averageRatingByProductId(productId);
        long count = productReviewRepository.countByProduitId(productId);
        return new ProductReviewSummaryResponse(productId, avg == null ? 0d : avg, count, reviews);
    }

    private String buildAuthorName(User author) {
        String full = ((author.getPrenom() == null ? "" : author.getPrenom().trim()) + " "
                + (author.getNom() == null ? "" : author.getNom().trim())).trim();
        if (!full.isBlank()) {
            return full;
        }
        return author.getEmail();
    }
}
