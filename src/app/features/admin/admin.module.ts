import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared/shared.module';
import { AdminRoutingModule } from './admin-routing.module';
import { AdminDashboardComponent } from './pages/admin-dashboard/admin-dashboard.component';
import { AllTicketsComponent } from './pages/all-tickets/all-tickets.component';
import { TechniciansComponent } from './pages/technicians/technicians.component';
import { TechnicianAssignmentComponent } from './components/technician-assignment/technician-assignment.component';
import { TicketResponseSimulatorComponent } from './components/ticket-response-simulator/ticket-response-simulator.component';
import { TicketClosureDialogComponent } from './components/ticket-closure-dialog/ticket-closure-dialog.component';

@NgModule({
  declarations: [
    AdminDashboardComponent,
    AllTicketsComponent,
    TechniciansComponent,
    TechnicianAssignmentComponent,
    TicketResponseSimulatorComponent,
    TicketClosureDialogComponent,
  ],
  imports: [SharedModule, AdminRoutingModule],
})
export class AdminModule {}
