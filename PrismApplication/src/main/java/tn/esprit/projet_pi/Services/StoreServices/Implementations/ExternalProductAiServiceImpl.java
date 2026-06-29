package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.StoreEntities.ExternalProduct;
import tn.esprit.projet_pi.Services.StoreServices.ExternalProductAiService;

import java.util.List;

@Service
public class ExternalProductAiServiceImpl implements ExternalProductAiService {

    @Override
    public void analyze(List<ExternalProduct> products) {
        if (products == null || products.isEmpty()) {
            return;
        }

        int maxSales = products.stream()
                .map(ExternalProduct::getExternalSalesCount)
                .filter(v -> v != null && v > 0)
                .max(Integer::compareTo)
                .orElse(0);

        double avgPrice = products.stream()
                .mapToDouble(ExternalProduct::getExternalPrice)
                .average()
                .orElse(0.0d);

        for (ExternalProduct p : products) {
            double salesNorm = maxSales > 0
                    ? clamp01(((double) safeInt(p.getExternalSalesCount())) / maxSales)
                    : 0.0d;
            double ratingNorm = clamp01(safeDouble(p.getExternalRating()) / 5.0d);
            double priceRelevance = computePriceRelevance(p.getExternalPrice(), avgPrice);

            double score = (0.5d * salesNorm) + (0.3d * ratingNorm) + (0.2d * priceRelevance);
            score = Math.round(clamp01(score) * 1000.0d) / 1000.0d;

            p.setAiScore(score);
            p.setReason(buildReason(salesNorm, ratingNorm, priceRelevance));
        }
    }

    private double computePriceRelevance(double price, double avgPrice) {
        if (avgPrice <= 0) {
            return 0.5d;
        }
        double delta = Math.abs(price - avgPrice) / avgPrice;
        return clamp01(1.0d - delta);
    }

    private String buildReason(double salesNorm, double ratingNorm, double priceRelevance) {
        if (salesNorm >= ratingNorm && salesNorm >= priceRelevance) {
            return "Strong demand based on sales volume";
        }
        if (ratingNorm >= salesNorm && ratingNorm >= priceRelevance) {
            return "High product rating from external source";
        }
        return "Price is well aligned with imported catalog";
    }

    private int safeInt(Integer value) {
        return value == null ? 0 : Math.max(0, value);
    }

    private double safeDouble(Double value) {
        return value == null ? 0.0d : Math.max(0.0d, value);
    }

    private double clamp01(double value) {
        if (value < 0) {
            return 0.0d;
        }
        return Math.min(1.0d, value);
    }
}
