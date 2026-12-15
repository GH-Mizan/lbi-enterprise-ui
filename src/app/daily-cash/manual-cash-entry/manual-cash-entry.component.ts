import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NotifyService } from 'abp-ng2-module';
import { appModuleAnimation } from '@shared/animations/routerTransition';
import { AccountHeadServiceProxy, AccountHeadType, ComboboxItemDto, EmployeeServiceProxy, ManualDailyCashDto, ManualDailyCashEntryDto, ManualDailyCashExpenseDetailsDto, ManualDailyCashIncomeDetailsDto, ManualDailyCashServiceProxy, SalesServiceProxy } from '@shared/service-proxies/service-proxies';
import { firstValueFrom } from "rxjs";
import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';
import { NgxSpinnerService } from "ngx-spinner";


export type DailyCashExpenseType = {
    type: string, //Expense, Salary
    id: number,
    head: string | undefined,
    amount: number,
    uid: string | undefined
}

export type DailyCashSummaryType = {
    incomeHead: string,
    incomeAmount?: number,
    expenseHead: string,
    expenseAmount: number,
}


@Component({
    selector: 'app-manual-cash-entry',
    standalone: false,
    templateUrl: './manual-cash-entry.component.html',
    styleUrl: './manual-cash-entry.component.css',
    animations: [appModuleAnimation()],
    styles: [
        `
            /* Chrome, Safari, Edge, Opera */
            input::-webkit-outer-spin-button,
                input::-webkit-inner-spin-button {
                -webkit-appearance: none;
                margin: 0;
            }

            /* Firefox */
            input[type=number] {
                -moz-appearance: textfield;
            }

            .invalid_cell {
                background-color: red;
            }
        `
    ]
})

export class ManualCashEntryComponent implements OnInit {

    id?: number;
    editMode = false;
    saving: boolean = false;
    date = new Date();
    busy: boolean = false;

    expenseTypes: ComboboxItemDto[] = [];
    expenseType: string = "EXPENSE";

    parentAccounts: ComboboxItemDto[] = [];
    parentAccountObj: any;
    parentAccountId: number | undefined;

    expenseHeads: ComboboxItemDto[] = [];
    expenseHeadObj: any;
    expenseHeadId: number | undefined;

    employees: ComboboxItemDto[] = [];
    employeeObj: any;
    employeeId: number | undefined;

    amount: number = 0;

    incomeRecords: ManualDailyCashIncomeDetailsDto[] | undefined = [];
    expenseRecords: ManualDailyCashExpenseDetailsDto[] | undefined = [];
    summaryRecords: DailyCashSummaryType[] = [];

    summary: ManualDailyCashDto = {} as ManualDailyCashDto;

    openningBalance: number = 0


    constructor(
        private readonly _activatedRoute: ActivatedRoute,
        private readonly _dailyCashService: ManualDailyCashServiceProxy,
        private readonly _employeeService: EmployeeServiceProxy,
        private readonly _accountHeadService: AccountHeadServiceProxy,
        private readonly _notifyService: NotifyService,
        private readonly _router: Router,
        private readonly cd: ChangeDetectorRef,
        private spinner: NgxSpinnerService
    ) {


    }

    async ngOnInit() {
        this.spinner.show();
        this.id = this._activatedRoute.snapshot.params['id'];
        if (this.id) {
            this.editMode = this._activatedRoute.snapshot.url[0].path === 'edit';
        }

        this.expenseTypes.push({ value: 'EXPENSE', displayText: 'Regular Expense' } as ComboboxItemDto);
        this.expenseTypes.push({ value: 'SALARY', displayText: 'Salary' } as ComboboxItemDto);

        this.cd.detectChanges();

        await Promise.all(
            [
                (this.employees = await firstValueFrom(this._employeeService.getEmployees(undefined))),
                (this.expenseHeads = await firstValueFrom(this._accountHeadService.getAccountHeadSelectList(AccountHeadType._2, undefined))),
                this.loadData()
            ]
        ).then(() => {
            this.spinner.hide();
            this.cd.detectChanges();
        });
    }

    async loadData() {
        const data = await firstValueFrom(this._dailyCashService.get(this.id));

        const dailyCash = data.dailyCash;
        this.date = dailyCash.date.toDate();
        this.summary = dailyCash;
        this.incomeRecords = data.incomeDetails;
        if (this.id) {
            this.expenseRecords = data.expenseDetails;
            debugger;
        }
        this.generateCashSummary();
        if (this.editMode) {
            const date = await firstValueFrom(this._dailyCashService.getLastEntryDate());
            const isSame = moment(date).isSame(moment(this.date), 'day');
            if (!isSame) this.editMode = false;
        }

    }

    async getCustomersIncomeRecords() {
        this.calculateTotalIncome();
    }

    onParentAccountChanged() {
        this.parentAccountId = this.parentAccountObj.value;
    }

    onExpenseHeadChanged() {
        this.expenseHeadId = this.expenseHeadObj.value;
        this.cd.detectChanges();
    }

    onEmployeeChanged() {
        this.employeeId = this.employeeObj.value;
    }

    onExpenseTypeChanged() {
        this.employeeId = undefined;
        this.employeeObj = undefined;

        this.expenseHeadId = undefined;
        this.expenseHeadObj = undefined;
    }

    async onDateChange() {
        this.busy = true;
        await Promise.all(
            [
                this.getCustomersIncomeRecords()
            ]
        ).then(() => {
            this.busy = false;
            this.cd.detectChanges();
        });
    }

    addToExpenseList() {
        if (!this.amount || (!this.expenseHeadId && !this.employeeId)) {
            this._notifyService.warn("Expense Head or Amount missing", "Sorry");
            return;
        }
        debugger;
        let expenseId: any;
        let head: string | undefined;

        if (this.expenseType == "EXPENSE") {
            expenseId = this.expenseHeadId;
            head = this.expenseHeads.find(f => f.value == this.expenseHeadId?.toString())?.displayText;
        } else {
            expenseId = this.employeeId;
            head = this.employees.find(f => f.value == this.employeeId?.toString())?.displayText;
        }

        if (!this.expenseRecords)
            this.expenseRecords = [];

        const exists = this.expenseRecords.find(f => f.type == this.expenseType && f.expenseId == expenseId);
        if (exists) {
            exists.amount = exists.amount + this.amount;
        }
        else {
            const expenseRecord = {
                type: this.expenseType,
                expenseId: expenseId,
                head: head,
                amount: this.amount,
                uid: uuidv4()
            } as ManualDailyCashExpenseDetailsDto;
            this.expenseRecords.push(expenseRecord);
        }
        this.calculateTotalExpense();
        this.resetFilters();
    }

    deleteFromExpenseList(uid: string) {
        if (!this.expenseRecords) return;
        this.expenseRecords = this.expenseRecords.filter(f => f.uid != uid);
        this.calculateTotalExpense();
        this.cd.detectChanges();
    }

    resetFilters() {
        this.expenseType = "EXPENSE";

        this.employeeId = undefined;
        this.employeeObj = undefined;

        this.expenseHeadId = undefined;
        this.expenseHeadObj = undefined;

        this.amount = 0;

        this.cd.detectChanges();

    }

    calculateTotalExpense() {
        if (!this.expenseRecords)
            this.expenseRecords = [];

        const summary = this.summary;
        summary.totalExpense = this.expenseRecords.reduce((sum, item) => sum + item.amount, 0);
        this.updateTotalExpense(summary.totalExpense);

        summary.cashAvailable = summary.incomeGrandTotal - summary.totalExpense;
        this.updateCashAvailable(summary.cashAvailable);

        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();

    }

    calculateTotalIncome() {
        if (!this.incomeRecords)
            this.incomeRecords = [];

        const summary = this.summary;

        summary.totalIncome = this.incomeRecords.reduce((sum, item) => sum + item.amount, 0);
        this.updateTotalIncome(summary.totalIncome);

        summary.incomeGrandTotal = summary.totalIncome + summary.previousCash + summary.loan;
        this.updateIncomeGrandTotal(summary.incomeGrandTotal);

        summary.cashAvailable = summary.incomeGrandTotal - summary.totalExpense;
        this.updateCashAvailable(summary.cashAvailable);

        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();
    }

    updateTotalIncome(amount: number) {
        const totalIncomeRow = this.summaryRecords.find(f => f.incomeHead == 'Total Income');
        if (totalIncomeRow) totalIncomeRow.incomeAmount = amount;
    }

    updateIncomeGrandTotal(amount: number) {
        const grandTotalRow = this.summaryRecords.find(f => f.incomeHead == 'Grand Total');
        if (grandTotalRow) grandTotalRow.incomeAmount = amount;
    }

    updateCashAvailable(amount: number) {
        const cashAvailableRow = this.summaryRecords.find(f => f.expenseHead == 'Cash Available');
        if (cashAvailableRow) cashAvailableRow.expenseAmount = amount;
    }

    updateBalance(amount: number) {
        const balanceRow = this.summaryRecords.find(f => f.expenseHead == 'Closing Balance');
        if (balanceRow) balanceRow.expenseAmount = amount;
    }

    updateTotalExpense(amount: number) {
        const totalExpenseRow = this.summaryRecords.find(f => f.expenseHead == 'Total Expense');
        if (totalExpenseRow) totalExpenseRow.expenseAmount = amount;
    }

    generateCashSummary() {
        const summary = this.summary;
        this.summaryRecords = [];
        this.summaryRecords.push({ incomeHead: "Total Income", incomeAmount: summary.totalIncome, expenseHead: "Total Expense", expenseAmount: summary.totalExpense });
        this.summaryRecords.push({ incomeHead: "Opening Balance", incomeAmount: summary.previousCash, expenseHead: "Cash Available", expenseAmount: summary?.cashAvailable });
        this.summaryRecords.push({ incomeHead: "Loan", incomeAmount: summary.loan, expenseHead: "Loan Payment", expenseAmount: summary.loanPaid });
        this.summaryRecords.push({ incomeHead: "Grand Total", incomeAmount: summary.incomeGrandTotal, expenseHead: "Bank Deposit", expenseAmount: summary.bankDeposit });
        this.summaryRecords.push({ incomeHead: "", incomeAmount: undefined, expenseHead: "Cash Deposit", expenseAmount: summary.cashDeposit });
        this.summaryRecords.push({ incomeHead: "", incomeAmount: undefined, expenseHead: "Closing Balance", expenseAmount: summary.balance });
        this.cd.detectChanges();
    }

    onMiscellaneousIncomeChange(record: ManualDailyCashIncomeDetailsDto) {
        this.calculateTotalIncome();
    }

    onLoanChange(record: any) {
        const summary = this.summary;
        summary.loan = record.incomeAmount;
        summary.incomeGrandTotal = summary.totalIncome + summary.previousCash + record.incomeAmount;
        this.updateIncomeGrandTotal(summary.incomeGrandTotal);

        summary.cashAvailable = summary.incomeGrandTotal - summary.totalExpense;
        this.updateCashAvailable(summary.cashAvailable);

        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();

    }

    onLoanPaidChange(record: DailyCashSummaryType) {
        const summary = this.summary;
        summary.loanPaid = record.expenseAmount;
        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();

    }

    onBnakDepositChange(record: DailyCashSummaryType) {
        const summary = this.summary;
        summary.bankDeposit = record.expenseAmount;
        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();
    }

    onCashDepositChange(record: DailyCashSummaryType) {
        const summary = this.summary;
        summary.cashDeposit = record.expenseAmount;
        summary.balance = summary.cashAvailable - summary.loanPaid - summary.bankDeposit - summary.cashDeposit;
        this.updateBalance(summary.balance);

        this.cd.detectChanges();
    }

    redirectToDailyCashGrid() {
        this._router.navigateByUrl('app/daily-cash');
    }

    submit() {
        this.busy = true;
        this.cd.detectChanges();
        const input = {
            dailyCash: this.summary,
            incomeDetails: this.incomeRecords,
            expenseDetails: this.expenseRecords
        } as ManualDailyCashEntryDto;
        this._dailyCashService.createOrUpdateDailyCash(input).subscribe(() => {
            this._notifyService.success(`Successfully ${input.dailyCash.id ? 'Updated' : 'Saved'}`, "Congratulations");
            this.busy = false;
            this.cd.detectChanges();
            this._router.navigateByUrl('app/daily-cash');
        });
    }

    addOpenningBalance() {
        this.summary.previousCash = this.openningBalance;
        const balanceRow = this.summaryRecords.find(f => f.incomeHead == 'Opening Balance');
        if (balanceRow) balanceRow.incomeAmount = this.summary.previousCash;
        this.cd.detectChanges();
        this.calculateTotalIncome();
    }

}
