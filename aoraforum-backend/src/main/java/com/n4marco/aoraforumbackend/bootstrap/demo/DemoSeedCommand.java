package com.n4marco.aoraforumbackend.bootstrap.demo;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.integration.media.service.R2StorageService;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;
import org.springframework.boot.jdbc.autoconfigure.JdbcTemplateAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import javax.sql.DataSource;
import java.util.Map;

/** Chạy seed rồi thoát, không scan app, không mở HTTP, không migrate hay seed lại Admin. */
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "app.demo-cli", havingValue = "true")
@EnableConfigurationProperties(ApplicationProperties.class)
@EnableTransactionManagement
@ImportAutoConfiguration({DataSourceAutoConfiguration.class, JdbcTemplateAutoConfiguration.class})
@Import({DemoSeedService.class, R2StorageService.class})
public class DemoSeedCommand {
    public static void main(String[] args) throws Exception {
        try (var context = new SpringApplicationBuilder(DemoSeedCommand.class)
                .web(WebApplicationType.NONE)
                .properties(Map.of("app.demo-cli", "true", "spring.main.banner-mode", "off",
                        "spring.main.log-startup-info", "false"))
                .run(args)) {
            var env = context.getEnvironment();
            context.getBean(DemoSeedService.class).seed(env.getRequiredProperty("app.seed-admin.email"),
                    env.getRequiredProperty("app.demo-seed.password"));
        }
    }

    @Bean
    PasswordEncoder demoPasswordEncoder() { return new BCryptPasswordEncoder(); }
    @Bean
    ObjectMapper demoObjectMapper() { return JsonMapper.builder().build(); }
    @Bean
    PlatformTransactionManager demoTransactions(DataSource dataSource) { return new JdbcTransactionManager(dataSource); }
}
