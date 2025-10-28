package com.example.dianproject.service;

import com.example.dianproject.entity.Customer;
import java.util.List;

public interface CustomerService {
    List<Customer> getAllCustomers();
    Customer saveCustomer(Customer customer);
    void deleteCustomer(Long customerId);
    long getCustomerCount();
} 