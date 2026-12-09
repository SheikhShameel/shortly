package com.shameel.shortly;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"spring.kafka.listener.auto-startup=false",
		"spring.kafka.producer.properties.max.block.ms=500"
})
class ShortlyApplicationTests {

	@Test
	void contextLoads() {
	}

}
