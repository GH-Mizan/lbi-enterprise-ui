import { ChangeDetectorRef, Component, Injector, ViewChild } from '@angular/core';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { Table } from 'primeng/table';
import { Paginator } from "primeng/paginator";
import { PagedListingComponentBase } from '@shared/paged-listing-component-base';
import { AccountHeadServiceProxy, AccountHeadType, AccountLedgerOutputDto, AccountLedgerSummaryOutputDto, ComboboxItemDto, CustomerServiceProxy, DuePaymentEntryDto, EmployeeServiceProxy, LedgerServiceProxy, PurchaseOutputDto, PurchaseServiceProxy } from '@shared/service-proxies/service-proxies';
import { LazyLoadEvent } from "primeng/api";
import { finalize } from "rxjs/operators";
import moment from 'moment';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom } from 'rxjs';
import { AccountHeadSelectType } from '../details/account-ledger-details.component';
import { AccountLedgersReport } from '@shared/reports/account-ledgers-report';



@Component({
  selector: 'app-accounts-ledger-summary',
  standalone: false,
  templateUrl: './account-ledger-summary.component.html',
  animations: [appModuleAnimation()],
  styles: [
    `
    :host ::ng-deep .p-datatable-tbody > tr > td {
       border-width: 1px !important;
    }
     
    `
  ]
})

export class AccountLedgerSummaryComponent extends PagedListingComponentBase<AccountLedgerSummaryOutputDto> {
  @ViewChild('dataTable', { static: true }) dataTable: Table;
  @ViewChild('paginator', { static: true }) paginator: Paginator;

  searchText: string = "";
  rangeDates: Date[] | undefined;

  accountHeads: AccountHeadSelectType[] = [];
  selectedAccountHeads!: any[];

  reportTypes: ComboboxItemDto[] = [];
  reportType: string = "PARENT";

  parentHeads: ComboboxItemDto[] = [];
  parentHead: string | undefined;

  ledgers: AccountLedgerOutputDto[] = [];
  loading: boolean = true;
  firstCall: boolean = true;

  constructor(
    injector: Injector,
    private readonly _accountHeadService: AccountHeadServiceProxy,
    private readonly _accountLedgerService: LedgerServiceProxy,
    private readonly _accountLdgersReport: AccountLedgersReport,
    private spinner: NgxSpinnerService,
    cd: ChangeDetectorRef
  ) {
    super(injector, cd);
  }

  async ngOnInit() {
    this.spinner.show();
    this.reportTypes.push({ value: 'PARENT', displayText: 'Parent Basis' } as ComboboxItemDto);
    this.reportTypes.push({ value: 'CHILD', displayText: 'Child Basis' } as ComboboxItemDto);
    this.cd.detectChanges();

    await Promise.all(
      [
        this.loadParentHeads(),
        this.loadChildHeads(undefined),
      ]
    ).then(() => {
      this.spinner.hide();
      this.cd.detectChanges();
    });
  }

  async loadParentHeads() {
    this.parentHeads = await firstValueFrom(this._accountHeadService.getParentAccountHeadsSelectList());
    this.cd.detectChanges();
  }

  async loadChildHeads(parentId: number | undefined) {
    this.spinner.show();
    const accountHeads = await firstValueFrom(this._accountHeadService.getAccountHeadSelectList(AccountHeadType._2, parentId));
    this.accountHeads = accountHeads.map(item => ({
      code: item.value,
      name: item.displayText
    })) as AccountHeadSelectType[];
    this.spinner.hide();
    this.cd.detectChanges();
  }

  async onParentHeadChange() {
    this.accountHeads = [];
    this.selectedAccountHeads = [];
    this.primengTableHelper.records = [];
    if (this.parentHead) {
      await this.loadChildHeads(parseInt(this.parentHead));
    }
    this.cd.detectChanges();
  }

  onReportTypeChange() {
    this.primengTableHelper.records = [];
  }


  list(event?: LazyLoadEvent): void {
    if(this.firstCall){
      this.firstCall = false;
      return;
    }
    const momentDateRanges = this.getMomentDateRanges();
    if (!momentDateRanges) return;

    this.showLoading();
    const headIds: number[] = this.selectedAccountHeads ? this.selectedAccountHeads.map(x => x.code) : [];
    this._accountLedgerService.getAccountLedgersSummary(
      moment(momentDateRanges.fromDate), moment(momentDateRanges.toDate), this.reportType, !this.parentHead ? undefined : parseInt(this.parentHead), headIds
    ).pipe(
      finalize(() => {
        this.hideLoading();
      })
    )
      .subscribe((result) => {
        this.primengTableHelper.records = result;
        this.primengTableHelper.totalRecordsCount = result.length;
        this.hideLoading();
        this.cd.detectChanges();
      });
  }


  getMomentDateRanges() {
    const first = this.rangeDates?.[0];
    const last = this.rangeDates?.[1];
    if (!first && !last) {
      this.notify.warn('Date range is not selected', 'Sorry');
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

  delete() {

  }

  async print(download?: boolean) {
   const momentDateRanges = this.getMomentDateRanges();
    if (!momentDateRanges) return;

    this.spinner.show();
      const headIds: number[] = this.selectedAccountHeads ? this.selectedAccountHeads.map(x => x.code) : [];
    const data = await firstValueFrom(this._accountLedgerService.getAccountLedgersSummary(
      moment(momentDateRanges.fromDate), moment(momentDateRanges.toDate), this.reportType, !this.parentHead ? undefined : parseInt(this.parentHead), headIds
    ));

    await this._accountLdgersReport.generateAccountLedgerSummaryReport(data, momentDateRanges.fromDate, momentDateRanges.toDate, download);

    this.spinner.hide();
  }


}
