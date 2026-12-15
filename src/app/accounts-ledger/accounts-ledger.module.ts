import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AccountsLedgerRoutingModule } from './accounts-ledger-routing.module';
import { AccountLedgerDetalisComponent } from './details/account-ledger-details.component';
import { AccountLedgerSummaryComponent } from './summary/account-ledger-summary.component';
import { SharedModule } from '@shared/shared.module';


@NgModule({
  declarations: [
    AccountLedgerDetalisComponent,
    AccountLedgerSummaryComponent
  ],
  imports: [
    SharedModule,
    CommonModule,
    AccountsLedgerRoutingModule
  ]
})
export class AccountsLedgerModule { }
