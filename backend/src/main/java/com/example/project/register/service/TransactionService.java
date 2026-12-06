package com.example.project.register.service;

import com.example.project.register.model.Registration;
import com.example.project.register.model.Transaction;
import com.example.project.register.repository.RegistrationRepository;
import com.example.project.register.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class TransactionService {

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private RegistrationRepository registrationRepository;

    @Transactional
    public Transaction createTransaction(Transaction transaction) {
        if (transaction.getTransactionId() != null && transactionRepository.existsByTransactionId(transaction.getTransactionId().trim())) {
            throw new RuntimeException("এই ট্রানজেকশন আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।");
        }
        if (transaction.getStatus() == null) {
            transaction.setStatus("PENDING");
        }
        transaction.setTotalAmount(resolveTotalAmount(transaction.getRegistrationId()));
        return transactionRepository.save(transaction);
    }

    private int resolveTotalAmount(Long registrationId) {
        if (registrationId == null) {
            return FeeCalculator.REGISTRATION_FEE;
        }
        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() -> new RuntimeException(
                        "রেজিস্ট্রেশন খুঁজে পাওয়া যায়নি, আইডি: " + registrationId));
        return FeeCalculator.totalAmount(registration.getGuestCount());
    }

    /** অতিথি যোগের ট্রানজেকশন — totalAmount ইতিমধ্যে সেট করা, recalculate করা হবে না। */
    @Transactional
    public Transaction createGuestTransaction(Transaction transaction) {
        if (transaction.getTransactionId() != null && transactionRepository.existsByTransactionId(transaction.getTransactionId().trim())) {
            throw new RuntimeException("এই ট্রানজেকশন আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।");
        }
        if (transaction.getStatus() == null) {
            transaction.setStatus("PENDING");
        }
        return transactionRepository.save(transaction);
    }

    public List<Transaction> getAllTransactions() {
        return transactionRepository.findAll();
    }

    public Optional<Transaction> getTransactionById(Long id) {
        return transactionRepository.findById(id);
    }

    @Transactional
    public Transaction updateStatus(Long id, String newStatus) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found with id: " + id));
        String normalized = newStatus.toUpperCase();
        transaction.setStatus(normalized);
        if ("APPROVED".equals(normalized) && transaction.getApprovedAt() == null) {
            transaction.setApprovedAt(LocalDateTime.now());
        }
        Transaction saved = transactionRepository.save(transaction);

        // GUEST_ADD ট্রানজেকশন approve হলে রেজিস্ট্রেশনের guestCount আপডেট হবে
        if ("APPROVED".equals(normalized) && "GUEST_ADD".equals(transaction.getType())) {
            Registration registration = registrationRepository.findById(transaction.getRegistrationId())
                    .orElseThrow(() -> new RuntimeException("রেজিস্ট্রেশন খুঁজে পাওয়া যায়নি"));
            int additionalGuests = transaction.getTotalAmount() / FeeCalculator.GUEST_FEE;
            int newGuestCount = (registration.getGuestCount() != null ? registration.getGuestCount() : 0) + additionalGuests;
            if (newGuestCount > FeeCalculator.MAX_GUESTS) {
                newGuestCount = FeeCalculator.MAX_GUESTS;
            }
            registration.setGuestCount(newGuestCount);
            registrationRepository.save(registration);
        }

        return saved;
    }

    @Transactional
    public Transaction updateTransactionId(Long id, String newTransactionId) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found with id: " + id));
        if (newTransactionId != null && transactionRepository.existsByTransactionId(newTransactionId.trim())
                && !newTransactionId.trim().equals(transaction.getTransactionId())) {
            throw new RuntimeException("এই ট্রানজেকশন আইডি ইতিমধ্যে ব্যবহৃত হয়েছে।");
        }
        transaction.setTransactionId(newTransactionId);
        return transactionRepository.save(transaction);
    }

    @Transactional
    public void deleteTransaction(Long id) {
        if (!transactionRepository.existsById(id)) {
            throw new RuntimeException("Transaction not found with id: " + id);
        }
        transactionRepository.deleteById(id);
    }
}
