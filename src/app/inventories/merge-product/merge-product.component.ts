import { ChangeDetectorRef, Component, EventEmitter, Injector, OnInit, Output } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { AppComponentBase } from "@shared/app-component-base";
import { ComboboxItemDto, EmployeeServiceProxy, InventoryServiceProxy, MergeInventroyProductDto, StockPointServiceProxy, SupplierServiceProxy } from "@shared/service-proxies/service-proxies";
import { BsModalRef } from 'ngx-bootstrap/modal';
import moment from "moment";
import { NgxSpinnerService } from "ngx-spinner";

@Component({
    selector: 'app-merge-inventory-product',
    templateUrl: './merge-product.component.html',
    standalone: false,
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

        `
    ]
})

export class MergeInventoryProductComponent extends AppComponentBase implements OnInit {
    @Output() onSave = new EventEmitter<any>();

    model = new MergeInventroyProductDto();
    date = new Date();
    products: ComboboxItemDto[];
    suppliers: ComboboxItemDto[];
    stockPoints: ComboboxItemDto[];
    employees: ComboboxItemDto[];
    saving = false;
    currentStock: number = 0;

    constructor(
        injector: Injector,
        public bsModalRef: BsModalRef,
        private readonly _inventoryService: InventoryServiceProxy,
        private readonly _stockPointService: StockPointServiceProxy,
        private readonly _supplierService: SupplierServiceProxy,
        private readonly _employeeService: EmployeeServiceProxy,
        private spinner: NgxSpinnerService,
        private cd: ChangeDetectorRef
    ) {
        super(injector);
    }

    async ngOnInit() {
        this.model.price = 0;
        await Promise.all([
            this.loadProducts(),
            this.loadSuppliers(),
            this.populateEmployees(),
            this.loadStockPoints()
        ]);
    }

    private async loadProducts() {
        this.products = await firstValueFrom(this._inventoryService.getInventoryProducts());
        this.cd.detectChanges();
    }

    private async loadSuppliers() {
        this.suppliers = await firstValueFrom(this._supplierService.getSuppliersSelectList());
        this.cd.detectChanges();
    }

    private async loadStockPoints() {
        this.stockPoints = await firstValueFrom(this._stockPointService.getStockPoints(undefined));
        this.cd.detectChanges();
    }

    private async populateEmployees() {
        this.employees = await firstValueFrom(this._employeeService.getEmployees(undefined));
    }

    async save() {
        this.saving = true;
        this.spinner.show();
        const isExists = await firstValueFrom(this._inventoryService.checkInvoiceExists(this.model.invoiceNumber));
        if (isExists) {
            this.saving = false;
            this.spinner.hide();
            this.message.error("Please change the Invoice Number", "Duplicate Invoice Number found");
            this.cd.detectChanges();
        } else {
            this.model.date = moment(this.date);
            this._inventoryService.mergeInventoryProdut(this.model).subscribe(() => {
                this.notify.info("Successfully Saved");
                this.spinner.hide();
                this.bsModalRef.hide();
                this.onSave.emit();
                this.saving = false;
                this.cd.detectChanges();
            })
        }


    }

}