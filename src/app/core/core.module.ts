import { NgModule, Optional, SkipSelf } from '@angular/core';
import { AuthGuard } from './guards/auth.guard';
import { AssignmentService } from './services/assignment.service';
import { AuthService } from './services/auth.service';
import { NotificationService } from './services/notification.service';
import { FacilityLocationService } from './services/facility-location.service';
import { StorageService } from './services/storage.service';
import { TechnicianService } from './services/technician.service';
import { TicketService } from './services/ticket.service';
import { TicketResponseService } from './services/ticket-response.service';

@NgModule({
  providers: [
    AuthGuard,
    AuthService,
    StorageService,
    TicketService,
    TechnicianService,
    AssignmentService,
    NotificationService,
    FacilityLocationService,
    TicketResponseService,
  ],
})
export class CoreModule {
  constructor(@Optional() @SkipSelf() parentModule?: CoreModule) {
    if (parentModule) {
      throw new Error('CoreModule must only be imported by AppModule.');
    }
  }
}
