import { ChangeDetectorRef, Component, Injector, ViewChild } from '@angular/core';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/table';
import { Paginator } from "primeng/paginator";
import { PagedListingComponentBase } from '@shared/paged-listing-component-base';
import { AccountHeadServiceProxy, AccountHeadType, AccountLedgerOutputDto, ComboboxItemDto, CustomerServiceProxy, DuePaymentEntryDto, EmployeeServiceProxy, LedgerServiceProxy, PurchaseOutputDto, PurchaseServiceProxy } from '@shared/service-proxies/service-proxies';
import moment from 'moment';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom } from 'rxjs';
import { AccountLedgersReport } from '@shared/reports/account-ledgers-report';

export type AccountHeadSelectType = {
  name: string,
  code: string
}

@Component({
  selector: 'app-accounts-ledger-details',
  standalone: false,
  templateUrl: './account-ledger-details.component.html',
  animations: [appModuleAnimation()],
  styles: [
    `
    :host ::ng-deep .p-datatable-tbody > tr > td {
       border-width: 1px !important;
    }
     
    `
  ]
})

export class AccountLedgerDetalisComponent extends PagedListingComponentBase<AccountLedgerOutputDto> {
  @ViewChild('dataTable', { static: true }) dataTable: Table;
  @ViewChild('paginator', { static: true }) paginator: Paginator;

  searchText: string = "";
  rangeDates: Date[] | undefined;

  accountHeads: AccountHeadSelectType[] = [];
  selectedAccountHeads!: any[];

  expenseHeads: AccountHeadSelectType[] = [];
  clients: AccountHeadSelectType[] = [];

  accountTypes: ComboboxItemDto[] = [];
  accountType: string = "EXPENSE";

  ledgers: AccountLedgerOutputDto[] = [];
  loading: boolean = true;

  constructor(
    injector: Injector,
    private readonly _accountHeadService: AccountHeadServiceProxy,
    private readonly _customerService: CustomerServiceProxy,
    private readonly _accountLedgerService: LedgerServiceProxy,
        private readonly _accountLdgersReport: AccountLedgersReport,
    private spinner: NgxSpinnerService,
    cd: ChangeDetectorRef
  ) {
    super(injector, cd);
  }

  async ngOnInit() {
    this.spinner.show();

    this.accountTypes.push({ value: 'EXPENSE', displayText: 'Expense' } as ComboboxItemDto);
    this.accountTypes.push({ value: 'INCOME', displayText: 'Income' } as ComboboxItemDto);

    this.cd.detectChanges();

    await Promise.all(
      [
        this.loadClients(),
        this.loadExpenses()
      ]
    ).then(() => {
      this.accountHeads = this.expenseHeads;
      this.spinner.hide();
      this.cd.detectChanges();
    });
  }

  async loadClients() {
    const clients = await firstValueFrom(this._customerService.getCustomersSelectList());
    this.clients = clients.map(item => ({
      code: item.value,
      name: item.displayText
    })) as AccountHeadSelectType[];
    this.clients.push({ code: "-1", name: "Miscellaneous" });
    this.cd.detectChanges();
  }

  async loadExpenses() {
    const expenseHeads = await firstValueFrom(this._accountHeadService.getAccountHeadSelectList(AccountHeadType._2, undefined));
    this.expenseHeads = expenseHeads.map(item => ({
      code: item.value,
      name: item.displayText
    })) as AccountHeadSelectType[];
    this.cd.detectChanges();
  }

  onAccountTypeChange() {
    this.selectedAccountHeads = [];
    if (this.accountType === "EXPENSE") {
      this.accountHeads = this.expenseHeads
    } else {
      this.accountHeads = this.clients;
    }
    this.cd.detectChanges();
  }

  getMomentDateRanges() {
    const first = this.rangeDates?.[0];
    const last = this.rangeDates?.[1];
    if (!first && !last) {
      this.notify.warn('Date range is not selected', 'Sorry');
      return null;
    }

    if (!this.selectedAccountHeads || this.selectedAccountHeads.length === 0) {
      this.notify.warn('AccountHead is not selected', 'Sorry');
      return null;
    }

    let fromDate = undefined;
    let toDate = undefined;
    if (first && last) {
      fromDate = moment(first);
      toDate = moment(last);
    } else {
      fromDate = toDate = first ? moment(first) : moment(last);
    }

    return {
      fromDate: fromDate,
      toDate: toDate
    }
  }

  list() {

  }

  async loadData() {
    this.loading = true;
    const momentDateRanges = this.getMomentDateRanges();
    if (!momentDateRanges) return;
    const headIds: number[] = this.selectedAccountHeads.map(x => x.code);
    const res = await firstValueFrom(this._accountLedgerService.getAccountLedgers(momentDateRanges.fromDate, momentDateRanges.toDate, this.accountType, headIds));
    this.ledgers = res;
    this.loading = false;
    this.cd.detectChanges();
  }

  delete() {

  }

  async print(download?: boolean) {
    const momentDateRanges = this.getMomentDateRanges();
    if (!momentDateRanges) return;

    this.spinner.show();
    const headIds: number[] = this.selectedAccountHeads.map(x => x.code);
    const ledgers = await firstValueFrom(this._accountLedgerService.getAccountLedgers(momentDateRanges.fromDate, momentDateRanges.toDate, this.accountType, headIds));

    const daysDifference = momentDateRanges.toDate.diff(momentDateRanges.fromDate, 'days') + 1;
    let pageSize: number;
    if (daysDifference <= 10) pageSize = 6;
    else if (daysDifference > 10 && daysDifference <= 15) pageSize = 4;
    else pageSize = 2;

    const pages: AccountLedgerOutputDto[][] = [];

    for (let i = 0; i < ledgers.length; i += pageSize) {
      pages.push(ledgers.slice(i, i + pageSize));
    }

    debugger;

    await this._accountLdgersReport.generateAccountLedgers(pages, momentDateRanges.fromDate, momentDateRanges.toDate);

    this.spinner.hide();
  }


}
