package com.callcenter.analytics.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.callcenter.analytics.service.AuditService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Configuration
public class AuditConfig implements WebMvcConfigurer {

    private final AuditService auditService;

    public AuditConfig(AuditService auditService) {
        this.auditService = auditService;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
                    Object handler, Exception ex) {
                var user = SecurityContextHolder.getContext().getAuthentication();
                if (user != null && !request.getMethod().equals("GET") && response.getStatus() < 400) {
                    auditService.record(user.getName(), request.getMethod(), request.getRequestURI());
                }
            }
        }).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**");
    }
}