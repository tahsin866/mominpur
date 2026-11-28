package com.example.project.register.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * অতিরিক্ত অনুদানকারীর প্রোফাইল — Registration-এর মতোই। ঠিকানা addresses
 * টেবিলে (donation_id দিয়ে) যায়, টাকার হিসাব transactions টেবিলে (donation_id
 * দিয়ে) যায়। এই entity-তে শুধু দাতার পরিচিতি তথ্য থাকে।
 */
@Entity
@Table(name = "donations")
@Data
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String phone;

    @Column(name = "study_from")
    private String studyFrom;

    @Column(name = "study_to")
    private String studyTo;

    @Column(nullable = false)
    private String status = "PENDING";

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @PrePersist
    protected void onCreate() {
        this.submittedAt = LocalDateTime.now();
    }
}
