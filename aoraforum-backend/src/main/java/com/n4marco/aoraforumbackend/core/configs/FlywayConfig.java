package com.n4marco.aoraforumbackend.core.configs;

import jakarta.persistence.EntityManagerFactory;
import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;

@Configuration
@ConditionalOnProperty(
        prefix = "spring.flyway",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class FlywayConfig {

    /**
     * Khởi tạo đối tượng Flyway và thực hiện migration tự động khi ứng dụng khởi chạy.
     */
    @Bean
    public Flyway flyway(DataSource dataSource) {
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .baselineVersion("0")
                .validateOnMigrate(true)
                .load();

        flyway.migrate();

        return flyway;
    }

    /**
     * Đảm bảo Hibernate EntityManagerFactory chỉ được tạo sau khi Flyway đã hoàn tất migration.
     */
    @Bean
    public static BeanFactoryPostProcessor dependsOnFlywayPostProcessor() {
        return beanFactory -> {
            String[] entityManagerFactoryNames = beanFactory.getBeanNamesForType(EntityManagerFactory.class);
            for (String name : entityManagerFactoryNames) {
                beanFactory.getBeanDefinition(name).setDependsOn("flyway");
            }
        };
    }
}
