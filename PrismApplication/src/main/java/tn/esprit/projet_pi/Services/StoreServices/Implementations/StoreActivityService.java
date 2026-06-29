package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.Config.MaraneConfig.StoreAdminRealtimeWebSocketHandler;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.AnalyticsLabelValueResponse;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.AnalyticsOnlineClientResponse;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.StoreRealtimePresenceResponse;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreDailyVisitor;
import tn.esprit.projet_pi.Entities.StoreEntities.StorePageViewEvent;
import tn.esprit.projet_pi.Entities.StoreEntities.StoreUserActivity;
import tn.esprit.projet_pi.Repositories.StoreRepositories.StoreDailyVisitorRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.StorePageViewEventRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.StoreUserActivityRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class StoreActivityService {
    private static final int ONLINE_WINDOW_SECONDS = 60;
    private static final Pattern PRODUCT_ID_PATTERN = Pattern.compile("(?i)(?:product|products)/([0-9]+)");

    private final StoreUserActivityRepository storeUserActivityRepository;
    private final StoreDailyVisitorRepository storeDailyVisitorRepository;
    private final StorePageViewEventRepository storePageViewEventRepository;
    private final ProduitRepository produitRepository;
    private final StoreSecurityService storeSecurityService;
    private final StoreAdminRealtimeWebSocketHandler realtimeWebSocketHandler;

    public StoreActivityService(
            StoreUserActivityRepository storeUserActivityRepository,
            StoreDailyVisitorRepository storeDailyVisitorRepository,
            StorePageViewEventRepository storePageViewEventRepository,
            ProduitRepository produitRepository,
            StoreSecurityService storeSecurityService,
            StoreAdminRealtimeWebSocketHandler realtimeWebSocketHandler
    ) {
        this.storeUserActivityRepository = storeUserActivityRepository;
        this.storeDailyVisitorRepository = storeDailyVisitorRepository;
        this.storePageViewEventRepository = storePageViewEventRepository;
        this.produitRepository = produitRepository;
        this.storeSecurityService = storeSecurityService;
        this.realtimeWebSocketHandler = realtimeWebSocketHandler;
    }

    @Transactional
    public void recordHeartbeat(String sessionId, String path) {
        User user = storeSecurityService.currentUser();
        LocalDateTime now = LocalDateTime.now();
        StoreUserActivity activity = storeUserActivityRepository.findByUserIdAndSessionId(user.getId(), sessionId)
                .orElseGet(() -> StoreUserActivity.builder()
                        .userId(user.getId())
                        .sessionId(sessionId)
                        .firstSeenAt(now)
                        .build());

        activity.setUserEmail(safe(user.getEmail(), "unknown@local"));
        activity.setUserName(buildUserName(user));
        activity.setUserRole(user.getRole() == null ? "" : user.getRole().name());
        activity.setCurrentPath(safe(path, "/store"));
        activity.setLastSeenAt(now);
        storeUserActivityRepository.save(activity);
        storePageViewEventRepository.save(StorePageViewEvent.builder()
                .userId(user.getId())
                .sessionId(sessionId)
                .path(activity.getCurrentPath())
                .productId(extractProductId(activity.getCurrentPath()).orElse(null))
                .productName(resolveProductName(extractProductId(activity.getCurrentPath()).orElse(null)))
                .eventAt(now)
                .build());

        LocalDate today = now.toLocalDate();
        if (storeDailyVisitorRepository.findByUserIdAndVisitDate(user.getId(), today).isEmpty()) {
            storeDailyVisitorRepository.save(StoreDailyVisitor.builder()
                    .userId(user.getId())
                    .userEmail(safe(user.getEmail(), "unknown@local"))
                    .userName(buildUserName(user))
                    .visitDate(today)
                    .firstSeenAt(now)
                    .build());
        }
        pushRealtimeSnapshot();
    }

    @Transactional(readOnly = true)
    public List<AnalyticsOnlineClientResponse> getOnlineClients() {
        LocalDateTime threshold = LocalDateTime.now().minusSeconds(ONLINE_WINDOW_SECONDS);
        Map<Long, Set<String>> sessionsByUser = new HashMap<>();
        Map<Long, StoreUserActivity> latestByUser = new HashMap<>();
        for (StoreUserActivity activity : storeUserActivityRepository.findByLastSeenAtAfterOrderByLastSeenAtDesc(threshold)) {
            sessionsByUser.computeIfAbsent(activity.getUserId(), id -> new HashSet<>()).add(activity.getSessionId());
            StoreUserActivity previous = latestByUser.get(activity.getUserId());
            if (previous == null || activity.getLastSeenAt().isAfter(previous.getLastSeenAt())) {
                latestByUser.put(activity.getUserId(), activity);
            }
        }
        return latestByUser.values().stream()
                .sorted(Comparator.comparing(StoreUserActivity::getLastSeenAt).reversed())
                .map(a -> new AnalyticsOnlineClientResponse(
                        a.getUserId(),
                        a.getUserName(),
                        a.getUserEmail(),
                        a.getUserRole(),
                        a.getCurrentPath(),
                        a.getLastSeenAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnalyticsLabelValueResponse> getDailyVisitorsTrend(int days) {
        int safeDays = Math.max(7, Math.min(days, 365));
        LocalDate start = LocalDate.now().minusDays(safeDays - 1L);
        LocalDate end = LocalDate.now();

        Map<LocalDate, Long> counts = new HashMap<>();
        for (Object[] row : storeDailyVisitorRepository.countDistinctVisitorsByDayBetween(start, end)) {
            LocalDate date = (LocalDate) row[0];
            Long value = (Long) row[1];
            counts.put(date, value);
        }

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM", Locale.FRANCE);
        List<AnalyticsLabelValueResponse> trend = new ArrayList<>();
        for (int i = 0; i < safeDays; i++) {
            LocalDate d = start.plusDays(i);
            trend.add(new AnalyticsLabelValueResponse(d.format(fmt), counts.getOrDefault(d, 0L)));
        }
        return trend;
    }

    @Transactional(readOnly = true)
    public StoreRealtimePresenceResponse buildRealtimeSnapshot() {
        LocalDateTime threshold = LocalDateTime.now().minusSeconds(ONLINE_WINDOW_SECONDS);
        Map<Long, Set<String>> sessionsByUser = new HashMap<>();
        Map<Long, StoreUserActivity> latestByUser = new HashMap<>();
        for (StoreUserActivity activity : storeUserActivityRepository.findByLastSeenAtAfterOrderByLastSeenAtDesc(threshold)) {
            sessionsByUser.computeIfAbsent(activity.getUserId(), id -> new HashSet<>()).add(activity.getSessionId());
            StoreUserActivity previous = latestByUser.get(activity.getUserId());
            if (previous == null || activity.getLastSeenAt().isAfter(previous.getLastSeenAt())) {
                latestByUser.put(activity.getUserId(), activity);
            }
        }
        List<AnalyticsOnlineClientResponse> online = latestByUser.values().stream()
                .sorted(Comparator.comparing(StoreUserActivity::getLastSeenAt).reversed())
                .map(a -> new AnalyticsOnlineClientResponse(
                        a.getUserId(),
                        a.getUserName(),
                        a.getUserEmail(),
                        a.getUserRole(),
                        a.getCurrentPath(),
                        a.getLastSeenAt()
                ))
                .toList();
        return new StoreRealtimePresenceResponse(sessionsByUser.size(), online, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public long getOnlineVisitorsCount() {
        LocalDateTime threshold = LocalDateTime.now().minusSeconds(ONLINE_WINDOW_SECONDS);
        Map<Long, Set<String>> sessionsByUser = new LinkedHashMap<>();
        for (StoreUserActivity activity : storeUserActivityRepository.findByLastSeenAtAfterOrderByLastSeenAtDesc(threshold)) {
            sessionsByUser.computeIfAbsent(activity.getUserId(), id -> new HashSet<>()).add(activity.getSessionId());
        }
        return sessionsByUser.size();
    }

    @Scheduled(fixedDelay = 10000)
    public void scheduledRealtimeBroadcast() {
        pushRealtimeSnapshot();
    }

    public void pushRealtimeSnapshot() {
        realtimeWebSocketHandler.broadcast(buildRealtimeSnapshot());
    }

    private static String safe(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }

    private static String buildUserName(User user) {
        String name = ((user.getPrenom() == null ? "" : user.getPrenom()) + " " + (user.getNom() == null ? "" : user.getNom())).trim();
        if (name.isBlank()) {
            return safe(user.getEmail(), "Unknown User");
        }
        return name;
    }

    private Optional<Integer> extractProductId(String path) {
        if (path == null || path.isBlank()) {
            return Optional.empty();
        }
        Matcher matcher = PRODUCT_ID_PATTERN.matcher(path);
        if (!matcher.find()) {
            return Optional.empty();
        }
        try {
            return Optional.of(Integer.parseInt(matcher.group(1)));
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }

    private String resolveProductName(Integer productId) {
        if (productId == null) {
            return null;
        }
        return produitRepository.findById(productId)
                .map(p -> p.getLibelle())
                .filter(n -> n != null && !n.isBlank())
                .orElse("Product #" + productId);
    }
}
