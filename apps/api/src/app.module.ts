import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { DbModule } from "./db/db.module.js";
import { HealthModule } from "./health/health.module.js";
import { IncidentsModule } from "./incidents/incidents.module.js";
import { RealtimeModule } from "./realtime/realtime.module.js";
import { RoomsModule } from "./rooms/rooms.module.js";
import { SlaModule } from "./sla/sla.module.js";
import { AlertsModule } from "./alerts/alerts.module.js";
import { AdminModule } from "./admin/admin.module.js";
import { AiModule } from "./ai/ai.module.js";
import { BookingsModule } from "./bookings/bookings.module.js";
import { MaintenanceModule } from "./maintenance/maintenance.module.js";
import { EventsModule } from "./events/events.module.js";
import { AttendanceModule } from "./attendance/attendance.module.js";
import { LostFoundModule } from "./lost-found/lost-found.module.js";
import { AssistantModule } from "./assistant/assistant.module.js";
import { UploadsModule } from "./uploads/uploads.module.js";
import { PushModule } from "./push/push.module.js";
import { CampusModule } from "./campus/campus.module.js";

@Module({
  imports: [
    DbModule,
    AuthModule,
    RoomsModule,
    IncidentsModule,
    RealtimeModule,
    SlaModule,
    AlertsModule,
    AdminModule,
    AiModule,
    BookingsModule,
    MaintenanceModule,
    EventsModule,
    AttendanceModule,
    LostFoundModule,
    AssistantModule,
    UploadsModule,
    PushModule,
    CampusModule,
    HealthModule,
  ],
})
export class AppModule {}
