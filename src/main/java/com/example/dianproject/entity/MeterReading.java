package com.example.dianproject.entity;

import lombok.Data;
import javax.persistence.*;
import javax.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "meter_reading")
public class MeterReading {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "reading_id")
    private Long readingId;

    @NotNull
    @Column(name = "meter_id", nullable = false)
    private Long meterId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "meter_id", insertable = false, updatable = false)
    private Meter meter;

    @NotNull
    @Column(name = "previous_reading", precision = 10, scale = 2, nullable = false)
    private BigDecimal previousReading;

    @NotNull
    @Column(name = "current_reading", precision = 10, scale = 2, nullable = false)
    private BigDecimal currentReading;

    @NotNull
    @Column(name = "electricity_usage", precision = 10, scale = 2, nullable = false)
    private BigDecimal electricityUsage = BigDecimal.ZERO;

    @NotNull
    @Column(name = "reading_date", nullable = false)
    private LocalDate readingDate;

    @Column(name = "created_time")
    private LocalDateTime createdTime;

    @PrePersist
    @PreUpdate
    public void calculateUsage() {
        if (createdTime == null) {
            createdTime = LocalDateTime.now();
        }
        if (currentReading != null && previousReading != null) {
            electricityUsage = currentReading.subtract(previousReading);
        } else {
            electricityUsage = BigDecimal.ZERO;
        }
    }
} 