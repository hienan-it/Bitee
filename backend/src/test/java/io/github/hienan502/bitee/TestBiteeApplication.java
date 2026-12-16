package io.github.hienan502.bitee;

import org.springframework.boot.SpringApplication;

public class TestBiteeApplication {

	public static void main(String[] args) {
		SpringApplication.from(BiteeApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
