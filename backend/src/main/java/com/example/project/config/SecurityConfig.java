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
                // বাকি সব authenticated — অ্যাডমিন অপারেশন
                .anyRequest().authenticated()
            )
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}