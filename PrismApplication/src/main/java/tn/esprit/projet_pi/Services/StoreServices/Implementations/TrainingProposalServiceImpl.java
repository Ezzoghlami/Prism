package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.StoreDto.training.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.StoreEntities.Categorie;
import tn.esprit.projet_pi.Entities.StoreEntities.Produit;
import tn.esprit.projet_pi.Entities.StoreEntities.TrainingProposal;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.CategorieRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.OrderItemRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.ProduitRepository;
import tn.esprit.projet_pi.Repositories.StoreRepositories.TrainingProposalRepository;
import tn.esprit.projet_pi.Services.StoreServices.StoreNotificationService;
import tn.esprit.projet_pi.Services.StoreServices.TrainingProposalService;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class TrainingProposalServiceImpl implements TrainingProposalService {

    private static final String TRAINING_SOURCE_TYPE = "TRAINING";
    private static final Logger log = LoggerFactory.getLogger(TrainingProposalServiceImpl.class);

    private final TrainingProposalRepository trainingProposalRepository;
    private final ProduitRepository produitRepository;
    private final CategorieRepository categorieRepository;
    private final OrderItemRepository orderItemRepository;
    private final StoreSecurityService storeSecurityService;
    private final StoreNotificationService storeNotificationService;
    private final UserRepository userRepository;
    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final TrainingModerationService trainingModerationService;
    private final String mailFrom;

    public TrainingProposalServiceImpl(
            TrainingProposalRepository trainingProposalRepository,
            ProduitRepository produitRepository,
            CategorieRepository categorieRepository,
            OrderItemRepository orderItemRepository,
            StoreSecurityService storeSecurityService,
            StoreNotificationService storeNotificationService,
            UserRepository userRepository,
            JavaMailSender mailSender,
            TemplateEngine templateEngine,
            TrainingModerationService trainingModerationService,
            @Value("${spring.mail.username:}") String mailFrom
    ) {
        this.trainingProposalRepository = trainingProposalRepository;
        this.produitRepository = produitRepository;
        this.categorieRepository = categorieRepository;
        this.orderItemRepository = orderItemRepository;
        this.storeSecurityService = storeSecurityService;
        this.storeNotificationService = storeNotificationService;
        this.userRepository = userRepository;
        this.mailSender = mailSender;
        this.templateEngine = templateEngine;
        this.trainingModerationService = trainingModerationService;
        this.mailFrom = mailFrom;
    }

    @Override
    @Transactional
    public TrainingProposalResponse createForTeacher(TrainingProposalRequest request) {
        User teacher = requireTeacher();
        validateProposalRequest(request);
        TrainingProposal row = TrainingProposal.builder()
                .teacher(teacher)
                .title(request.title().trim())
                .description(request.description().trim())
                .imageName(trimOrNull(request.imageName()))
                .price(request.price())
                .formatLabel(trimOrNull(request.formatLabel()))
                .packLabel(trimOrNull(request.packLabel()))
                .status(TrainingProposalStatus.PENDING)
                .build();
        applyAutomaticModeration(row, request);
        TrainingProposal saved = trainingProposalRepository.save(row);
        if (saved.getStatus() == TrainingProposalStatus.REJECTED) {
            notifyTeacherAutoRejected(saved);
        } else {
            notifyAdminsOnSubmit(saved);
            notifyTeacherSubmitted(saved);
        }
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrainingProposalResponse> listMine() {
        User teacher = requireTeacher();
        return trainingProposalRepository.findByTeacherIdOrderByCreatedAtDesc(teacher.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public TrainingProposalResponse updateMine(Integer id, TrainingProposalRequest request) {
        User teacher = requireTeacher();
        validateProposalRequest(request);
        TrainingProposal row = findMine(id, teacher.getId());
        if (row.getStatus() == TrainingProposalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approved training cannot be edited.");
        }
        row.setTitle(request.title().trim());
        row.setDescription(request.description().trim());
        row.setImageName(trimOrNull(request.imageName()));
        row.setPrice(request.price());
        row.setFormatLabel(trimOrNull(request.formatLabel()));
        row.setPackLabel(trimOrNull(request.packLabel()));
        row.setStatus(TrainingProposalStatus.PENDING);
        row.setRejectionReason(null);
        row.setReviewedAt(null);
        row.setReviewedBy(null);
        applyAutomaticModeration(row, request);
        TrainingProposal saved = trainingProposalRepository.save(row);
        if (saved.getStatus() == TrainingProposalStatus.REJECTED) {
            notifyTeacherAutoRejected(saved);
        } else {
            notifyAdminsOnSubmit(saved);
            notifyTeacherSubmitted(saved);
        }
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void deleteMine(Integer id) {
        User teacher = requireTeacher();
        TrainingProposal row = findMine(id, teacher.getId());
        if (row.getStatus() == TrainingProposalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Approved training cannot be deleted.");
        }
        trainingProposalRepository.delete(row);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrainingProposalResponse> listForAdmin(TrainingProposalStatus status) {
        storeSecurityService.requireAdmin();
        List<TrainingProposal> rows = (status == null)
                ? trainingProposalRepository.findAllByOrderByCreatedAtDesc()
                : trainingProposalRepository.findByStatusOrderByCreatedAtDesc(status);
        return rows.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public TrainingProposalResponse approve(Integer id) {
        User admin = requireAdmin();
        TrainingProposal row = findById(id);
        row.setStatus(TrainingProposalStatus.APPROVED);
        row.setRejectionReason(null);
        row.setReviewedBy(admin);
        row.setReviewedAt(LocalDateTime.now());

        Produit published = ensurePublishedProduct(row);
        row.setPublishedProductId(published.getId());
        TrainingProposal saved = trainingProposalRepository.save(row);
        notifyAdminsOnDecision(saved, admin, true);
        notifyTeacherDecision(saved, true);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public TrainingProposalResponse reject(Integer id, TrainingRejectRequest request) {
        User admin = requireAdmin();
        String reason = request == null ? null : trimOrNull(request.reason());
        if (reason == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rejection reason is required.");
        }
        TrainingProposal row = findById(id);
        row.setStatus(TrainingProposalStatus.REJECTED);
        row.setRejectionReason(reason);
        row.setReviewedBy(admin);
        row.setReviewedAt(LocalDateTime.now());
        TrainingProposal saved = trainingProposalRepository.save(row);
        notifyAdminsOnDecision(saved, admin, false);
        notifyTeacherDecision(saved, false);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public TeacherTrainingDashboardResponse getMyDashboard() {
        User teacher = requireTeacher();
        List<TrainingProposal> proposals = trainingProposalRepository.findByTeacherIdOrderByCreatedAtDesc(teacher.getId());

        Map<Integer, int[]> salesByProduct = new HashMap<>();
        for (Object[] row : orderItemRepository.salesBySellerProduct(teacher.getId())) {
            Integer productId = ((Number) row[0]).intValue();
            int qty = ((Number) row[1]).intValue();
            int amountInMilli = (int) Math.round(((Number) row[2]).doubleValue() * 1000d);
            salesByProduct.put(productId, new int[]{qty, amountInMilli});
        }

        Map<Integer, List<TrainingBuyerResponse>> buyersByProduct = new HashMap<>();
        for (Object[] row : orderItemRepository.buyersBySellerProduct(teacher.getId())) {
            Integer productId = ((Number) row[0]).intValue();
            Long buyerId = ((Number) row[1]).longValue();
            String firstname = String.valueOf(row[2] == null ? "" : row[2]);
            String lastname = String.valueOf(row[3] == null ? "" : row[3]);
            String email = String.valueOf(row[4] == null ? "" : row[4]);
            int qty = ((Number) row[5]).intValue();
            double amount = ((Number) row[6]).doubleValue();
            String fullName = (firstname + " " + lastname).trim();
            buyersByProduct.computeIfAbsent(productId, k -> new ArrayList<>())
                    .add(new TrainingBuyerResponse(buyerId, fullName, email, qty, amount));
        }

        int approved = 0;
        int pending = 0;
        int rejected = 0;
        int onSale = 0;
        int totalSales = 0;
        double totalRevenue = 0d;

        List<TeacherTrainingDashboardItemResponse> items = new ArrayList<>();
        for (TrainingProposal proposal : proposals) {
            if (proposal.getStatus() == TrainingProposalStatus.APPROVED) approved++;
            if (proposal.getStatus() == TrainingProposalStatus.PENDING) pending++;
            if (proposal.getStatus() == TrainingProposalStatus.REJECTED) rejected++;

            int productId = proposal.getPublishedProductId() == null ? -1 : proposal.getPublishedProductId();
            int salesCount = 0;
            double revenue = 0d;
            List<TrainingBuyerResponse> buyers = List.of();

            if (productId > 0) {
                onSale++;
                int[] data = salesByProduct.get(productId);
                if (data != null) {
                    salesCount = data[0];
                    revenue = data[1] / 1000d;
                }
                buyers = buyersByProduct.getOrDefault(productId, List.of());
            }

            totalSales += salesCount;
            totalRevenue += revenue;
            items.add(new TeacherTrainingDashboardItemResponse(
                    proposal.getId(),
                    proposal.getPublishedProductId(),
                    proposal.getTitle(),
                    proposal.getPrice(),
                    proposal.getStatus(),
                    proposal.getRejectionReason(),
                    salesCount,
                    revenue,
                    buyers
            ));
        }

        return new TeacherTrainingDashboardResponse(
                proposals.size(),
                approved,
                pending,
                rejected,
                onSale,
                totalSales,
                totalRevenue,
                items
        );
    }

    private TrainingProposal findById(Integer id) {
        return trainingProposalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Training proposal not found."));
    }

    private TrainingProposal findMine(Integer id, Long teacherId) {
        TrainingProposal row = findById(id);
        if (!Objects.equals(row.getTeacher().getId(), teacherId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed.");
        }
        return row;
    }

    private Produit ensurePublishedProduct(TrainingProposal proposal) {
        Produit product = null;
        if (proposal.getPublishedProductId() != null) {
            product = produitRepository.findById(proposal.getPublishedProductId()).orElse(null);
        }
        if (product == null && proposal.getId() != null) {
            List<Produit> mine = produitRepository.findBySellerIdOrderByUpdatedAtDesc(proposal.getTeacher().getId());
            product = mine.stream()
                    .filter(p -> TRAINING_SOURCE_TYPE.equalsIgnoreCase(p.getSourceType())
                            && Objects.equals(p.getSourceProposalId(), proposal.getId()))
                    .findFirst()
                    .orElse(null);
        }

        Categorie category = resolveTrainingCategory();
        if (product == null) {
            product = Produit.builder()
                    .libelle(proposal.getTitle())
                    .prix(proposal.getPrice())
                    .stock(999999)
                    .featured(false)
                    .ref(buildUniqueTrainingRef(proposal.getId(), proposal.getTitle()))
                    .imageName(proposal.getImageName())
                    .categorie(category)
                    .seller(proposal.getTeacher())
                    .sourceType(TRAINING_SOURCE_TYPE)
                    .sourceProposalId(proposal.getId())
                    .build();
        } else {
            product.setLibelle(proposal.getTitle());
            product.setPrix(proposal.getPrice());
            product.setStock(Math.max(product.getStock(), 0));
            product.setImageName(proposal.getImageName());
            product.setCategorie(category);
            product.setSeller(proposal.getTeacher());
            product.setSourceType(TRAINING_SOURCE_TYPE);
            product.setSourceProposalId(proposal.getId());
        }
        return produitRepository.save(product);
    }

    private Categorie resolveTrainingCategory() {
        return categorieRepository.findFirstByNomIgnoreCase("Training")
                .map(existing -> {
                    if (!existing.isActive()) {
                        existing.setActive(true);
                        return categorieRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> categorieRepository.save(Categorie.builder()
                        .nom("Training")
                        .isActive(true)
                        .build()));
    }

    private String buildUniqueTrainingRef(Integer proposalId, String title) {
        String base = "TRN-" + proposalId + "-" + sanitizeForRef(title);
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
            return "TRAINING";
        }
        String normalized = text.toUpperCase().replaceAll("[^A-Z0-9]+", "-");
        normalized = normalized.replaceAll("^-+", "").replaceAll("-+$", "");
        if (normalized.isBlank()) {
            return "TRAINING";
        }
        return normalized.length() > 18 ? normalized.substring(0, 18) : normalized;
    }

    private void validateProposalRequest(TrainingProposalRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request is required.");
        }
        if (trimOrNull(request.title()) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title is required.");
        }
        if (trimOrNull(request.description()) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description is required.");
        }
        if (request.price() == null || request.price() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Price must be >= 0.");
        }
    }

    private User requireTeacher() {
        User user = storeSecurityService.currentUser();
        if (user.getRole() != Role.ENSEIGNANT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher access required.");
        }
        return user;
    }

    private User requireAdmin() {
        User user = storeSecurityService.currentUser();
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access required.");
        }
        return user;
    }

    private TrainingProposalResponse toResponse(TrainingProposal row) {
        String teacherName = ((row.getTeacher().getPrenom() == null ? "" : row.getTeacher().getPrenom()) + " "
                + (row.getTeacher().getNom() == null ? "" : row.getTeacher().getNom())).trim();
        return new TrainingProposalResponse(
                row.getId(),
                row.getTeacher().getId(),
                teacherName,
                row.getTeacher().getEmail(),
                row.getTitle(),
                row.getDescription(),
                row.getImageName(),
                row.getPrice(),
                row.getFormatLabel(),
                row.getPackLabel(),
                row.getStatus(),
                row.getRejectionReason(),
                row.getPublishedProductId(),
                row.getCreatedAt(),
                row.getUpdatedAt(),
                row.getReviewedAt()
        );
    }

    private String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void notifyAdminsOnSubmit(TrainingProposal proposal) {
        String title = "New training proposal pending approval";
        String message = "Teacher " + proposal.getTeacher().getEmail() + " submitted training: " + proposal.getTitle();
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            storeNotificationService.notifyUser(admin, title, message, "TRAINING_SUBMITTED", proposal.getId(), null);
            sendEmailSafe(
                    admin.getEmail(),
                    "Academic Store - Training Approval Required",
                    "A new training proposal is pending approval.\n\n"
                            + "Title: " + proposal.getTitle() + "\n"
                            + "Teacher: " + proposal.getTeacher().getEmail() + "\n"
                            + "Proposal ID: " + proposal.getId(),
                    buildEmailTemplate("training-proposal-submitted", "Training Approval Required",
                            "A new training proposal is waiting for your review.",
                            List.of(
                                    "Title: " + proposal.getTitle(),
                                    "Teacher: " + proposal.getTeacher().getEmail(),
                                    "Proposal ID: " + proposal.getId()
                            ))
            );
        }
    }

    private void notifyTeacherSubmitted(TrainingProposal proposal) {
        User teacher = proposal.getTeacher();
        storeNotificationService.notifyUser(
                teacher,
                "Training proposal submitted",
                "Your training \"" + proposal.getTitle() + "\" is now pending admin approval.",
                "TRAINING_SUBMITTED",
                proposal.getId(),
                null
        );
        sendEmailSafe(
                teacher.getEmail(),
                "Academic Store - Proposal Submitted",
                "Your training proposal has been submitted successfully.\n\n"
                        + "Title: " + proposal.getTitle() + "\n"
                        + "Status: PENDING\n"
                        + "Proposal ID: " + proposal.getId(),
                buildEmailTemplate("training-proposal-submitted", "Proposal Submitted",
                        "Your training proposal was submitted successfully and is now pending admin review.",
                        List.of(
                                "Title: " + proposal.getTitle(),
                                "Status: PENDING",
                                "Proposal ID: " + proposal.getId()
                        ))
        );
    }

    private void notifyTeacherDecision(TrainingProposal proposal, boolean approved) {
        User teacher = proposal.getTeacher();
        if (approved) {
            storeNotificationService.notifyUser(
                    teacher,
                    "Training approved",
                    "Your training \"" + proposal.getTitle() + "\" was approved and published in marketplace.",
                    "TRAINING_APPROVED",
                    proposal.getId(),
                    null
            );
            sendEmailSafe(
                    teacher.getEmail(),
                    "Academic Store - Training Approved",
                    "Good news! Your training was approved.\n\n"
                            + "Title: " + proposal.getTitle() + "\n"
                            + "Status: APPROVED\n"
                            + "Published product ID: " + proposal.getPublishedProductId(),
                    buildEmailTemplate("training-proposal-approved", "Training Approved",
                            "Congratulations! Your training has been approved and published in the marketplace.",
                            List.of(
                                    "Title: " + proposal.getTitle(),
                                    "Status: APPROVED",
                                    "Published Product ID: " + proposal.getPublishedProductId()
                            ))
            );
            return;
        }
        storeNotificationService.notifyUser(
                teacher,
                "Training rejected",
                "Your training \"" + proposal.getTitle() + "\" was rejected. Reason: " + proposal.getRejectionReason(),
                "TRAINING_REJECTED",
                proposal.getId(),
                null
        );
        sendEmailSafe(
                teacher.getEmail(),
                "Academic Store - Training Rejected",
                "Your training proposal was rejected.\n\n"
                        + "Title: " + proposal.getTitle() + "\n"
                        + "Status: REJECTED\n"
                        + "Reason: " + proposal.getRejectionReason(),
                buildEmailTemplate("training-proposal-rejected", "Training Rejected",
                        "Your training proposal was rejected by an administrator.",
                        List.of(
                                "Title: " + proposal.getTitle(),
                                "Status: REJECTED",
                                "Reason: " + proposal.getRejectionReason()
                        ))
        );
    }

    private void notifyTeacherAutoRejected(TrainingProposal proposal) {
        User teacher = proposal.getTeacher();
        storeNotificationService.notifyUser(
                teacher,
                "Training auto-rejected by moderation",
                "Your training \"" + proposal.getTitle()
                        + "\" was automatically rejected due to inappropriate image or text content.",
                "TRAINING_REJECTED",
                proposal.getId(),
                null
        );
        sendEmailSafe(
                teacher.getEmail(),
                "Academic Store - Training Auto-Rejected",
                "Your training proposal was automatically rejected.\n\n"
                        + "Title: " + proposal.getTitle() + "\n"
                        + "Status: REJECTED\n"
                        + "Reason: " + proposal.getRejectionReason(),
                buildEmailTemplate("training-proposal-auto-rejected", "Training Auto-Rejected",
                        "Our automatic moderation detected inappropriate content in your submission.",
                        List.of(
                                "Title: " + proposal.getTitle(),
                                "Status: REJECTED",
                                "Reason: " + proposal.getRejectionReason()
                        ))
        );
    }

    private void notifyAdminsOnDecision(TrainingProposal proposal, User actor, boolean approved) {
        String action = approved ? "approved" : "rejected";
        String title = approved ? "Training approved" : "Training rejected";
        String message = "Proposal #" + proposal.getId() + " (" + proposal.getTitle() + ") was "
                + action + " by " + actor.getEmail() + ".";
        String type = approved ? "TRAINING_APPROVED" : "TRAINING_REJECTED";
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            storeNotificationService.notifyUser(admin, title, message, type, proposal.getId(), null);
        }
    }

    private void sendEmailSafe(String to, String subject, String plainBody, String htmlBody) {
        if (to == null || to.isBlank()) {
            log.warn("Training email skipped: empty recipient for subject={}", subject);
            return;
        }
        try {
            log.info("Training email sending start: to={}, subject={}", to, subject);
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            if (mailFrom != null && !mailFrom.isBlank()) {
                helper.setFrom(mailFrom);
            }
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(plainBody, htmlBody);
            mailSender.send(msg);
            log.info("Training email sending success: to={}, subject={}", to, subject);
        } catch (Exception e) {
            log.error("Training notification email failed to {} for subject {}: {}", to, subject, e.getMessage(), e);
        }
    }

    private String buildNotificationHtml(String heading, String intro, List<String> rows) {
        StringBuilder items = new StringBuilder();
        for (String row : rows) {
            items.append("<li style=\"margin:6px 0;\">").append(escapeHtml(row)).append("</li>");
        }
        return "<!doctype html><html><body style=\"font-family:Segoe UI,Arial,sans-serif;background:#f3f4f6;padding:24px;\">"
                + "<div style=\"max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;\">"
                + "<div style=\"background:#111827;color:#ffffff;padding:16px 20px;font-size:18px;font-weight:700;\">PRISM Academic Store</div>"
                + "<div style=\"padding:20px;color:#111827;\">"
                + "<h2 style=\"margin:0 0 10px 0;font-size:20px;\">" + escapeHtml(heading) + "</h2>"
                + "<p style=\"margin:0 0 14px 0;color:#374151;line-height:1.6;\">" + escapeHtml(intro) + "</p>"
                + "<ul style=\"margin:0 0 16px 18px;padding:0;color:#111827;\">" + items + "</ul>"
                + "<p style=\"margin:0;color:#6b7280;font-size:12px;\">This is an automated message from PRISM Academic Store.</p>"
                + "</div></div></body></html>";
    }

    private String buildEmailTemplate(String template, String heading, String intro, List<String> rows) {
        try {
            Context context = new Context();
            context.setVariable("heading", heading);
            context.setVariable("intro", intro);
            context.setVariable("rows", rows == null ? List.of() : rows);
            return templateEngine.process(template, context);
        } catch (Exception e) {
            log.warn("Training email template {} failed: {}", template, e.getMessage());
            return buildNotificationHtml(heading, intro, rows);
        }
    }

    private void applyAutomaticModeration(TrainingProposal row, TrainingProposalRequest request) {
        TrainingModerationService.ModerationResult moderation = trainingModerationService.moderate(request);
        if (moderation.pendingReview()) {
            row.setStatus(TrainingProposalStatus.PENDING);
            row.setReviewedAt(null);
            row.setReviewedBy(null);
            String pendingReason = "Automatic moderation pending admin review";
            if (moderation.reasons() != null && !moderation.reasons().isEmpty()) {
                pendingReason += " (" + String.join(", ", moderation.reasons()) + ")";
            }
            row.setRejectionReason(pendingReason);
            log.info("Training moderation decision=PENDING_REVIEW, source={}, reasons={}", moderation.source(), moderation.reasons());
            return;
        }
        if (!moderation.blocked()) {
            row.setStatus(TrainingProposalStatus.PENDING);
            row.setReviewedAt(null);
            row.setReviewedBy(null);
            row.setRejectionReason(null);
            log.info("Training moderation decision=CLEAN, source={}, score={}", moderation.source(), moderation.score());
            return;
        }

        String reason = "Automatic moderation: inappropriate image/text content detected";
        if (moderation.reasons() != null && !moderation.reasons().isEmpty()) {
            reason += " (" + String.join(", ", moderation.reasons()) + ")";
        }
        row.setStatus(TrainingProposalStatus.REJECTED);
        row.setRejectionReason(reason);
        row.setReviewedAt(LocalDateTime.now());
        row.setReviewedBy(null);
        log.info("Training moderation decision=BLOCKED, source={}, score={}, reasons={}",
                moderation.source(), moderation.score(), moderation.reasons());
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
