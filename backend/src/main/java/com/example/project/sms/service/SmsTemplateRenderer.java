package com.example.project.sms.service;

import com.example.project.register.model.EventDistribution;
import com.example.project.register.model.Registration;

/** Placeholder ({{name}}, {{boothNumber}}, ...) replace করে আসল SMS টেক্সট বানানো — stateless, তাই static। */
public final class SmsTemplateRenderer {

    private SmsTemplateRenderer() {
    }

    public static String render(String template, Registration r, EventDistribution d) {
        if (r == null) {
            return template;
        }
        Integer guestCount = r.getGuestCount() == null ? 0 : r.getGuestCount();
        String boothNumber = d != null && d.getBoothNumber() != null ? String.valueOf(d.getBoothNumber()) : "—";
        String serialNumber = d != null && d.getSerialNumber() != null ? String.valueOf(d.getSerialNumber()) : "—";
        return template
                .replace("{{name}}", nullSafe(r.getName()))
                .replace("{{id}}", String.valueOf(r.getId()))
                .replace("{{studyFrom}}", nullSafe(r.getStudyFrom()))
                .replace("{{studyTo}}", nullSafe(r.getStudyTo()))
                .replace("{{guestCount}}", String.valueOf(guestCount))
                .replace("{{boothNumber}}", boothNumber)
                .replace("{{serialNumber}}", serialNumber);
    }

    /** SSL Wireless msisdn ফরম্যাট (880 country code শুরুতে) — DB-তে 01xxxxxxxxx আকারে থাকে। */
    public static String normalizePhone(String phone) {
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.startsWith("880")) {
            return digits;
        }
        if (digits.startsWith("0")) {
            return "880" + digits.substring(1);
        }
        return "880" + digits;
    }

    private static String nullSafe(String value) {
        return value == null ? "" : value;
    }
}
