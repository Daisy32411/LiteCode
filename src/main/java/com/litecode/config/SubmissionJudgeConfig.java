package com.litecode.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Включает выполнение фоновых задач по расписанию.
 */

@Configuration
@EnableScheduling
public class SubmissionJudgeConfig {
}
