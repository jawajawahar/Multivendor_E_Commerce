package com.hashnate.marketplace.vendor.service;

import com.hashnate.marketplace.common.dto.VendorDto;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Sends asynchronous HTML notifications via local Postfix MTA for vendor onboarding.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class VendorEmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:jawajawaharsha@gmail.com}")
    private String fromAddress;

    @Value("${app.mail.admin-email:jawajawaharsha@gmail.com}")
    private String adminEmail;

    @Value("${app.mail.admin-portal-url:https://jawa-market.duckdns.org/admin/vendors}")
    private String adminPortalUrl;

    @Async
    public void sendNewApplicationNotification(VendorDto vendor) {
        if (vendor == null) {
            return;
        }
        sendAdminAlert(vendor);
        sendApplicantConfirmation(vendor);
    }

    private void sendAdminAlert(VendorDto vendor) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromAddress, "Jawa Market Marketplace");
            helper.setTo(adminEmail);
            if (vendor.getBusinessEmail() != null && !vendor.getBusinessEmail().isBlank()) {
                helper.setReplyTo(vendor.getBusinessEmail());
            }
            helper.setSubject("New Vendor Application: " + safeText(vendor.getStoreName()));
            helper.setText(buildAdminHtml(vendor), true);

            mailSender.send(message);
            log.info("Sent admin vendor application alert for vendorId={} store={}", vendor.getId(), vendor.getStoreName());
        } catch (Exception ex) {
            log.error("Failed to send admin vendor alert for vendorId={}: {}", vendor.getId(), ex.getMessage(), ex);
        }
    }

    private void sendApplicantConfirmation(VendorDto vendor) {
        if (vendor.getBusinessEmail() == null || vendor.getBusinessEmail().isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromAddress, "Jawa Market Marketplace");
            helper.setTo(vendor.getBusinessEmail());
            helper.setSubject("Application Received — " + safeText(vendor.getStoreName()));
            helper.setText(buildApplicantHtml(vendor), true);

            mailSender.send(message);
            log.info("Sent applicant confirmation email to {} for vendorId={}", vendor.getBusinessEmail(), vendor.getId());
        } catch (Exception ex) {
            log.warn("Failed to send applicant confirmation email to {}: {}", vendor.getBusinessEmail(), ex.getMessage());
        }
    }

    private String buildAdminHtml(VendorDto v) {
        String storeName = esc(v.getStoreName());
        String slug = esc(v.getStoreSlug());
        String email = esc(v.getBusinessEmail());
        String phone = esc(v.getBusinessPhone());
        String desc = esc(v.getDescription() != null && !v.getDescription().isBlank()
                ? v.getDescription()
                : "No description provided.");
        String status = esc(v.getStatus() != null ? v.getStatus().name() : "PENDING_APPROVAL");
        String submittedAt = ZonedDateTime.now(ZoneId.of("Asia/Colombo"))
                .format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a z"));
        String portalUrl = esc(adminPortalUrl);

        return """
                <!DOCTYPE html>
                <html>
                <body style="margin:0;padding:24px;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
                  <table width="100%%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
                    <tr>
                      <td style="background:#0f172a;padding:22px 28px;color:#ffffff;">
                        <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#93c5fd;font-weight:600;">Jawa Market · Admin Alert</div>
                        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;">New Vendor Application Received</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 28px;">
                        <p style="margin:0 0 18px;font-size:14px;color:#374151;line-height:1.5;">
                          A new seller has applied to join the marketplace and is awaiting your review.
                        </p>
                        <table width="100%%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;background:#f9fafb;border-radius:8px;">
                          <tr>
                            <td style="width:150px;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Application ID</td>
                            <td style="color:#111827;font-weight:600;border-bottom:1px solid #e5e7eb;">#%s</td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Store Name</td>
                            <td style="color:#111827;font-weight:700;border-bottom:1px solid #e5e7eb;">%s</td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Store Slug</td>
                            <td style="color:#374151;border-bottom:1px solid #e5e7eb;">%s</td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Business Email</td>
                            <td style="color:#1d4ed8;border-bottom:1px solid #e5e7eb;"><a href="mailto:%s" style="color:#1d4ed8;text-decoration:none;">%s</a></td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Phone</td>
                            <td style="color:#111827;border-bottom:1px solid #e5e7eb;">%s</td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Status</td>
                            <td style="border-bottom:1px solid #e5e7eb;"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:600;">%s</span></td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb;">Submitted</td>
                            <td style="color:#374151;border-bottom:1px solid #e5e7eb;">%s</td>
                          </tr>
                          <tr>
                            <td style="color:#6b7280;font-weight:600;vertical-align:top;">Description</td>
                            <td style="color:#374151;line-height:1.5;">%s</td>
                          </tr>
                        </table>

                        <div style="margin-top:24px;text-align:center;">
                          <a href="%s" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">
                            Review &amp; Approve in Admin Console
                          </a>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:14px 28px;background:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
                        Sent automatically via Jawa Market Postfix Mail Server · Reply directly to contact the applicant.
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(
                v.getId() != null ? v.getId() : "-",
                storeName,
                slug,
                email, email,
                phone,
                status,
                esc(submittedAt),
                desc,
                portalUrl
        );
    }

    private String buildApplicantHtml(VendorDto v) {
        return """
                <!DOCTYPE html>
                <html>
                <body style="margin:0;padding:24px;background:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
                  <table width="100%%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
                    <tr>
                      <td style="background:#0f172a;padding:20px 26px;color:#ffffff;">
                        <h1 style="margin:0;font-size:18px;font-weight:700;">Thank you for applying to Jawa Market</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 26px;font-size:14px;color:#374151;line-height:1.6;">
                        <p style="margin:0 0 12px;">Hello <strong>%s</strong>,</p>
                        <p style="margin:0 0 12px;">We have received your vendor onboarding application (Reference <strong>#%s</strong>).</p>
                        <p style="margin:0 0 12px;">Our team will review your store details and notify you once your seller account is approved.</p>
                        <p style="margin:18px 0 0;color:#6b7280;font-size:13px;">— Jawa Market Onboarding Team</p>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(esc(v.getStoreName()), v.getId() != null ? v.getId() : "-");
    }

    private String esc(String value) {
        return value == null ? "-" : HtmlUtils.htmlEscape(value);
    }

    private String safeText(String value) {
        return value == null ? "Vendor" : value.replaceAll("[\\r\\n]", " ").trim();
    }
}
