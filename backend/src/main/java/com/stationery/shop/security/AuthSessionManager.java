package com.stationery.shop.security;

import com.stationery.shop.dto.AuthDtos.LoginRequest;
import com.stationery.shop.dto.UserDto;
import com.stationery.shop.entity.User;
import com.stationery.shop.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

/**
 * Gan nghiep vu dang nhap (AuthService) voi HttpSession / Spring Security, de controller chi con nhan request
 * va tra response, con AuthService khong phu thuoc tang web.
 */
@Component
public class AuthSessionManager {

    private final AuthService authService;
    private final CurrentUser currentUser;
    private final SecurityContextRepository securityContextRepository;
    private final SecurityContextHolderStrategy contextStrategy = SecurityContextHolder.getContextHolderStrategy();

    public AuthSessionManager(AuthService authService, CurrentUser currentUser,
                              SecurityContextRepository securityContextRepository) {
        this.authService = authService;
        this.currentUser = currentUser;
        this.securityContextRepository = securityContextRepository;
    }

    /** Kiem tra thong tin dang nhap roi tao session + cookie JSESSIONID. */
    public UserDto login(LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        User user = authService.authenticate(req);

        // Chong session fixation: doi id session cu (neu co) truoc khi gan nguoi dung.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        AppUserDetails principal = new AppUserDetails(user);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null,
                principal.getAuthorities());
        SecurityContext context = contextStrategy.createEmptyContext();
        context.setAuthentication(authentication);
        contextStrategy.setContext(context);
        securityContextRepository.saveContext(context, request, response);
        principal.eraseCredentials();
        return UserDto.from(user);
    }

    public void logout(HttpServletRequest request, HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response,
                contextStrategy.getContext().getAuthentication());
    }

    /** Nguoi dang dang nhap; neu tai khoan da bi xoa/khoa thi huy session cu roi nem lai loi 401/403. */
    public UserDto currentUserOrLogout(HttpServletRequest request, HttpServletResponse response) {
        try {
            return UserDto.from(currentUser.requireEntity());
        } catch (RuntimeException e) {
            logout(request, response);
            throw e;
        }
    }
}
