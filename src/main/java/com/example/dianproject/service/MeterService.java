package com.example.dianproject.service;

import com.example.dianproject.dto.MeterDTO;
import java.util.List;

public interface MeterService {
    List<MeterDTO> getAllMeters();
    MeterDTO getMeterById(Long meterId);
    MeterDTO createMeter(MeterDTO meterDTO);
    MeterDTO updateMeter(Long meterId, MeterDTO meterDTO);
    void deleteMeter(Long meterId);
    long getMeterCount(); // 新增：获取电表总数的方法
} 