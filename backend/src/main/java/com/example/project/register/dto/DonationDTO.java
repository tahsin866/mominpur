package com.example.project.register.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * অনুদান API-র ইনপুট/আউটপুট শেপ। ঠিকানা addresses টেবিলে, টাকার হিসাব
 * transactions টেবিলে থাকে — এই DTO ফ্রন্টএন্ডের সাথে ফ্ল্যাট JSON বিনিময়ের
 * জন্য সবকিছু এক জায়গায় আনে। Registration + RegistrationDTO-র প্যাটার্ন
 * অনুসরণ করে।
 */
@Data
public class DonationDTO {

    private Long id;

    private String name;

    private String phone;

    private String studyFrom;

    private String studyTo;

    private String division;

    private String district;

    private String thana;

    private String addressDetails;

    private String country;

    private String status;

    private LocalDateTime submittedAt;

    // --- পেমেন্ট (transactions টেবিল থেকে) ---

    /** ফর্ম সাবমিটে ইনপুট — কোন ব্যাংক হিসাবে টাকা পাঠানো হয়েছে। */
    private String bankAccountId;

    private String bankHolderName;

    private String bankName;

    private String bankBranch;

    private String bankAccountNumber;

    private String bankRoutingNumber;

    private Integer paidAmount;

    private LocalDateTime approvedAt;
}
