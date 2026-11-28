package com.example.project.register.repository;

import com.example.project.register.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByRegistrationId(Long registrationId);

    /** রেজিস্ট্রেশন মুছলে তার সব লেনদেনও মুছে ফেলার জন্য। */
    void deleteByRegistrationId(Long registrationId);

    List<Transaction> findByDonationId(Long donationId);

    List<Transaction> findByDonationIdIn(Collection<Long> donationIds);

    void deleteByDonationId(Long donationId);

    boolean existsByTransactionId(String transactionId);
}
