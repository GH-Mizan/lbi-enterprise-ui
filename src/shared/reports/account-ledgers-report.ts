
import { Injectable } from '@angular/core';
import { AccountLedgerOutputDto, AccountLedgerSummaryOutputDto, ManualDailyCashServiceProxy, SalesReceiptOutputDto, SalesServiceProxy } from "../service-proxies/service-proxies";
import { Utils } from '@shared/helpers/Utils';
import moment, { Moment } from 'moment';



@Injectable()
export class AccountLedgersReport {

    pdfMake: any;

    constructor() { }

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

    async generateAccountLedgers(input: AccountLedgerOutputDto[][], from: Moment, to: Moment) {
        if (!this.pdfMake)
            this.pdfMake = await this.loadAndPrintPDF();

        await this.createLedgerPdf(input, from, to);
    }

    async createLedgerPdf(data: AccountLedgerOutputDto[][], from: Moment, to: Moment) {
        const content: any[] = [];
        const logo = await Utils.getImageDataUrl('assets/img/logo.png');

        data.forEach((accountsOnPage, pageIndex) => {
            if (pageIndex > 0) {
                content.push({ text: '', pageBreak: 'before' });
            }
            content.push(Utils.getReportHeaders(logo));
            content.push(this.getTitle('ACCOUNTS LEDGER - DETAILS', from, to));
            content.push({ text: ' ', fontSize: 5 });
            content.push(...this.makePageContent(accountsOnPage));
        });

        const docDefinition = {
            pageSize: 'A4',
            //pageOrientation: 'landscape',
            pageMargins: [30, 30, 30, 30],
            content,
            defaultStyle: {
                font: 'TimesNewRoman',
                fontSize: 11,
            },
        };

        this.pdfMake.createPdf(docDefinition).download('account-ledger.pdf');
    }

    makePageContent(accounts: AccountLedgerOutputDto[]) {
        const rows = [];

        // Pair accounts left and right.
        for (let i = 0; i < accounts.length; i += 2) {
            const left = this.makeAccountTable(accounts[i]);
            const right = accounts[i + 1]
                ? this.makeAccountTable(accounts[i + 1])
                : { text: '' };

            rows.push({
                columns: [
                    { width: '*', ...left },
                    { width: '*', ...right },
                ],
                columnGap: 20,
                margin: [0, 0, 0, 24],
                // Keep each pair together if it fits on the page.
                unbreakable: true,
            });
        }

        return rows;
    }

    makeAccountTable(account: AccountLedgerOutputDto) {
        const body = [
            [
                {
                    text: account.accountHead,
                    colSpan: 3,
                    alignment: 'center',
                    bold: true,
                    fontSize: 12,
                },
                {},
                {},
            ],
            [
                { text: 'Date', bold: true, alignment: 'center' },
                { text: 'Amount', bold: true, alignment: 'right' },
                { text: 'Balance', bold: true, alignment: 'right' },
            ],
            ...((account.details ?? []).map(detail => [
                { text: this.formatDate(detail.date.toString()), alignment: 'center' },
                { text: this.formatNumber(detail.amount), alignment: 'right' },
                { text: this.formatNumber(detail.balance), alignment: 'right' },
            ])),
        ];

        return {
            table: {
                // Keep the three columns within each half of the page.
                widths: ['*', '*', '*'],
                body,
                dontBreakRows: true,
            },
            layout: {
                hLineWidth: () => 0.7,
                vLineWidth: () => 0.7,
                hLineColor: () => '#333333',
                vLineColor: () => '#333333',
                paddingLeft: () => 5,
                paddingRight: () => 5,
                paddingTop: () => 4,
                paddingBottom: () => 4,
            },
        };
    }

    getTitle(text: string, from: Moment, to: Moment) {
        const title = {
            table: {
                widths: ['*'], // Two columns, equal width
                body: [
                    [{ text: `${text} (${moment(from).format('DD-MMM-YY')} to ${moment(to).format('DD-MMM-YY')})`, bold: true, fontSize: 13, alignment: 'center', borderColor: ['grey', 'grey', 'grey', 'grey'], fillColor: 'lightgrey' }]
                ]
            }
        };
        return title;
    }

    formatNumber(value: number): string {
        return value.toLocaleString();
    }

    formatDate(value: string | Date): string {
        const date = value instanceof Date ? value : new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return `${this.twoDigits(date.getDate())}-${this.twoDigits(
            date.getMonth() + 1
        )}-${date.getFullYear()}`;
    }

    twoDigits(value: number): string {
        return value < 10 ? `0${value}` : String(value);
    }



    async generateAccountLedgerSummaryReport(data: AccountLedgerSummaryOutputDto[], from: Moment, to: Moment, download?: boolean) {
        if (!this.pdfMake)
            this.pdfMake = await this.loadAndPrintPDF();

        const logo = await Utils.getImageDataUrl('assets/img/logo.png');

        var dd = {
            pageSize: 'A4',
            pageMargins: [30, 20, 30, 20],
            content: [
                Utils.getReportHeaders(logo),
                this.getTitle('ACCOUNTS LEDGER - SUMMARY', from, to),
                { text: ' ', fontSize: 5 },
                {
                    layout: {
                        hLineColor: () => 'lightgrey',
                        vLineColor: () => 'lightgrey',
                        hLineWidth: () => 1,
                        vLineWidth: () => 1,
                    },
                    table: {
                        widths: ['*', '*', 100],
                        body: this.getBody(data)
                    }
                },

                { text: ' ', fontSize: 15 },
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
                                //{ text: `Client`, marginLeft: 57 }, 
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
                    fontSize: 20,
                },
                totalLabel: {
                    bold: true,
                },
                totalValue: {
                    bold: true,
                },

            }

        };
        if (download) this.pdfMake.createPdf(dd).download('AccountsLedgerSummaryReport.pdf');
        else this.pdfMake.createPdf(dd).open();
    }

    private getBody(data: AccountLedgerSummaryOutputDto[]) {
        const body = [
            [{ text: 'Parent Head', style: ['headerStyle', 'margin_1'] }, { text: 'Account Head', style: ['headerStyle', 'margin_1'] }, { text: 'Amount', style: ['headerStyle', 'margin_1'] }] as any,
        ];

        data.forEach((x, index) => {
            body.push([
                //{ text: (index + 1).toString(), style: ['margin_1'] },
                { text: x.parentHead, style: ['margin_1'] },
                { text: x.accountHead, style: ['margin_1'] },
                { text: Utils.thousandsSeparatorWithNoDecimal(x.amount), style: ['textRight', 'margin_1'] }
            ])
        });

        const total = data.reduce((sum, item) => sum + item.amount, 0);
        body.push([{ text: 'Total', style: ['textRight', 'margin_1', 'textBold'], colSpan: 2 }, { text: '' }, { text: `${Utils.thousandsSeparator(total)}/-`, style: ['textRight', 'margin_1', 'textBold'] }]);
        

        return body;
    }

}

