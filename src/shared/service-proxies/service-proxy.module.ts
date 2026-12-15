import { NgModule } from '@angular/core';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AbpHttpInterceptor } from 'abp-ng2-module';

import * as ApiServiceProxies from './service-proxies';

@NgModule({
    providers: [
        ApiServiceProxies.RoleServiceProxy,
        ApiServiceProxies.SessionServiceProxy,
        ApiServiceProxies.TenantServiceProxy,
        ApiServiceProxies.UserServiceProxy,
        ApiServiceProxies.TokenAuthServiceProxy,
        ApiServiceProxies.AccountServiceProxy,
        ApiServiceProxies.ConfigurationServiceProxy,
        ApiServiceProxies.CustomerServiceProxy,
        ApiServiceProxies.SupplierServiceProxy,
        ApiServiceProxies.StockPointServiceProxy,
        ApiServiceProxies.ProductServiceProxy,
        ApiServiceProxies.DailyCashServiceProxy,
        ApiServiceProxies.PurchaseServiceProxy,
        ApiServiceProxies.SalesServiceProxy,
        ApiServiceProxies.DepartmentServiceProxy,
        ApiServiceProxies.DesignationServiceProxy,
        ApiServiceProxies.EmployeeServiceProxy,
        ApiServiceProxies.InventoryServiceProxy,
        ApiServiceProxies.LbiSettingsServiceProxy,
        ApiServiceProxies.VirtualItemServiceProxy,
        ApiServiceProxies.VirtualStocksServiceProxy,
        ApiServiceProxies.SalesOrderServiceProxy,
        ApiServiceProxies.SalaryServiceProxy,
        ApiServiceProxies.AccountHeadServiceProxy,
        ApiServiceProxies.AdditionalPartiesServiceProxy,
        ApiServiceProxies.ManualDailyCashServiceProxy,
        ApiServiceProxies.LedgerServiceProxy,
        { provide: HTTP_INTERCEPTORS, useClass: AbpHttpInterceptor, multi: true },
    ],
})
export class ServiceProxyModule {}
