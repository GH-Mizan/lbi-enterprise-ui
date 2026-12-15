
import { Injectable, OnInit } from '@angular/core';
import { firstValueFrom } from "rxjs";
import { AccountLedgerOutputDto, ManualDailyCashServiceProxy, SalesReceiptOutputDto, SalesServiceProxy } from "../service-proxies/service-proxies";
import { Utils } from '@shared/helpers/Utils';
import moment from 'moment';


type DailyCashReportType = {
    IncomeHead: string,
    IncomeAmount: number,
    ExpenseHead: string,
    ExpenseAmount: number
}

@Injectable()
export class DailyCashReport {

    data: DailyCashReportType[] = [];

    pdfMake: any;

    constructor(
        private readonly _dailyCashService: ManualDailyCashServiceProxy,
        //private readonly cd: ChangeDetectorRef
    ) {

    }

    async loadAndPrintPDF() {
        const { default: pdfMake } = await import('pdfmake/build/pdfmake');
        const { default: pdfFonts } = await import('assets/vfs_fonts');
        pdfMake.addFonts({
            'TimesNewRoman': {
                normal: 'times-Regular.ttf',
                bold: 'Times New Roman Bold.ttf'
            },
            'LucidaGrande': {
                bold: 'LucidaGrandeBold.ttf'
            }
        });

        pdfMake.addVirtualFileSystem(pdfFonts);
        return pdfMake;
    }


    async generateDailyCashReport(id: number) {
        if (!this.pdfMake)
            this.pdfMake = await this.loadAndPrintPDF();

        const fetchedData = await firstValueFrom(this._dailyCashService.get(id));
        const dailyCash = fetchedData.dailyCash;
        const incomeDetails = fetchedData.incomeDetails ?? [];
        const expenseDetails = fetchedData.expenseDetails ?? [];

        const maxLength = Math.max(incomeDetails.length, expenseDetails.length);

        this.data = Array.from({ length: maxLength }, (_, index) => ({
            IncomeHead: incomeDetails[index]?.head || null,
            IncomeAmount: incomeDetails[index]?.amount || 0,
            ExpenseHead: expenseDetails[index]?.head || null,
            ExpenseAmount: expenseDetails[index]?.amount || 0
        })) as DailyCashReportType[];

        const logo = await Utils.getImageDataUrl('assets/img/logo.png');

        var dd = {
            pageSize: 'A4',
            pageMargins: [30, 20, 30, 20],
            content: [
                Utils.getReportHeaders(logo),
                {
                    table: {
                        widths: ['*'], // Two columns, equal width
                        body: [
                            [{ text: `DAILY CASH DETAILS (${moment(dailyCash.date).format('DD-MMM-YY')})`, bold: true, fontSize: 13, alignment: 'center', borderColor: ['grey', 'grey', 'grey', 'grey'], fillColor: 'lightgrey' }]
                        ]
                    }
                },
                { text: ' ', fontSize: 5 },

                {
                    layout: {
                        hLineColor: () => 'lightgrey',
                        vLineColor: () => 'lightgrey',
                        hLineWidth: () => 1,
                        vLineWidth: () => 1,
                    },
                    table: {
                        widths: ['*', 50, '*', 50],
                        body: this.getBody(this.data, dailyCash.totalIncome, dailyCash.totalExpense)
                    }
                },
                { text: '', pageBreak: 'after' },
                Utils.getReportHeaders(logo),
                {
                    table: {
                        widths: ['*'], // Two columns, equal width
                        body: [
                            [{ text: `DAILY CASH SUMMARY (${moment(dailyCash.date).format('DD-MMM-YY')})`, bold: true, fontSize: 13, alignment: 'center', borderColor: ['grey', 'grey', 'grey', 'grey'], fillColor: 'lightgrey' }]
                        ]
                    }
                },
                { text: ' ', fontSize: 5 },
                {
                    layout: {
                        hLineWidth: () => 0.7,
                        vLineWidth: () => 0.7,
                        hLineColor: () => '#333333',
                        vLineColor: () => '#333333',
                        paddingLeft: () => 8,
                        paddingRight: () => 8,
                        paddingTop: () => 4,
                        paddingBottom: () => 4,
                    },
                    table: {
                        widths: ['75%', '25%'],
                        body: [
                            [
                                { text: 'Particular', style: 'header', alignment: 'center' },
                                { text: 'Taka', style: 'header', alignment: 'center' },
                            ],
                            ['Total Income', { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.totalIncome)}/-`, alignment: 'right' }],
                            ['(+) Opening Balance', { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.previousCash)}/-`, alignment: 'right' }],
                            ...(dailyCash.loan > 0
                                ? [[{ text: '(+) Loan' }, { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.loan)}/-`, alignment: 'right' }]]
                                : []),
                            [
                                { text: 'Grand Total', style: 'totalLabel', alignment: 'right' },
                                { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.incomeGrandTotal)}/-`, style: 'totalValue', alignment: 'right' },
                            ],
                            ['(—) Total Expense', { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.totalExpense)}/-`, alignment: 'right' }],
                            [
                                { text: 'Cash Available', style: 'totalLabel', alignment: 'right' },
                                { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.cashAvailable)}/-`, style: 'totalValue', alignment: 'right' },
                            ],
                            //['(—) Bank deposit', { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.bankDeposit)}/-`, alignment: 'right' }],

                            ...(dailyCash.bankDeposit > 0
                                ? [[{ text: '(—) Bank deposit' }, { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.bankDeposit)}/-`, alignment: 'right' }]]
                                : []),

                            ...(dailyCash.bankDeposit > 0
                                ? [[{ text: 'Residual', style: 'totalLabel', alignment: 'right' }, 
                                    { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.cashAvailable - dailyCash.bankDeposit)}/-`, style: 'totalValue', alignment: 'right' }]]
                                : []),


                            // [
                            //     { text: 'Residual', style: 'totalLabel', alignment: 'right' },
                            //     { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.cashAvailable - dailyCash.bankDeposit)}/-`, style: 'totalValue', alignment: 'right' },
                            // ],

                            //['(—) Cash Deposit', { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.cashDeposit)}/-`, alignment: 'right' }],

                            ...(dailyCash.cashDeposit > 0
                                ? [[{ text: '(—) Cash deposit' }, { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.cashDeposit)}/-`, alignment: 'right' }]]
                                : []),

                            [
                                { text: 'Closing Balance', style: 'totalLabel', alignment: 'right' },
                                { text: `${Utils.thousandsSeparatorWithNoDecimal(dailyCash.balance)}/-`, style: 'totalValue', alignment: 'right' },
                            ],
                        ],
                    }
                },
                { text: ' ', fontSize: 50 },
                {
                    layout: 'noBorders',
                    table: {
                        widths: ['*', '*'],
                        body: [
                            [{
                                text: ""
                                // canvas: [
                                //     {
                                //         type: 'line',
                                //         x1: 0, y1: 50, // Starting point
                                //         x2: 150, y2: 50, // Ending point
                                //         lineWidth: 1,
                                //         lineColor: 'grey'
                                //     }
                                // ],
                            },
                            {
                                canvas: [
                                    {
                                        type: 'line',
                                        x1: 100, y1: 50, // Starting point
                                        x2: 250, y2: 50, // Ending point
                                        lineWidth: 1,
                                        lineColor: 'grey'
                                    }
                                ]
                            }],
                            [
                                { text: ``, marginLeft: 57 },
                                { text: `Authorizer`, marginLeft: 150 }
                            ]
                        ]
                    }
                },
            ],
            defaultStyle: {
                font: 'TimesNewRoman',
                fontSize: 11,
            },
            styles: {
                headerStyle: {
                    fontSize: 13,
                    bold: true,
                    alignment: 'center'
                },
                textCenter: {
                    alignment: 'center'
                },
                textRight: {
                    alignment: 'right'
                },
                textBold: {
                    bold: true,
                },
                margin_1: {
                    marginTop: 1,
                    marginBottom: 1
                },
                header: {
                    bold: true,
                    fontSize: 13,
                },
                totalLabel: {
                    bold: true,
                },
                totalValue: {
                    bold: true,
                },

            }

        };
        this.pdfMake.createPdf(dd).download('DailyCash.pdf');
    }

    private getBody(data: DailyCashReportType[], totalIncome: number, totalExpense: number) {
        const body = [
            [{ text: 'Income Head', style: ['headerStyle', 'margin_1'] }, { text: 'Amount', style: ['headerStyle', 'margin_1'] }, { text: 'Expense Head', style: ['headerStyle', 'margin_1'] }, { text: 'Amount', style: ['headerStyle', 'margin_1'] }] as any,
        ];

        data.forEach((x, index) => {
            body.push([
                { text: x.IncomeHead, style: ['margin_1'] },
                { text: Utils.thousandsSeparatorWithNoDecimal(x.IncomeAmount), style: ['textRight', 'margin_1'] },
                { text: x.ExpenseHead, style: ['margin_1'] },
                { text: `${Utils.thousandsSeparatorWithNoDecimal(x.ExpenseAmount)}/-`, style: ['textRight', 'margin_1'] }
            ])
        });

        body.push([
            { text: 'Total Income', style: ['textRight', 'margin_1', 'textBold'] }, { text: `${Utils.thousandsSeparatorWithNoDecimal(totalIncome)}/-`, style: ['textRight', 'margin_1', 'textBold'] },
            { text: 'Total Expense', style: ['textRight', 'margin_1', 'textBold'] }, { text: `${Utils.thousandsSeparatorWithNoDecimal(totalExpense)}/-`, style: ['textRight', 'margin_1', 'textBold'] }
        ]);

        return body;
    }
}

