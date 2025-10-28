package com.example.dianproject.service;

import com.example.dianproject.dto.LoginRequest;
import com.example.dianproject.dto.LoginResponse;
import com.example.dianproject.dto.RegisterRequest;
import com.example.dianproject.dto.RegisterResponse;

public interface UserService {
    LoginResponse login(LoginRequest request);
    RegisterResponse register(RegisterRequest request);
} 