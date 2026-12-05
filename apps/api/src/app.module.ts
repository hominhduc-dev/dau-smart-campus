import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module.js";
import { DbModule } from "./db/db.module.js";
import { HealthModule } from "./health/health.module.js";
import { IncidentsModule } from "./incidents/incidents.module.js";
import { RealtimeModule } from "./realtime/realtime.module.js";
import { RoomsModule } from "./rooms/rooms.module.js";

@Module({
  imports: [DbModule, AuthModule, RoomsModule, IncidentsModule, RealtimeModule, HealthModule],
})
export class AppModule {}
