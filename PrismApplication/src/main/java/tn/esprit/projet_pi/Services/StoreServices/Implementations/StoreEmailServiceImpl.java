package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfResolved;
import tn.esprit.projet_pi.Entities.StoreEntities.Commande;
import tn.esprit.projet_pi.Services.StoreServices.InvoicePdfConfigService;
import tn.esprit.projet_pi.Services.StoreServices.InvoiceService;
import tn.esprit.projet_pi.Services.StoreServices.StoreEmailService;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class StoreEmailServiceImpl implements StoreEmailService {

    private static final Logger log = LoggerFactory.getLogger(StoreEmailServiceImpl.class);
    private static final DateTimeFormatter ORDER_DATE_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withLocale(Locale.ENGLISH);

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final InvoicePdfConfigService invoicePdfConfigService;
    private final InvoiceService invoiceService;

    public StoreEmailServiceImpl(
            JavaMailSender mailSender,
            TemplateEngine templateEngine,
            InvoicePdfConfigService invoicePdfConfigService,
            InvoiceService invoiceService
    ) {
        this.mailSender = mailSender;
        this.templateEngine = templateEngine;
        this.invoicePdfConfigService = invoicePdfConfigService;
        this.invoiceService = invoiceService;
    }

    @Override
    public void sendOrderPaid(Commande order) {
        try {
            InvoicePdfResolved cfg = invoicePdfConfigService.resolveForGeneration();

            String company = StringUtils.hasText(cfg.companyName()) ? cfg.companyName() : "PRISM";
            String currency = StringUtils.hasText(cfg.currencyLabel()) ? cfg.currencyLabel() : "TND";
            String totalFormatted = String.format(Locale.ENGLISH, "%.2f %s", order.getTotal(), currency);
            String fullName = order.getFirstname() + " " + order.getLastname();
            ClassPathResource logoResource = resolveLogoResource(cfg.logoClasspath());

            Context ctx = new Context();
            ctx.setVariable("name", fullName);
            ctx.setVariable("orderId", order.getId());
            ctx.setVariable("totalFormatted", totalFormatted);
            ctx.setVariable("orderDateFormatted", order.getCreatedAt() != null
                    ? ORDER_DATE_FMT.format(order.getCreatedAt()) : "—");
            ctx.setVariable("companyName", company);
            ctx.setVariable("companyLine1", cfg.companyLine1());
            ctx.setVariable("companyLine2", cfg.companyLine2());
            ctx.setVariable("thankYouMessage", cfg.thankYouMessage());
            ctx.setVariable("companyEmail", cfg.companyEmail());
            ctx.setVariable("companyPhone", cfg.companyPhone());
            ctx.setVariable("matriculeFiscal", cfg.matriculeFiscal());
            ctx.setVariable("footerNotes", cfg.footerNotes());
            ctx.setVariable("customLegalText", cfg.customLegalText());
            ctx.setVariable("hasLogo", logoResource != null);
            String html = templateEngine.process("order-paid", ctx);

            String plain = String.format(
                    Locale.ENGLISH,
                    "Hello %s,%n%nYour order #%s is confirmed (total: %s).%nThe PDF invoice is attached.%n%n— %s",
                    fullName, order.getId(), totalFormatted, company
            );

            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setTo(order.getEmail());
            helper.setSubject(company + " — Order #" + order.getId() + " confirmed");
            helper.setText(plain, html);

            if (logoResource != null) {
                helper.addInline("invoiceLogo", logoResource);
            }

            String invoiceFile = order.getInvoiceFileName();
            if (StringUtils.hasText(invoiceFile)) {
                try {
                    Resource pdf = invoiceService.loadInvoice(invoiceFile);
                    helper.addAttachment("order-invoice-" + order.getId() + ".pdf", pdf);
                } catch (Exception e) {
                    log.warn("Cannot attach invoice for order {}: {}", order.getId(), e.getMessage());
                }
            }

            mailSender.send(msg);
        } catch (Exception e) {
            log.warn("Order paid email failed: {}", e.getMessage());
        }
    }

    private static ClassPathResource resolveLogoResource(String logoClasspath) {
        if (!StringUtils.hasText(logoClasspath)) {
            return null;
        }
        try {
            String path = logoClasspath.startsWith("/") ? logoClasspath.substring(1) : logoClasspath;
            ClassPathResource logo = new ClassPathResource(path);
            return logo.exists() ? logo : null;
        } catch (Exception e) {
            return null;
        }
    }
}
