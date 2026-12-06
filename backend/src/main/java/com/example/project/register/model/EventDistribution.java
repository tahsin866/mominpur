package com.example.project.register.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * ১৬ ডিসেম্বরের Badge/Crest বিতরণের হিসাব — Registration-এর সাথে
 * registration_id দিয়ে লিংক করা, Registration table-এ কোনো column বাড়ানো
 * হয়নি (ঠিক যেমন Address/Transaction আলাদা টেবিলে থাকে)।
 */
@Entity
@Table(name = "event_distributions")
@Data
public class EventDistribution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "registration_id", nullable = false, unique = true)
    private Long registrationId;

    /** অধ্যয়নকাল (studyTo) অনুযায়ী সাজিয়ে ৫ ভাগে ভাগ করা বুথ নম্বর (১-৫)। */
    @Column(name = "booth_number")
    private Integer boothNumber;

    /** সংশ্লিষ্ট বুথের ভেতরে সিরিয়াল নম্বর। */
    @Column(name = "serial_number")
    private Integer serialNumber;

    @Column(name = "badge_distributed", nullable = false)
    private boolean badgeDistributed = false;

    @Column(name = "badge_distributed_at")
    private LocalDateTime badgeDistributedAt;

    /** কোন স্টাফ/ভলান্টিয়ার অ্যাকাউন্ট থেকে দেওয়া হয়েছে — শুধু audit-এর জন্য, কোনো বুথ-নির্দিষ্ট বাধা নেই। */
    @Column(name = "badge_distributed_by")
    private String badgeDistributedBy;

    @Column(name = "crest_distributed", nullable = false)
    private boolean crestDistributed = false;

    @Column(name = "crest_distributed_at")
    private LocalDateTime crestDistributedAt;

    @Column(name = "crest_distributed_by")
    private String crestDistributedBy;
}
