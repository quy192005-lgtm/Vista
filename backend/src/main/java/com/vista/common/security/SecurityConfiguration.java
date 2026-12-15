package com.vista.common.security;

import com.vista.common.config.VistaProperties;
import jakarta.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties(VistaProperties.class)
public class SecurityConfiguration {

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      @Autowired(required = false) JwtAuthenticationFilter jwtAuthenticationFilter)
      throws Exception {
    http.csrf(csrf -> csrf.disable())
        .cors(cors -> {})
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .headers(
            headers ->
                headers
                    .contentTypeOptions(content -> {})
                    .frameOptions(frame -> frame.deny())
                    .httpStrictTransportSecurity(
                        hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000))
                    .contentSecurityPolicy(
                        csp ->
                            csp.policyDirectives(
                                "default-src 'self'; frame-ancestors 'none'; object-src 'none';")))
        .exceptionHandling(
            exceptions ->
                exceptions
                    .authenticationEntryPoint(
                        (request, response, authException) -> {
                          response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                          response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                          response.setCharacterEncoding(StandardCharsets.UTF_8.name());

                          String authError = (String) request.getAttribute("X-AUTH-ERROR");
                          boolean isExpired = "TOKEN_EXPIRED".equals(authError);
                          String errorCode = isExpired ? "TOKEN_EXPIRED" : "UNAUTHORIZED";
                          String errorTitle = isExpired ? "Token Expired" : "Unauthorized";
                          String errorDetail =
                              isExpired
                                  ? "Phiên làm việc đã hết hạn. Vui lòng làm mới token."
                                  : "Yêu cầu cần có Access Token hợp lệ để truy cập";

                          response
                              .getWriter()
                              .write(
                                  String.format(
                                      """
                                      {
                                        "type": "https://vista.example/errors/%s",
                                        "title": "%s",
                                        "status": 401,
                                        "detail": "%s",
                                        "code": "%s"
                                      }
                                      """,
                                      isExpired ? "token-expired" : "unauthorized",
                                      errorTitle,
                                      errorDetail,
                                      errorCode));
                        })
                    .accessDeniedHandler(
                        (request, response, accessDeniedException) -> {
                          response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                          response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                          response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                          response
                              .getWriter()
                              .write(
                                  """
                                  {
                                    "type": "https://vista.example/errors/forbidden",
                                    "title": "Forbidden",
                                    "status": 403,
                                    "detail": "Bạn không có quyền truy cập tài nguyên này",
                                    "code": "FORBIDDEN"
                                  }
                                  """);
                        }))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        HttpMethod.POST,
                        "/api/v1/auth/register",
                        "/api/v1/auth/login",
                        "/api/v1/auth/refresh",
                        "/api/v1/auth/refresh-token",
                        "/api/v1/auth/logout",
                        "/api/v1/auth/google",
                        "/api/v1/auth/forgot-password",
                        "/api/v1/auth/reset-password",
                        "/api/v1/ai/quick-plan",
                        "/api/v1/ai/quick-plan/**")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/map/routes", "/api/v1/posts/*/share")
                    .permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/v1/posts/*/like")
                    .authenticated()
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/v1/health",
                        "/actuator/health/**",
                        "/v3/api-docs/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/api/v1/destinations/**",
                        "/api/v1/posts/**",
                        "/api/v1/post-media/*",
                        "/api/v1/community/categories",
                        "/api/v1/community/destinations/featured",
                        "/api/v1/community/provinces/featured",
                        "/api/v1/community/members",
                        "/api/v1/community/stats",
                        // W4-TV3-03: preview lời mời — public (deep link / nhập mã)
                        "/api/v1/invitations/*/preview")
                    .permitAll()
                    .requestMatchers("/api/v1/admin/audit-logs", "/api/v1/admin/audit-logs/**")
                    .hasRole("ADMIN")
                    .requestMatchers("/api/v1/admin/**")
                    .hasAnyRole("ADMIN", "MODERATOR")
                    .anyRequest()
                    .authenticated());

    if (jwtAuthenticationFilter != null) {
      http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
    }

    return http.build();
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  CorsConfigurationSource corsConfigurationSource(VistaProperties properties) {
    var config = new CorsConfiguration();
    config.setAllowedOrigins(properties.allowedOrigins());
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Request-ID"));
    config.setExposedHeaders(List.of("X-Request-ID"));
    config.setAllowCredentials(true);
    var source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
  }
}
