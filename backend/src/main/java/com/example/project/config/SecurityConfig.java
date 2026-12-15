package com.example.project.config;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        // আপনার সার্ভারের পাবলিক আইপি "http://76.13.183.6" এখানে যুক্ত করা হয়েছে
        config.setAllowedOriginPatterns(List.of(
            "http://76.13.183.6",
            "http://76.13.183.6:*",
            "http://localhost:*",
            "http://abnayemuminpur26.org",
            "https://abnayemuminpur26.org"
        ));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .authorizeHttpRequests(auth -> auth
                // স্টাফ/ভলান্টিয়ার অ্যাকাউন্ট ম্যানেজমেন্ট — শুধু ADMIN (সাধারণ /api/auth/** permitAll-এর আগে থাকতে হবে)
                .requestMatchers("/api/auth/staff/**").hasRole("ADMIN")
                // পাবলিক: লগইন/রেজিস্টার
                .requestMatchers("/api/auth/**").permitAll()
                // পাবলিক: রেজিস্ট্রেশন ফরম সাবমিট ও স্ট্যাটাস চেক
                .requestMatchers(HttpMethod.POST, "/api/registrations/submit").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/registrations/add-guest").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/registrations/check-status").permitAll()
                // পাবলিক: লোকেশন ডাটা
                .requestMatchers("/api/location/**").permitAll()
                // পাবলিক: ছবি দেখা
                .requestMatchers(HttpMethod.GET, "/api/photos/**").permitAll()
                // পাবলিক: মেসেজ সাবমিট
                .requestMatchers(HttpMethod.POST, "/api/messages/submit").permitAll()
                // পাবলিক: ট্রানজেকশন সাবমিট
                .requestMatchers(HttpMethod.POST, "/api/transactions/submit").permitAll()
                // পাবলিক: অনুদান সাবমিট ও ব্যাংক হিসাবের তালিকা
                .requestMatchers(HttpMethod.POST, "/api/donations/submit").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/donations/bank-accounts").permitAll()
                // ১৬ ডিসেম্বরের বুথ নির্ধারণ — শুধু ADMIN (একবারই চালানো হবে, ঝুঁকিপূর্ণ অপারেশন)
                .requestMatchers("/api/event-distribution/assign-booths").hasRole("ADMIN")
                // সবার নাম/ফোন/আইডি একসাথে পূর্ণ তালিকা — শুধু ADMIN (বাল্ক PII এক্সপোর্ট)
                .requestMatchers(HttpMethod.GET, "/api/event-distribution/all").hasRole("ADMIN")
                // বুথ-এ Badge/Crest স্ক্যান ও লুকআপ — ADMIN এবং VOLUNTEER দুজনেই
                .requestMatchers("/api/event-distribution/**").hasAnyRole("ADMIN", "VOLUNTEER")
                // বাল্ক SMS ব্রডকাস্ট — শুধু ADMIN
                .requestMatchers("/api/sms/**").hasRole("ADMIN")
                // রেজিস্ট্রেশন মেনু — ADMIN ও VOLUNTEER দুজনেই দেখতে পাবে (শুধু GET, approve/reject/edit/delete ADMIN-only থাকবে নিচের anyRequest()-এ)
                .requestMatchers(HttpMethod.GET, "/api/registrations/all", "/api/registrations/{id}", "/api/registrations/stats").hasAnyRole("ADMIN", "VOLUNTEER")
                .requestMatchers(HttpMethod.GET, "/api/transactions/all", "/api/transactions/{id}").hasAnyRole("ADMIN", "VOLUNTEER")
                // বাকি সব — শুধু ADMIN (আগে যেকোনো logged-in user হলেই চলত, এখন role লাগবে)
                .anyRequest().hasRole("ADMIN")
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}