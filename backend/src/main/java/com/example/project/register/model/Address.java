package com.example.project.register.model;

import jakarta.persistence.*;
import lombok.Data;

/**
 * ঠিকানা — registration_id/teacher_id/student_id/donation_id এর একটি সেট করা থাকে।
 * ছাত্রদের বিপরীতে দুটি সারি (PERMANENT + CURRENT); শিক্ষক ও দাতাদের একটি সারি (PERMANENT)।
 */
@Entity
@Table(name = "addresses")
@Data
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_id")
    private Long registrationId;

    @Column(name = "teacher_id")
    private Long teacherId;

    @Column(name = "student_id")
    private Long studentId;

    @Column(name = "donation_id")
    private Long donationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "address_type", nullable = false)
    private AddressType addressType;

    private String division;

    private String district;

    private String thana;

    private String country;

    @Column(name = "address_details", columnDefinition = "TEXT")
    private String addressDetails;
}
