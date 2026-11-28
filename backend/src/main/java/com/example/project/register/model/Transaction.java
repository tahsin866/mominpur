package com.example.project.register.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
@Data
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_id")
    private Long registrationId;

    /** DONATION টাইপের জন্য — কোন Donation-এর টাকা, এটা তার আইডি। দাতার নাম/ফোন/ঠিকানা/অধ্যয়নকাল Donation entity-তে থাকে। */
    @Column(name = "donation_id")
    private Long donationId;

    /**
     * DONATION টাইপের জন্য — কোন ব্যাংক হিসাবে টাকা পাঠানো হয়েছে।
     * ক্লায়েন্ট শুধু bankAccountId পাঠায়, বাকি তথ্য সার্ভারের নির্ধারিত
     * তালিকা (DonationBankAccounts) থেকে বসানো হয় — ক্লায়েন্টের পাঠানো
     * ব্যাংক নাম/নম্বর বিশ্বাস করা হয় না।
     */
    @Column(name = "bank_account_id")
    private String bankAccountId;

    @Column(name = "bank_holder_name")
    private String bankHolderName;

    @Column(name = "bank_name")
    private String bankName;

    @Column(name = "bank_branch")
    private String bankBranch;

    @Column(name = "bank_account_number")
    private String bankAccountNumber;

    @Column(name = "bank_routing_number")
    private String bankRoutingNumber;

    /** unique থাকলেও null allowed — bKash/Nagad ট্রানজেকশনে লাগে, ব্যাংক donation-এ না। */
    @Column(unique = true, name = "transaction_id")
    private String transactionId;

    @Column(name = "paying_number_last4")
    private String payingNumber;

    /** ইউজার যে নম্বরে সেন্ডমানি করেছে। */
    @Column(name = "receiver_number")
    private String receiverNumber;

    /** ইউজার কত টাকা পাঠিয়েছে বলে জানিয়েছে। */
    @Column(name = "paid_amount")
    private Integer paidAmount;

    /**
     * রেজিস্ট্রেশন ফি + অতিথি ফি। সার্ভারে হিসাব হয়, ক্লায়েন্ট থেকে নেওয়া হয়
     * না।
     */
    @Column(name = "registration_amount", nullable = false, columnDefinition = "INTEGER DEFAULT 1020")
    private Integer totalAmount = 1020;

    /**
     * ট্রানজেকশনের ধরন: REGISTRATION (নতুন রেজিস্ট্রেশন), GUEST_ADD (পরে অতিথি
     * যোগ), বা DONATION (অতিরিক্ত অনুদান)।
     */
    @Column(name = "transaction_type", nullable = false, columnDefinition = "VARCHAR(20) DEFAULT 'REGISTRATION'")
    private String type = "REGISTRATION";

    @Column(nullable = false)
    private String status = "PENDING";

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    /** APPROVED হওয়ার সময় বসে — রশিদে এই তারিখ দেখানো হয়। */
    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
