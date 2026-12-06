package com.example.project.register.service;

import com.example.project.register.dto.DonationDTO;
import com.example.project.register.model.Address;
import com.example.project.register.model.AddressType;
import com.example.project.register.model.Donation;
import com.example.project.register.model.Transaction;
import com.example.project.register.repository.AddressRepository;
import com.example.project.register.repository.DonationRepository;
import com.example.project.register.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * অনুদান — Registration-এর মতোই তিনটি টেবিল মিলিয়ে কাজ করে:
 * donations (প্রোফাইল), addresses (ঠিকানা, donation_id দিয়ে), transactions
 * (টাকার হিসাব, donation_id দিয়ে)।
 */
@Service
public class DonationService {

    @Autowired
    private DonationRepository donationRepository;

    @Autowired
    private AddressRepository addressRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Transactional
    public DonationDTO createDonation(DonationDTO dto) {
        if (dto.getName() == null || dto.getName().trim().isEmpty()) {
            throw new RuntimeException("দাতার নাম আবশ্যক।");
        }
        if (dto.getPhone() == null || dto.getPhone().trim().isEmpty()) {
            throw new RuntimeException("দাতার মোবাইল নম্বর আবশ্যক।");
        }
        boolean isForeign = dto.getCountry() != null && !dto.getCountry().trim().isEmpty();
        if (isForeign) {
            if (dto.getAddressDetails() == null || dto.getAddressDetails().trim().isEmpty()) {
                throw new RuntimeException("বিস্তারিত ঠিকানা আবশ্যক।");
            }
        } else {
            if (dto.getDivision() == null || dto.getDivision().trim().isEmpty()) {
                throw new RuntimeException("বিভাগ নির্বাচন আবশ্যক।");
            }
            if (dto.getDistrict() == null || dto.getDistrict().trim().isEmpty()) {
                throw new RuntimeException("জেলা নির্বাচন আবশ্যক।");
            }
            if (dto.getThana() == null || dto.getThana().trim().isEmpty()) {
                throw new RuntimeException("থানা নির্বাচন আবশ্যক।");
            }
            if (dto.getAddressDetails() == null || dto.getAddressDetails().trim().isEmpty()) {
                throw new RuntimeException("ঠিকানার বিস্তারিত আবশ্যক।");
            }
        }
        if (dto.getStudyFrom() == null || dto.getStudyFrom().trim().isEmpty()) {
            throw new RuntimeException("অধ্যয়ন শুরুর বছর আবশ্যক।");
        }
        if (dto.getStudyTo() == null || dto.getStudyTo().trim().isEmpty()) {
            throw new RuntimeException("অধ্যয়ন শেষের বছর আবশ্যক।");
        }
        if (dto.getBankAccountId() == null || dto.getBankAccountId().trim().isEmpty()) {
            throw new RuntimeException("যে হিসাবে টাকা পাঠিয়েছেন তা নির্বাচন আবশ্যক।");
        }
        if (dto.getPaidAmount() == null || dto.getPaidAmount() <= 0) {
            throw new RuntimeException("দানের পরিমাণ আবশ্যক।");
        }
        DonationBankAccounts.BankAccount bank = DonationBankAccounts.findById(dto.getBankAccountId())
                .orElseThrow(() -> new RuntimeException("ব্যাংক হিসাব নির্বাচন সঠিক নয়।"));

        Donation donation = new Donation();
        donation.setName(dto.getName().trim());
        donation.setPhone(dto.getPhone().trim());
        donation.setStudyFrom(dto.getStudyFrom());
        donation.setStudyTo(dto.getStudyTo());
        donation.setStatus("PENDING");
        Donation saved = donationRepository.save(donation);

        Address address = new Address();
        address.setDonationId(saved.getId());
        address.setAddressType(AddressType.PERMANENT);
        address.setDivision(isForeign ? null : dto.getDivision());
        address.setDistrict(isForeign ? null : dto.getDistrict());
        address.setThana(isForeign ? null : dto.getThana());
        address.setCountry(isForeign ? dto.getCountry() : null);
        address.setAddressDetails(dto.getAddressDetails());
        addressRepository.save(address);

        Transaction transaction = new Transaction();
        transaction.setDonationId(saved.getId());
        transaction.setType("DONATION");
        transaction.setStatus("PENDING");
        transaction.setPaidAmount(dto.getPaidAmount());
        transaction.setTotalAmount(dto.getPaidAmount());
        transaction.setBankAccountId(bank.id());
        transaction.setBankHolderName(bank.holderName());
        transaction.setBankName(bank.bankName());
        transaction.setBankBranch(bank.branch());
        transaction.setBankAccountNumber(bank.accountNumber());
        transaction.setBankRoutingNumber(bank.routingNumber());
        transactionRepository.save(transaction);

        return attachDetails(saved, List.of(address), List.of(transaction));
    }

    public List<DonationDTO> getAllDonations() {
        List<Donation> donations = donationRepository.findAll();
        if (donations.isEmpty()) {
            return List.of();
        }
        List<Long> ids = donations.stream().map(Donation::getId).toList();

        Map<Long, List<Address>> addressesByDonation = addressRepository.findByDonationIdIn(ids)
                .stream()
                .collect(Collectors.groupingBy(Address::getDonationId));
        Map<Long, List<Transaction>> transactionsByDonation = transactionRepository.findByDonationIdIn(ids)
                .stream()
                .collect(Collectors.groupingBy(Transaction::getDonationId));

        return donations.stream()
                .map(d -> attachDetails(
                        d,
                        addressesByDonation.getOrDefault(d.getId(), List.of()),
                        transactionsByDonation.getOrDefault(d.getId(), List.of())))
                .toList();
    }

    @Transactional
    public DonationDTO updateStatus(Long id, String newStatus) {
        Donation donation = donationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Donation not found with id: " + id));
        String normalized = newStatus.toUpperCase();
        donation.setStatus(normalized);
        Donation saved = donationRepository.save(donation);

        List<Transaction> transactions = transactionRepository.findByDonationId(id);
        for (Transaction tx : transactions) {
            tx.setStatus(normalized);
            if ("APPROVED".equals(normalized) && tx.getApprovedAt() == null) {
                tx.setApprovedAt(LocalDateTime.now());
            }
            transactionRepository.save(tx);
        }

        List<Address> addresses = addressRepository.findByDonationId(id);
        return attachDetails(saved, addresses, transactions);
    }

    @Transactional
    public void deleteDonation(Long id) {
        if (!donationRepository.existsById(id)) {
            throw new RuntimeException("Donation not found with id: " + id);
        }
        addressRepository.deleteByDonationId(id);
        transactionRepository.deleteByDonationId(id);
        donationRepository.deleteById(id);
    }

    private DonationDTO attachDetails(Donation donation, List<Address> addresses, List<Transaction> transactions) {
        DonationDTO dto = new DonationDTO();
        dto.setId(donation.getId());
        dto.setName(donation.getName());
        dto.setPhone(donation.getPhone());
        dto.setStudyFrom(donation.getStudyFrom());
        dto.setStudyTo(donation.getStudyTo());
        dto.setStatus(donation.getStatus());
        dto.setSubmittedAt(donation.getSubmittedAt());

        Optional<Address> address = addresses.stream()
                .filter(a -> a.getAddressType() == AddressType.PERMANENT)
                .findFirst();
        address.ifPresent(a -> {
            dto.setDivision(a.getDivision());
            dto.setDistrict(a.getDistrict());
            dto.setThana(a.getThana());
            dto.setCountry(a.getCountry());
            dto.setAddressDetails(a.getAddressDetails());
        });

        Optional<Transaction> transaction = transactions.stream().findFirst();
        transaction.ifPresent(tx -> {
            dto.setBankAccountId(tx.getBankAccountId());
            dto.setBankHolderName(tx.getBankHolderName());
            dto.setBankName(tx.getBankName());
            dto.setBankBranch(tx.getBankBranch());
            dto.setBankAccountNumber(tx.getBankAccountNumber());
            dto.setBankRoutingNumber(tx.getBankRoutingNumber());
            dto.setPaidAmount(tx.getPaidAmount());
            dto.setApprovedAt(tx.getApprovedAt());
        });

        return dto;
    }

    /** পাবলিক ডোনেশন ফর্মে দেখানোর জন্য — কোন কোন ব্যাংক হিসাবে দান পাঠানো যায়। */
    public List<DonationBankAccounts.BankAccount> getDonationBankAccounts() {
        return DonationBankAccounts.ALL;
    }
}
