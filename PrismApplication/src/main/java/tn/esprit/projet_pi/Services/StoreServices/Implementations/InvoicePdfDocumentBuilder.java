package tn.esprit.projet_pi.Services.StoreServices.Implementations;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.PdfPCell;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoiceLineSnapshot;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoiceOrderSnapshot;
import tn.esprit.projet_pi.DTO.StoreDto.invoice.InvoicePdfResolved;

import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class InvoicePdfDocumentBuilder {

    private InvoicePdfDocumentBuilder() {
    }

    public static void writePdf(
            OutputStream outputStream,
            InvoiceOrderSnapshot order,
            List<InvoiceLineSnapshot> lines,
            InvoicePdfResolved cfg
    ) throws Exception {
        Document document = new Document(PageSize.A4, 40, 40, 40, 40);
        PdfWriter.getInstance(document, outputStream);
        document.open();

        Font titleFont = new Font(Font.FontFamily.HELVETICA, 18, Font.BOLD);
        Font sectionFont = new Font(Font.FontFamily.HELVETICA, 11, Font.BOLD);
        Font normal = new Font(Font.FontFamily.HELVETICA, 10, Font.NORMAL);
        Font small = new Font(Font.FontFamily.HELVETICA, 8, Font.NORMAL);
        Font bigBold = new Font(Font.FontFamily.HELVETICA, 12, Font.BOLD);

        PdfPTable header = new PdfPTable(new float[]{2.2f, 2.8f});
        header.setWidthPercentage(100);
        header.setSpacingAfter(16f);

        PdfPCell logoCell = new PdfPCell();
        logoCell.setBorder(PdfPCell.NO_BORDER);
        logoCell.setVerticalAlignment(Element.ALIGN_TOP);
        logoCell.setPadding(0);
        addLogo(logoCell, cfg, titleFont);
        header.addCell(logoCell);

        PdfPCell companyCell = new PdfPCell();
        companyCell.setBorder(PdfPCell.NO_BORDER);
        companyCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        companyCell.addElement(new Paragraph(cfg.companyName(), titleFont));
        if (notBlank(cfg.companyLine1())) companyCell.addElement(new Paragraph(cfg.companyLine1(), normal));
        if (notBlank(cfg.companyLine2())) companyCell.addElement(new Paragraph(cfg.companyLine2(), normal));
        if (notBlank(cfg.companyWebsite())) companyCell.addElement(new Paragraph(cfg.companyWebsite(), normal));
        if (notBlank(cfg.matriculeFiscal())) companyCell.addElement(new Paragraph("MF : " + cfg.matriculeFiscal(), small));
        if (notBlank(cfg.companyEmail())) companyCell.addElement(new Paragraph(cfg.companyEmail(), small));
        if (notBlank(cfg.companyPhone())) companyCell.addElement(new Paragraph(cfg.companyPhone(), small));
        Paragraph invoiceTitle = new Paragraph("INVOICE", new Font(Font.FontFamily.HELVETICA, 14, Font.BOLD));
        invoiceTitle.setSpacingBefore(8f);
        invoiceTitle.setAlignment(Element.ALIGN_RIGHT);
        companyCell.addElement(invoiceTitle);
        header.addCell(companyCell);
        document.add(header);

        String invoicePrefix = notBlank(cfg.invoicePrefix()) ? cfg.invoicePrefix() : "INV";
        document.add(new Paragraph("No. " + invoicePrefix + "-" + order.id() + " — Order #" + order.id(), sectionFont));
        document.add(new Paragraph(
                "Date: " + order.createdAt().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", Locale.ENGLISH))
                        + " — Order status: " + order.status().name(),
                normal
        ));
        if (cfg.showPaymentDetails()) {
            String paymentLabel = notBlank(order.paymentMethod()) ? order.paymentMethod() : cfg.defaultPaymentLabel();
            document.add(new Paragraph(
                    "Payment: " + safe(paymentLabel) + " — Payment status: " + safe(order.paymentStatus()),
                    normal
            ));
        }
        document.add(new Paragraph(" "));

        document.add(new Paragraph("Billing / Shipping", sectionFont));
        document.add(new Paragraph(order.firstname() + " " + order.lastname(), normal));
        document.add(new Paragraph(order.email(), normal));
        document.add(new Paragraph(order.tel(), normal));
        document.add(new Paragraph(order.adresse() + ", " + order.city(), normal));
        document.add(new Paragraph(" "));

        String cur = cfg.currencyLabel();
        PdfPTable table = new PdfPTable(6);
        table.setWidthPercentage(100);
        table.setWidths(new float[]{3.5f, 1f, 1.4f, 1.2f, 1.4f, 1.8f});
        table.setSpacingBefore(6f);

        addHeaderCell(table, "Product / Description", sectionFont);
        addHeaderCell(table, "Qty", sectionFont);
        addHeaderCell(table, "Unit Price Excl. VAT (" + cur + ")", sectionFont);
        addHeaderCell(table, "VAT", sectionFont);
        addHeaderCell(table, "Unit Price Incl. VAT (" + cur + ")", sectionFont);
        addHeaderCell(table, "Total Incl. VAT (" + cur + ")", sectionFont);

        for (InvoiceLineSnapshot it : lines) {
            table.addCell(cell(formatLineLabel(it.libelle()), normal));
            table.addCell(cell(String.valueOf(it.quantite()), normal));
            table.addCell(cell(String.format(Locale.ENGLISH, "%.3f", it.unitPriceHt()), normal));
            table.addCell(cell(String.format(Locale.ENGLISH, "%.1f%%", it.vatRatePercent()), normal));
            table.addCell(cell(String.format(Locale.ENGLISH, "%.3f", it.unitPriceTtc()), normal));
            table.addCell(cell(String.format(Locale.ENGLISH, "%.3f", it.lineTotalTtc()), normal));
        }
        document.add(table);
        document.add(new Paragraph(" "));

        BigDecimal subtotalHt = BigDecimal.ZERO;
        BigDecimal totalTva = BigDecimal.ZERO;
        BigDecimal totalTtc = BigDecimal.ZERO;
        for (InvoiceLineSnapshot line : lines) {
            BigDecimal qty = BigDecimal.valueOf(line.quantite());
            subtotalHt = subtotalHt.add(BigDecimal.valueOf(line.unitPriceHt()).multiply(qty));
            totalTva = totalTva.add(BigDecimal.valueOf(line.unitTva()).multiply(qty));
            totalTtc = totalTtc.add(BigDecimal.valueOf(line.lineTotalTtc()));
        }
        subtotalHt = subtotalHt.setScale(3, RoundingMode.HALF_UP);
        totalTva = totalTva.setScale(3, RoundingMode.HALF_UP);
        totalTtc = totalTtc.setScale(3, RoundingMode.HALF_UP);

        PdfPTable totals = new PdfPTable(2);
        totals.setWidthPercentage(55);
        totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
        totals.setWidths(new float[]{3f, 2f});

        totals.addCell(totalLabelCell("Subtotal Excl. VAT (" + cur + ")", sectionFont));
        totals.addCell(totalValueCell(fmtMoney(subtotalHt), normal));
        if (cfg.showVatBreakdown()) {
            totals.addCell(totalLabelCell("Total VAT (" + cur + ")", sectionFont));
            totals.addCell(totalValueCell(fmtMoney(totalTva), normal));
        }
        totals.addCell(totalLabelCell("Grand Total Incl. VAT (" + cur + ")", sectionFont));
        totals.addCell(totalValueCell(fmtMoney(totalTtc), bigBold));

        document.add(totals);
        document.add(new Paragraph(" "));

        if (notBlank(cfg.footerNotes())) {
            for (String line : cfg.footerNotes().split("\\r?\\n")) {
                if (!line.isBlank()) document.add(new Paragraph(line.trim(), normal));
            }
            document.add(new Paragraph(" "));
        }

        if (cfg.showLegalNote() && notBlank(cfg.customLegalText())) {
            document.add(new Paragraph(cfg.customLegalText(), small));
        } else if (cfg.showLegalNote()) {
            Paragraph legal = new Paragraph(
                    "Amounts are expressed in " + cur + ". Grand total includes VAT at "
                            + cfg.vatRatePercent().stripTrailingZeros().toPlainString()
                            + "% (tax regime must be adapted to your situation).",
                    small
            );
            document.add(legal);
        }
        document.add(new Paragraph(" "));
        document.add(new Paragraph(cfg.thankYouMessage(), normal));

        if (cfg.showSignature()) {
            document.add(new Paragraph(" "));
            PdfPTable signTable = new PdfPTable(2);
            signTable.setWidthPercentage(100);
            signTable.setWidths(new float[]{3f, 2f});
            PdfPCell empty = new PdfPCell(new Phrase(""));
            empty.setBorder(PdfPCell.NO_BORDER);
            signTable.addCell(empty);
            PdfPCell sign = new PdfPCell();
            sign.setBorder(PdfPCell.NO_BORDER);
            sign.setHorizontalAlignment(Element.ALIGN_RIGHT);
            addStamp(sign, cfg);
            addSignature(sign, cfg, normal, small);
            signTable.addCell(sign);
            document.add(signTable);
        }

        document.close();
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private static void addLogo(PdfPCell targetCell, InvoicePdfResolved cfg, Font fallbackFont) {
        if (!cfg.showCompanyLogo()) {
            targetCell.addElement(new Paragraph(cfg.companyName(), fallbackFont));
            return;
        }
        String path = cfg.logoClasspath();
        if (path == null || path.isBlank()) {
            targetCell.addElement(new Paragraph(cfg.companyName(), fallbackFont));
            return;
        }
        try {
            byte[] bytes = readImageBytes(path);
            if (bytes == null || bytes.length == 0) {
                targetCell.addElement(new Paragraph(cfg.companyName(), fallbackFont));
                return;
            }
            Image img = Image.getInstance(bytes);
            img.scaleToFit(140f, 56f);
            img.setAlignment(Element.ALIGN_LEFT);
            targetCell.addElement(img);
        } catch (Exception e) {
            targetCell.addElement(new Paragraph(cfg.companyName(), fallbackFont));
        }
    }

    private static void addSignature(PdfPCell targetCell, InvoicePdfResolved cfg, Font fallbackFont, Font metaFont) {
        try {
            byte[] signatureBytes = readImageBytes(cfg.signatureDataUrl());
            if ((signatureBytes == null || signatureBytes.length == 0) && notBlank(cfg.signatureImageClasspath())) {
                signatureBytes = readImageBytes(cfg.signatureImageClasspath());
            }
            if (signatureBytes != null && signatureBytes.length > 0) {
                Image img = Image.getInstance(signatureBytes);
                img.scaleToFit(120f, 48f);
                img.setAlignment(Element.ALIGN_RIGHT);
                targetCell.addElement(img);
                addDigitalSignatureMeta(targetCell, cfg, metaFont);
                return;
            }
        } catch (Exception ignored) {
        }
        Paragraph fallback = new Paragraph(notBlank(cfg.signatureText()) ? cfg.signatureText() : "Signature", fallbackFont);
        fallback.setAlignment(Element.ALIGN_RIGHT);
        targetCell.addElement(fallback);
        addDigitalSignatureMeta(targetCell, cfg, metaFont);
    }

    private static void addDigitalSignatureMeta(PdfPCell targetCell, InvoicePdfResolved cfg, Font font) {
        if (!notBlank(cfg.signatureSignedBy()) || cfg.signatureSignedAt() == null) {
            return;
        }
        String signedAt = cfg.signatureSignedAt().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", Locale.ENGLISH));
        Paragraph meta = new Paragraph("Digitally signed by " + cfg.signatureSignedBy() + " on " + signedAt, font);
        meta.setAlignment(Element.ALIGN_RIGHT);
        targetCell.addElement(meta);
    }

    private static void addStamp(PdfPCell targetCell, InvoicePdfResolved cfg) {
        String path = cfg.stampImageClasspath();
        if (path == null || path.isBlank()) {
            return;
        }
        try {
            byte[] bytes = readImageBytes(path);
            if (bytes == null || bytes.length == 0) {
                return;
            }
            Image img = Image.getInstance(bytes);
            img.scaleToFit(84f, 84f);
            img.setAlignment(Element.ALIGN_RIGHT);
            targetCell.addElement(img);
        } catch (Exception ignored) {
        }
    }

    private static byte[] readImageBytes(String source) throws Exception {
        String s = source == null ? "" : source.trim();
        if (s.isBlank()) {
            return null;
        }
        if (s.startsWith("data:image/") && s.contains(";base64,")) {
            String base64 = s.substring(s.indexOf(";base64,") + 8);
            return Base64.getDecoder().decode(base64);
        }
        String classpathPath = s.startsWith("/") ? s : "/" + s;
        try (InputStream is = InvoicePdfDocumentBuilder.class.getResourceAsStream(classpathPath)) {
            if (is != null) {
                return is.readAllBytes();
            }
        }
        try {
            Path fsPath = Path.of(s);
            if (Files.exists(fsPath)) {
                return Files.readAllBytes(fsPath);
            }
            if (!fsPath.isAbsolute()) {
                Path uploadsPath = Path.of("uploads").resolve(s).normalize();
                if (Files.exists(uploadsPath)) {
                    return Files.readAllBytes(uploadsPath);
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setPadding(6);
        c.setBackgroundColor(new BaseColor(245, 245, 250));
        table.addCell(c);
    }

    private static PdfPCell cell(String text, Font font) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setPadding(5);
        return c;
    }

    private static PdfPCell totalLabelCell(String text, Font font) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setBorder(PdfPCell.NO_BORDER);
        c.setPadding(4);
        c.setHorizontalAlignment(Element.ALIGN_RIGHT);
        return c;
    }

    private static PdfPCell totalValueCell(String text, Font font) {
        PdfPCell c = new PdfPCell(new Phrase(text, font));
        c.setBorder(PdfPCell.NO_BORDER);
        c.setPadding(4);
        c.setHorizontalAlignment(Element.ALIGN_RIGHT);
        return c;
    }

    private static String fmtMoney(BigDecimal v) {
        return String.format(Locale.ENGLISH, "%.3f", v);
    }

    private static String safe(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    private static String formatLineLabel(String label) {
        if (!notBlank(label)) {
            return "-";
        }
        String normalized = label.replace("\r\n", "\n").replace('\r', '\n').trim();
        if (normalized.isEmpty()) {
            return "-";
        }
        if (normalized.contains("\n")) {
            return normalized;
        }
        if (!normalized.contains("|") && !normalized.contains(";") && !normalized.contains(",")) {
            return normalized;
        }
        List<String> parts = splitLabelParts(normalized);
        if (parts.isEmpty()) {
            return normalized;
        }
        StringBuilder builder = new StringBuilder(parts.get(0));
        for (int i = 1; i < parts.size(); i++) {
            builder.append('\n').append("- ").append(parts.get(i));
        }
        return builder.toString();
    }

    private static List<String> splitLabelParts(String label) {
        List<String> parts = new ArrayList<>();
        for (String piece : label.split("\\s*[|;,]\\s*")) {
            String item = piece == null ? "" : piece.trim();
            if (!item.isBlank()) {
                parts.add(item);
            }
        }
        return parts;
    }
}
