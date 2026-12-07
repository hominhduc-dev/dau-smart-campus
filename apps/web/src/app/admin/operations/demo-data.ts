import type { ApiOperations } from "@/lib/api";

/**
 * Số liệu chế độ demo (không đặt NEXT_PUBLIC_API_URL) – sinh một lần từ lịch sử seed 120 ngày
 * (apps/api/src/db/seed-history.ts) qua apps/api/src/domain/kpi.ts. Dữ liệu mô phỏng, không phải số liệu thật.
 */
export const OPS_DEMO: Record<ApiOperations["range"], ApiOperations> = {
  "7d": {
    range: "7d",
    created: 5,
    resolved: 5,
    resolveHours: {
      median: 5.4,
      p90: 17.7,
      mean: 8.7
    },
    assignMinutes: {
      median: 36,
      p90: 517.2,
      mean: 189.6
    },
    stages: [
      {
        stage: "DISPATCH",
        median: 42,
        p90: 523.6,
        mean: 196.4,
        share: 0.375
      },
      {
        stage: "ACCEPT",
        median: 9,
        p90: 18.2,
        mean: 11.4,
        share: 0.022
      },
      {
        stage: "TRAVEL",
        median: 20,
        p90: 27.8,
        mean: 16.8,
        share: 0.032
      },
      {
        stage: "REPAIR",
        median: 70,
        p90: 122.4,
        mean: 79.2,
        share: 0.151
      },
      {
        stage: "HOLD",
        median: 0,
        p90: 0,
        mean: 0,
        share: 0
      },
      {
        stage: "CONFIRM",
        median: 133,
        p90: 443.4,
        mean: 220,
        share: 0.42
      }
    ],
    bottleneck: "DISPATCH",
    sla: {
      n: 4,
      total: 5,
      rate: 0.8,
      byPriority: {
        EMERGENCY: {
          n: 0,
          total: 0,
          rate: null
        },
        HIGH: {
          n: 1,
          total: 2,
          rate: 0.5
        },
        MEDIUM: {
          n: 3,
          total: 3,
          rate: 1
        },
        LOW: {
          n: 0,
          total: 0,
          rate: null
        }
      }
    },
    firstTimeFix: {
      n: 4,
      total: 5,
      rate: 0.8
    },
    returned: {
      n: 1,
      total: 5,
      rate: 0.2
    },
    load: {
      cv: 0.283,
      technicians: [
        {
          id: "s-c",
          incidents: 2,
          name: "Ngô Văn C"
        },
        {
          id: "s-d",
          incidents: 2,
          name: "Lê Văn D"
        },
        {
          id: "s-e",
          incidents: 1,
          name: "Phạm Văn E"
        }
      ]
    },
    equipment: [],
    repeat: {
      n: 0,
      total: 2,
      rate: 0
    },
    prev: {
      created: 3,
      resolved: 3,
      resolveHoursMedian: 1.6,
      assignMinutesMedian: 14,
      slaRate: 1,
      firstTimeFixRate: 1,
      loadCv: 0.333,
      repeatRate: 1
    }
  },
  "30d": {
    range: "30d",
    created: 23,
    resolved: 23,
    resolveHours: {
      median: 4,
      p90: 23.3,
      mean: 11.6
    },
    assignMinutes: {
      median: 24,
      p90: 785.4,
      mean: 156.3
    },
    stages: [
      {
        stage: "DISPATCH",
        median: 29,
        p90: 785.4,
        mean: 158.7,
        share: 0.227
      },
      {
        stage: "ACCEPT",
        median: 7,
        p90: 16.4,
        mean: 8.5,
        share: 0.012
      },
      {
        stage: "TRAVEL",
        median: 13,
        p90: 25.8,
        mean: 15.5,
        share: 0.022
      },
      {
        stage: "REPAIR",
        median: 41,
        p90: 102.8,
        mean: 55.9,
        share: 0.08
      },
      {
        stage: "HOLD",
        median: 0,
        p90: 0,
        mean: 256.3,
        share: 0.367
      },
      {
        stage: "CONFIRM",
        median: 117,
        p90: 395.6,
        mean: 203.5,
        share: 0.291
      }
    ],
    bottleneck: "HOLD",
    sla: {
      n: 21,
      total: 23,
      rate: 0.913,
      byPriority: {
        EMERGENCY: {
          n: 0,
          total: 1,
          rate: 0
        },
        HIGH: {
          n: 4,
          total: 5,
          rate: 0.8
        },
        MEDIUM: {
          n: 15,
          total: 15,
          rate: 1
        },
        LOW: {
          n: 2,
          total: 2,
          rate: 1
        }
      }
    },
    firstTimeFix: {
      n: 22,
      total: 23,
      rate: 0.957
    },
    returned: {
      n: 3,
      total: 23,
      rate: 0.13
    },
    load: {
      cv: 0.697,
      technicians: [
        {
          id: "s-d",
          incidents: 9,
          name: "Lê Văn D"
        },
        {
          id: "u-ktv1",
          incidents: 5,
          name: "Trần Văn B"
        },
        {
          id: "s-g",
          incidents: 4,
          name: "Võ Văn G"
        },
        {
          id: "s-c",
          incidents: 2,
          name: "Ngô Văn C"
        },
        {
          id: "u-ktv2",
          incidents: 2,
          name: "Hoàng Văn F"
        },
        {
          id: "s-e",
          incidents: 1,
          name: "Phạm Văn E"
        }
      ]
    },
    equipment: [
      {
        code: "TB-P302-04",
        failures: 4,
        mtbfDays: 5.5,
        name: "Bộ đèn LED trần (12)",
        roomCode: "P.302"
      },
      {
        code: "TB-P302-01",
        failures: 2,
        mtbfDays: 0.3,
        name: "Máy chiếu Epson EB-X51",
        roomCode: "P.302"
      },
      {
        code: "TB-P302-02",
        failures: 2,
        mtbfDays: 7.5,
        name: "Điều hoà Daikin 2 HP",
        roomCode: "P.302"
      }
    ],
    repeat: {
      n: 4,
      total: 8,
      rate: 0.5
    },
    prev: {
      created: 25,
      resolved: 25,
      resolveHoursMedian: 4.4,
      assignMinutesMedian: 18,
      slaRate: 1,
      firstTimeFixRate: 0.96,
      loadCv: 0.456,
      repeatRate: 0.8
    }
  },
  semester: {
    range: "semester",
    created: 109,
    resolved: 109,
    resolveHours: {
      median: 4.7,
      p90: 28.8,
      mean: 12.4
    },
    assignMinutes: {
      median: 22,
      p90: 715.8,
      mean: 121.6
    },
    stages: [
      {
        stage: "DISPATCH",
        median: 24,
        p90: 715.8,
        mean: 122.6,
        share: 0.165
      },
      {
        stage: "ACCEPT",
        median: 7,
        p90: 17.2,
        mean: 9,
        share: 0.012
      },
      {
        stage: "TRAVEL",
        median: 12,
        p90: 23,
        mean: 13.4,
        share: 0.018
      },
      {
        stage: "REPAIR",
        median: 49,
        p90: 123,
        mean: 61.4,
        share: 0.083
      },
      {
        stage: "HOLD",
        median: 0,
        p90: 1341.2,
        mean: 384.7,
        share: 0.518
      },
      {
        stage: "CONFIRM",
        median: 105,
        p90: 337.4,
        mean: 152.1,
        share: 0.205
      }
    ],
    bottleneck: "HOLD",
    sla: {
      n: 101,
      total: 109,
      rate: 0.927,
      byPriority: {
        EMERGENCY: {
          n: 0,
          total: 4,
          rate: 0
        },
        HIGH: {
          n: 26,
          total: 30,
          rate: 0.867
        },
        MEDIUM: {
          n: 56,
          total: 56,
          rate: 1
        },
        LOW: {
          n: 19,
          total: 19,
          rate: 1
        }
      }
    },
    firstTimeFix: {
      n: 100,
      total: 109,
      rate: 0.917
    },
    returned: {
      n: 7,
      total: 109,
      rate: 0.064
    },
    load: {
      cv: 0.495,
      technicians: [
        {
          id: "s-d",
          incidents: 32,
          name: "Lê Văn D"
        },
        {
          id: "u-ktv1",
          incidents: 28,
          name: "Trần Văn B"
        },
        {
          id: "u-ktv2",
          incidents: 16,
          name: "Hoàng Văn F"
        },
        {
          id: "s-g",
          incidents: 14,
          name: "Võ Văn G"
        },
        {
          id: "s-c",
          incidents: 13,
          name: "Ngô Văn C"
        },
        {
          id: "s-e",
          incidents: 6,
          name: "Phạm Văn E"
        }
      ]
    },
    equipment: [
      {
        code: "TB-P302-02",
        failures: 10,
        mtbfDays: 10.7,
        name: "Điều hoà Daikin 2 HP",
        roomCode: "P.302"
      },
      {
        code: "TB-P302-04",
        failures: 9,
        mtbfDays: 14.2,
        name: "Bộ đèn LED trần (12)",
        roomCode: "P.302"
      },
      {
        code: "TB-P203-01",
        failures: 6,
        mtbfDays: 13.5,
        name: "Máy chiếu Panasonic PT-LB",
        roomCode: "P.203"
      },
      {
        code: "TB-P302-01",
        failures: 6,
        mtbfDays: 19.6,
        name: "Máy chiếu Epson EB-X51",
        roomCode: "P.302"
      },
      {
        code: "TB-X1-3D02",
        failures: 5,
        mtbfDays: 11.7,
        name: "Máy in 3D số 02",
        roomCode: "Xưởng điêu khắc 1"
      }
    ],
    repeat: {
      n: 27,
      total: 38,
      rate: 0.711
    },
    prev: {
      created: 0,
      resolved: 0,
      resolveHoursMedian: null,
      assignMinutesMedian: null,
      slaRate: null,
      firstTimeFixRate: null,
      loadCv: null,
      repeatRate: null
    }
  }
};
