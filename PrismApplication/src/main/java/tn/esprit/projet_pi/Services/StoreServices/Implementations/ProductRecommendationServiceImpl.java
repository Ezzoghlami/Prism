package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.StoreDto.product.ProductRecommendationResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.OrderItem;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;
import tn.esprit.projet_pi.Repositories.StoreRepositories.OrderItemRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Services.StoreServices.ProductRecommendationService;

import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class ProductRecommendationServiceImpl implements ProductRecommendationService {

    private static final int DEFAULT_LIMIT = 6;
    private static final int MAX_LIMIT = 20;

    private final ProduitRepository produitRepository;
    private final OrderItemRepository orderItemRepository;
    private final StoreSecurityService storeSecurityService;
    private final ObjectMapper objectMapper;

    @Value("${store.recommendation.python.command:py}")
    private String pythonCommand;

    @Value("${store.recommendation.script.path:src/main/resources/scripts/product_recommendation.py}")
    private String recommendationScriptPath;

    public ProductRecommendationServiceImpl(ProduitRepository produitRepository,
                                            OrderItemRepository orderItemRepository,
                                            StoreSecurityService storeSecurityService,
                                            ObjectMapper objectMapper) {
        this.produitRepository = produitRepository;
        this.orderItemRepository = orderItemRepository;
        this.storeSecurityService = storeSecurityService;
        this.objectMapper = objectMapper;
    }

    @Override
    public List<ProductRecommendationResponse> recommendForCurrentUser(int limit) {
        int safeLimit = Math.max(1, Math.min(limit <= 0 ? DEFAULT_LIMIT : limit, MAX_LIMIT));
        User user = storeSecurityService.currentUser();
        List<Produit> products = produitRepository.findAll();
        if (products.isEmpty()) {
            return List.of();
        }

        List<OrderItem> userHistory = orderItemRepository.findByUserIdOrderByOrderCreatedAtDesc(user.getId());
        Map<Integer, Integer> globalPopularity = readGlobalPopularity();
        List<ScoredRecommendation> scored = runPythonModel(products, userHistory, globalPopularity, safeLimit);

        if (scored.isEmpty()) {
            return fallbackRecommendations(products, globalPopularity, safeLimit);
        }

        Map<Integer, Produit> byId = products.stream()
                .collect(Collectors.toMap(Produit::getId, p -> p, (a, b) -> a));

        List<ProductRecommendationResponse> response = new ArrayList<>();
        for (ScoredRecommendation rec : scored) {
            Produit product = byId.get(rec.productId());
            if (product == null) {
                continue;
            }
            response.add(toResponse(product, rec.score(), rec.reason()));
            if (response.size() >= safeLimit) {
                break;
            }
        }

        if (response.isEmpty()) {
            return fallbackRecommendations(products, globalPopularity, safeLimit);
        }
        return response;
    }

    private List<ScoredRecommendation> runPythonModel(List<Produit> products,
                                                      List<OrderItem> userHistory,
                                                      Map<Integer, Integer> globalPopularity,
                                                      int limit) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("top_k", limit);
            payload.put("products", products.stream().map(this::toProductPayload).toList());
            payload.put("user_history", userHistory.stream().map(this::toHistoryPayload).toList());
            payload.put("global_popularity", globalPopularity);

            ProcessBuilder pb = new ProcessBuilder(pythonCommand, recommendationScriptPath);
            pb.redirectErrorStream(false);
            Process process = pb.start();

            try (OutputStream os = process.getOutputStream()) {
                os.write(objectMapper.writeValueAsBytes(payload));
                os.flush();
            }

            String stdout;
            try (InputStream is = process.getInputStream()) {
                stdout = new String(is.readAllBytes(), StandardCharsets.UTF_8).trim();
            }
            try (InputStream ignored = process.getErrorStream()) {
                ignored.readAllBytes();
            }

            boolean finished = process.waitFor(40, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                return List.of();
            }
            if (process.exitValue() != 0 || stdout.isBlank()) {
                return List.of();
            }

            JsonNode root = objectMapper.readTree(stdout);
            JsonNode recsNode = root.path("recommendations");
            if (!recsNode.isArray()) {
                return List.of();
            }

            List<ScoredRecommendation> recs = new ArrayList<>();
            for (JsonNode node : recsNode) {
                if (!node.hasNonNull("productId")) {
                    continue;
                }
                int productId = node.path("productId").asInt();
                double score = node.path("score").asDouble(0.0d);
                String reason = node.path("reason").asText("Personalized recommendation");
                recs.add(new ScoredRecommendation(productId, score, reason));
            }
            return recs;
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<ProductRecommendationResponse> fallbackRecommendations(List<Produit> products,
                                                                        Map<Integer, Integer> globalPopularity,
                                                                        int limit) {
        return products.stream()
                .filter(p -> p.getStock() > 0)
                .sorted(Comparator
                        .comparingInt((Produit p) -> globalPopularity.getOrDefault(p.getId(), 0)).reversed()
                        .thenComparingInt(Produit::getStock).reversed()
                        .thenComparing(Produit::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(limit)
                .map(p -> toResponse(
                        p,
                        Math.min(0.89d, 0.45d + (globalPopularity.getOrDefault(p.getId(), 0) * 0.02d)),
                        "Popular product in the store"
                ))
                .toList();
    }

    private Map<String, Object> toProductPayload(Produit p) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", p.getId());
        m.put("price", p.getPrix());
        m.put("stock", p.getStock());
        m.put("categoryId", p.getCategorie().getId());
        m.put("updatedAt", p.getUpdatedAt() != null ? p.getUpdatedAt().toEpochSecond(ZoneOffset.UTC) : 0L);
        return m;
    }

    private Map<String, Object> toHistoryPayload(OrderItem item) {
        Map<String, Object> m = new HashMap<>();
        m.put("productId", item.getProduit().getId());
        m.put("categoryId", item.getProduit().getCategorie().getId());
        m.put("quantity", item.getQuantite());
        m.put("status", item.getCommande().getStatus().name());
        m.put("createdAt", item.getCommande().getCreatedAt() != null
                ? item.getCommande().getCreatedAt().toEpochSecond(ZoneOffset.UTC)
                : 0L);
        return m;
    }

    private Map<Integer, Integer> readGlobalPopularity() {
        Map<Integer, Integer> map = new HashMap<>();
        for (Object[] row : orderItemRepository.sumQuantitiesByProductId()) {
            Integer productId = row[0] instanceof Integer ? (Integer) row[0] : null;
            Number qty = row[1] instanceof Number ? (Number) row[1] : null;
            if (productId != null && qty != null) {
                map.put(productId, qty.intValue());
            }
        }
        return map;
    }

    private ProductRecommendationResponse toResponse(Produit p, double score, String reason) {
        return new ProductRecommendationResponse(
                p.getId(),
                p.getLibelle(),
                p.getPrix(),
                p.getStock(),
                p.getImageName(),
                p.getCategorie().getId(),
                p.getCategorie().getNom(),
                Math.max(0.0d, Math.min(score, 1.0d)),
                reason
        );
    }

    private record ScoredRecommendation(Integer productId, double score, String reason) {
    }
}
