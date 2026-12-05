import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared.module';
import { UserRoutingModule } from './user-routing.module';
import { UserDashboardComponent } from './pages/user-dashboard/user-dashboard.component';
import { CreateTicketComponent } from './pages/create-ticket/create-ticket.component';
import { MyTicketsComponent } from './pages/my-tickets/my-tickets.component';
import { TicketDetailsComponent } from './pages/ticket-details/ticket-details.component';

@NgModule({
  declarations: [
    UserDashboardComponent,
    CreateTicketComponent,
    MyTicketsComponent,
    TicketDetailsComponent,
  ],
  imports: [SharedModule, ReactiveFormsModule, UserRoutingModule],
})
export class UserModule {}
