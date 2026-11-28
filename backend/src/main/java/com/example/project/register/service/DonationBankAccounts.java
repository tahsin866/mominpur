package com.example.project.register.service;

import java.util.List;
import java.util.Optional;

/**
 * অনুদানের টাকা গ্রহণের নির্দিষ্ট ব্যাংক হিসাবগুলো। ফ্রন্টএন্ড থেকে শুধু
 * bankAccountId পাঠানো হয়, হিসাবের নাম/নম্বর/শাখা সবসময় এই তালিকা থেকেই
 * বসানো হয় — ক্লায়েন্টের পাঠানো ব্যাংক তথ্য বিশ্বাস করা হয় না।
 */
public final class DonationBankAccounts {

    public record BankAccount(
            String id,
            String holderName,
            String accountType,
            String bankName,
            String branch,
            String accountNumber,
            String routingNumber
    ) {}

    public static final List<BankAccount> ALL = List.of(
            new BankAccount("khurshed-scb", "Khurshed Alam", "SAVINGS",
                    "Standard Chartered Bank", "Uttara Model Town", "18-1333797-01", null),
            new BankAccount("asadullah-dbbl", "Md. Asadullah", "SAVINGS",
                    "Dutch Bangla Bank", "Imamganj", "1391010034913", null),
            new BankAccount("kmtrade-mtb", "K M Trade International", "CURRENT",
                    "Mutual Trust Bank", "Uttara Branch", "1301010017271", "145264693"),
            new BankAccount("nlfashion-dbbl", "N L Fashion", "CURRENT",
                    "Dutch Bangla Bank", "B.B. Road Narayangonj", "1111100035598", "090670079"),
            new BankAccount("emdadullah-ibbl", "Md. Emdad Ullah", "SAVINGS",
                    "Islami Bank Bangladesh", "Narayangonj", "205010080200978810", "125671185")
    );

    private DonationBankAccounts() {}

    public static Optional<BankAccount> findById(String id) {
        return ALL.stream().filter(b -> b.id().equals(id)).findFirst();
    }
}
