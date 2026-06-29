package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Entities.StoreEntities.OrderItem;
import tn.esprit.projet_pi.Entities.StoreEntities.StorePageViewEvent;
import tn.esprit.projet_pi.Enums.StoreEnums.CartStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;
import tn.esprit.projet_pi.Enums.StoreEnums.OrderStatus;
import tn.esprit.projet_pi.Repositories.StoreRepositories.*;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminStoreAnalyticsService {

    private final CommandeRepository commandeRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProduitRepository produitRepository;
    private final CategorieRepository categorieRepository;
    private final ExternalProductRepository externalProductRepository;
    private final CartRepository cartRepository;
    private final StorePageViewEventRepository storePageViewEventRepository;
    private final StoreSecurityService storeSecurityService;
    private final StoreActivityService storeActivityService;

    public AdminStoreAnalyticsService(
            CommandeRepository commandeRepository,
            OrderItemRepository orderItemRepository,
            ProduitRepository produitRepository,
            CategorieRepository categorieRepository,
            ExternalProductRepository externalProductRepository,
            CartRepository cartRepository,
            StorePageViewEventRepository storePageViewEventRepository,
            StoreSecurityService storeSecurityService,
            StoreActivityService storeActivityService
    ) {
        this.commandeRepository = commandeRepository;
        this.orderItemRepository = orderItemRepository;
        this.produitRepository = produitRepository;
        this.categorieRepository = categorieRepository;
        this.externalProductRepository = externalProductRepository;
        this.cartRepository = cartRepository;
        this.storePageViewEventRepository = storePageViewEventRepository;
        this.storeSecurityService = storeSecurityService;
        this.storeActivityService = storeActivityService;
    }

    public AdminStoreAnalyticsResponse overview(int days) {
        storeSecurityService.requireAdmin();
        int safeDays = Math.min(Math.max(days, 7), 365);

        List<Commande> allOrders = commandeRepository.findAll();
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        LocalDateTime dayStart = LocalDate.now().atStartOfDay();
        LocalDateTime weekStart = LocalDate.now().with(DayOfWeek.MONDAY).atStartOfDay();

        double totalRevenue = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .mapToDouble(Commande::getTotal)
                .sum();
        double revenueThisMonth = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID && o.getCreatedAt().isAfter(monthStart))
                .mapToDouble(Commande::getTotal)
                .sum();

        long totalOrders = allOrders.size();
        long paidOrders = allOrders.stream().filter(o -> o.getStatus() == OrderStatus.PAID).count();
        long pendingOrders = allOrders.stream().filter(o -> o.getStatus() == OrderStatus.PENDING).count();
        long cancelledRefunded = allOrders.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED || o.getStatus() == OrderStatus.REFUNDED).count();
        double avgOrder = totalOrders == 0 ? 0d : allOrders.stream().mapToDouble(Commande::getTotal).average().orElse(0d);

        long totalProducts = produitRepository.count();
        long featuredProducts = produitRepository.countByFeaturedTrue();
        long lowStock = produitRepository.countByStockBetween(1, 9);
        long outStock = produitRepository.countByStockLessThanEqual(0);
        long totalCategories = categorieRepository.count();
        long externalPending = externalProductRepository.countByStatus(ImportStatus.PENDING);

        long activeCarts = cartRepository.countByStatus(CartStatus.ACTIVE);
        long ordersToday = allOrders.stream().filter(o -> o.getCreatedAt().isAfter(dayStart)).count();
        long newCustomersThisWeek = allOrders.stream()
                .filter(o -> o.getCreatedAt().isAfter(weekStart))
                .map(Commande::getUser)
                .filter(Objects::nonNull)
                .map(User::getId)
                .filter(Objects::nonNull)
                .distinct()
                .count();

        List<AnalyticsOnlineClientResponse> onlineClients = storeActivityService.getOnlineClients();
        long onlineClientsNow = onlineClients.size();
        long activeVisitors = onlineClientsNow;
        long customersOnlineNow = Math.max(activeVisitors, activeCarts);

        List<AnalyticsLabelValueResponse> ordersByStatus = List.of(
                new AnalyticsLabelValueResponse("PAID", paidOrders),
                new AnalyticsLabelValueResponse("PENDING", pendingOrders),
                new AnalyticsLabelValueResponse("CANCELLED", allOrders.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED).count()),
                new AnalyticsLabelValueResponse("REFUNDED", allOrders.stream().filter(o -> o.getStatus() == OrderStatus.REFUNDED).count())
        );

        List<AnalyticsLabelValueResponse> revenueTrend = buildRevenueTrend(safeDays, allOrders);
        List<AnalyticsLabelValueResponse> dailyVisitorsTrend = storeActivityService.getDailyVisitorsTrend(safeDays);
        List<AnalyticsTopItemResponse> topProducts = buildTopProducts(allOrders);
        List<AnalyticsTopItemResponse> topCategories = buildTopCategories(allOrders);

        List<AnalyticsRecentOrderResponse> recentOrders = commandeRepository.findTop20ByOrderByCreatedAtDesc().stream()
                .limit(8)
                .map(this::toRecent)
                .toList();
        List<AnalyticsRecentOrderResponse> recentPayments = commandeRepository.findTop20ByOrderByCreatedAtDesc().stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .limit(8)
                .map(this::toRecent)
                .toList();

        List<AnalyticsLabelValueResponse> activePaths = List.of(
                new AnalyticsLabelValueResponse("Marketplace / Sessions20m", activeVisitors),
                new AnalyticsLabelValueResponse("Active Carts", activeCarts),
                new AnalyticsLabelValueResponse("Checkout Today", ordersToday),
                new AnalyticsLabelValueResponse("Pending Moderation", externalPending)
        );
        StoreAnalyticsDto today = today();

        return new AdminStoreAnalyticsResponse(
                totalRevenue,
                revenueThisMonth,
                totalOrders,
                paidOrders,
                pendingOrders,
                cancelledRefunded,
                avgOrder,
                totalProducts,
                featuredProducts,
                lowStock,
                outStock,
                totalCategories,
                externalPending,
                activeCarts,
                customersOnlineNow,
                activeVisitors,
                onlineClientsNow,
                ordersToday,
                newCustomersThisWeek,
                onlineClients,
                dailyVisitorsTrend,
                ordersByStatus,
                revenueTrend,
                topProducts,
                topCategories,
                recentOrders,
                recentPayments,
                activePaths,
                today.onlineVisitors(),
                today.totalSessionsToday(),
                today.pageViewsToday(),
                today.productViewsToday(),
                today.revenueToday(),
                today.conversionRate(),
                today.liveVisitorsTimeline(),
                today.salesTimeline(),
                today.topViewedProducts()
        );
    }

    private List<AnalyticsLabelValueResponse> buildRevenueTrend(int days, List<Commande> allOrders) {
        LocalDate start = LocalDate.now().minusDays(days - 1L);
        Map<LocalDate, Double> byDate = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .collect(Collectors.groupingBy(o -> o.getCreatedAt().toLocalDate(), Collectors.summingDouble(Commande::getTotal)));
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM");
        List<AnalyticsLabelValueResponse> result = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            LocalDate d = start.plusDays(i);
            result.add(new AnalyticsLabelValueResponse(d.format(fmt), byDate.getOrDefault(d, 0d)));
        }
        int step = Math.max(1, days / 14);
        return result.stream()
                .filter(v -> result.indexOf(v) % step == 0 || result.indexOf(v) == result.size() - 1)
                .toList();
    }

    private List<AnalyticsTopItemResponse> buildTopProducts(List<Commande> allOrders) {
        Set<Integer> paidOrderIds = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .map(Commande::getId)
                .collect(Collectors.toSet());
        Map<String, Long> qtyByName = new HashMap<>();
        Map<String, Double> amountByName = new HashMap<>();
        for (OrderItem item : orderItemRepository.findAll()) {
            if (item.getCommande() == null || !paidOrderIds.contains(item.getCommande().getId())) {
                continue;
            }
            qtyByName.merge(item.getLibelle(), (long) item.getQuantite(), Long::sum);
            amountByName.merge(item.getLibelle(), (double) item.getPrix() * item.getQuantite(), Double::sum);
        }
        return qtyByName.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(6)
                .map(e -> new AnalyticsTopItemResponse(e.getKey(), amountByName.getOrDefault(e.getKey(), 0d), e.getValue()))
                .toList();
    }

    private List<AnalyticsTopItemResponse> buildTopCategories(List<Commande> allOrders) {
        Set<Integer> paidOrderIds = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .map(Commande::getId)
                .collect(Collectors.toSet());
        Map<String, Long> qtyByCategory = new HashMap<>();
        Map<String, Double> amountByCategory = new HashMap<>();
        for (OrderItem item : orderItemRepository.findAll()) {
            if (item.getCommande() == null || !paidOrderIds.contains(item.getCommande().getId())) {
                continue;
            }
            String category = "Uncategorized";
            if (item.getProduit() != null && item.getProduit().getCategorie() != null
                    && item.getProduit().getCategorie().getNom() != null) {
                category = item.getProduit().getCategorie().getNom();
            }
            qtyByCategory.merge(category, (long) item.getQuantite(), Long::sum);
            amountByCategory.merge(category, (double) item.getPrix() * item.getQuantite(), Double::sum);
        }
        return qtyByCategory.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(6)
                .map(e -> new AnalyticsTopItemResponse(e.getKey(), amountByCategory.getOrDefault(e.getKey(), 0d), e.getValue()))
                .toList();
    }

    private AnalyticsRecentOrderResponse toRecent(Commande o) {
        String customer = (safe(o.getFirstname()) + " " + safe(o.getLastname())).trim();
        return new AnalyticsRecentOrderResponse(o.getId(), customer, o.getStatus().name(), (double) o.getTotal(), o.getCreatedAt());
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }

    public StoreAnalyticsDto today() {
        LocalDateTime now = LocalDateTime.now();
        return buildStoreAnalytics(now.toLocalDate().atStartOfDay(), now, ChronoUnit.HOURS);
    }

    public StoreAnalyticsDto live() {
        LocalDateTime now = LocalDateTime.now();
        return buildStoreAnalytics(now.minusHours(1), now, ChronoUnit.MINUTES);
    }

    public StoreAnalyticsDto range(LocalDate from, LocalDate to) {
        LocalDate safeFrom = from == null ? LocalDate.now().minusDays(29) : from;
        LocalDate safeTo = to == null ? LocalDate.now() : to;
        if (safeFrom.isAfter(safeTo)) {
            LocalDate tmp = safeFrom;
            safeFrom = safeTo;
            safeTo = tmp;
        }
        long days = Math.max(1, ChronoUnit.DAYS.between(safeFrom, safeTo) + 1);
        if (days > 365) {
            safeFrom = safeTo.minusDays(364);
        }
        return buildStoreAnalytics(safeFrom.atStartOfDay(), safeTo.plusDays(1).atStartOfDay().minusSeconds(1), ChronoUnit.DAYS);
    }

    private StoreAnalyticsDto buildStoreAnalytics(LocalDateTime from, LocalDateTime to, ChronoUnit timelineStep) {
        storeSecurityService.requireAdmin();
        long onlineVisitors = storeActivityService.getOnlineVisitorsCount();
        long totalSessionsToday = storePageViewEventRepository.countDistinctSessionsBetween(from, to);
        long pageViewsToday = storePageViewEventRepository.countByEventAtBetween(from, to);
        long productViewsToday = storePageViewEventRepository.countByProductIdIsNotNullAndEventAtBetween(from, to);

        List<Commande> orders = commandeRepository.findAll().stream()
                .filter(o -> !o.getCreatedAt().isBefore(from) && !o.getCreatedAt().isAfter(to))
                .toList();
        long ordersToday = orders.size();
        double revenueToday = orders.stream()
                .filter(o -> o.getStatus() == OrderStatus.PAID)
                .mapToDouble(Commande::getTotal)
                .sum();
        double conversionRate = totalSessionsToday == 0 ? 0d : (ordersToday * 100d) / totalSessionsToday;

        List<AnalyticsLabelValueResponse> liveVisitorsTimeline = buildVisitorsTimeline(from, to, timelineStep);
        List<AnalyticsLabelValueResponse> salesTimeline = buildSalesTimeline(from, to, timelineStep);
        List<StoreTopViewedProductResponse> topViewedProducts = storePageViewEventRepository.findTopViewedProductsBetween(from, to).stream()
                .limit(10)
                .map(row -> new StoreTopViewedProductResponse(
                        (Integer) row[0],
                        row[1] == null ? "Unknown product" : String.valueOf(row[1]),
                        row[2] == null ? 0L : ((Number) row[2]).longValue()
                ))
                .toList();

        return new StoreAnalyticsDto(
                onlineVisitors,
                totalSessionsToday,
                pageViewsToday,
                productViewsToday,
                ordersToday,
                revenueToday,
                conversionRate,
                liveVisitorsTimeline,
                salesTimeline,
                topViewedProducts
        );
    }

    private List<AnalyticsLabelValueResponse> buildVisitorsTimeline(LocalDateTime from, LocalDateTime to, ChronoUnit step) {
        List<StorePageViewEvent> events = storePageViewEventRepository.findByEventAtBetweenOrderByEventAtAsc(from, to);
        Map<LocalDateTime, Set<String>> byBucketSessions = new LinkedHashMap<>();
        for (StorePageViewEvent event : events) {
            LocalDateTime bucket = truncateTo(event.getEventAt(), step);
            byBucketSessions.computeIfAbsent(bucket, k -> new HashSet<>()).add(event.getSessionId());
        }
        return timelineRows(from, to, step).stream()
                .map(bucket -> new AnalyticsLabelValueResponse(formatBucket(bucket, step), byBucketSessions.getOrDefault(bucket, Set.of()).size()))
                .toList();
    }

    private List<AnalyticsLabelValueResponse> buildSalesTimeline(LocalDateTime from, LocalDateTime to, ChronoUnit step) {
        Map<LocalDateTime, Double> amounts = new HashMap<>();
        for (Commande order : commandeRepository.findAll()) {
            if (order.getStatus() != OrderStatus.PAID || order.getCreatedAt().isBefore(from) || order.getCreatedAt().isAfter(to)) {
                continue;
            }
            LocalDateTime bucket = truncateTo(order.getCreatedAt(), step);
            amounts.merge(bucket, (double) order.getTotal(), Double::sum);
        }
        return timelineRows(from, to, step).stream()
                .map(bucket -> new AnalyticsLabelValueResponse(formatBucket(bucket, step), amounts.getOrDefault(bucket, 0d)))
                .toList();
    }

    private static List<LocalDateTime> timelineRows(LocalDateTime from, LocalDateTime to, ChronoUnit step) {
        List<LocalDateTime> buckets = new ArrayList<>();
        LocalDateTime cursor = truncateTo(from, step);
        LocalDateTime end = truncateTo(to, step);
        while (!cursor.isAfter(end)) {
            buckets.add(cursor);
            cursor = cursor.plus(1, step);
        }
        return buckets;
    }

    private static LocalDateTime truncateTo(LocalDateTime value, ChronoUnit unit) {
        if (unit == ChronoUnit.DAYS) {
            return value.toLocalDate().atStartOfDay();
        }
        if (unit == ChronoUnit.HOURS) {
            return value.truncatedTo(ChronoUnit.HOURS);
        }
        return value.truncatedTo(ChronoUnit.MINUTES);
    }

    private static String formatBucket(LocalDateTime bucket, ChronoUnit unit) {
        if (unit == ChronoUnit.DAYS) {
            return bucket.format(DateTimeFormatter.ofPattern("dd/MM"));
        }
        if (unit == ChronoUnit.HOURS) {
            return bucket.format(DateTimeFormatter.ofPattern("HH:mm"));
        }
        return bucket.format(DateTimeFormatter.ofPattern("HH:mm"));
    }
}
