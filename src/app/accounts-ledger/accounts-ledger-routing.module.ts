import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AccountLedgerDetalisComponent } from './details/account-ledger-details.component';
import { AccountLedgerSummaryComponent } from './summary/account-ledger-summary.component';

const routes: Routes = [
  //{ path: '', component: AccountsLedgerComponent }
  { path: 'details', component: AccountLedgerDetalisComponent },
  { path: 'summary', component: AccountLedgerSummaryComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AccountsLedgerRoutingModule { }
