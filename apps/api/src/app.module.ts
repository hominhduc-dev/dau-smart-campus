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
import { CampusModule } from "./campus/campus.module.js";
import { PushModule } from "./push/push.module.js";

@Module({
  imports: [DbModule, AuthModule, RoomsModule, IncidentsModule, RealtimeModule, SlaModule, AlertsModule, AdminModule, AiModule, CampusModule, PushModule, HealthModule],
})
export class AppModule {}
