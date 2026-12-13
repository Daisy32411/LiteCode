package com.litecode.config;

import com.litecode.service.HttpJavaRunner;
import com.litecode.service.JavaRunner;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

/**
 * Настраивает HTTP-клиент для взаимодействия
 * Spring с исполнителем Java-решений.
 */

@Configuration
public class RunnerConfig {

    @Bean
    JavaRunner javaRunner(
            @Value("${litecode.runner.url}") String runnerUrl
    ) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .build();

        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(httpClient);

        factory.setReadTimeout(Duration.ofSeconds(120));

        RestClient restClient = RestClient.builder()
                .requestFactory(factory)
                .build();

        return new HttpJavaRunner(
                restClient,
                URI.create(runnerUrl)
        );
    }
}