package com.psychosim.shared;

public final class ApiPathPatterns {

    public static final String UUID =
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";

    public static final String SIMULATION_ATTEMPT = "/attempts/{attemptId:" + UUID + "}";

    private ApiPathPatterns() {
    }
}
