import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';

import { RegisterReconciliationComponent } from './register-reconciliation.component';
import { BankingService } from '../../core/services/banking.service';
import { AccountService } from '../../core/services/account.service';
import { ApiService } from '../../core/services/api.service';

describe('RegisterReconciliationComponent', () => {
  let component: RegisterReconciliationComponent;
  let fixture: ComponentFixture<RegisterReconciliationComponent>;
  let bankingServiceSpy: jasmine.SpyObj<BankingService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    bankingServiceSpy = jasmine.createSpyObj('BankingService', [
      'getReconciliationById',
      'getBankAccounts',
      'getTransactions',
      'getAccountStatement',
      'createReconciliation',
      'updateReconciliation'
    ]);
    bankingServiceSpy.getBankAccounts.and.returnValue(of([]));
    bankingServiceSpy.createReconciliation.and.returnValue(of({ id: 'recon-123' }));
    bankingServiceSpy.updateReconciliation.and.returnValue(of({ id: 'recon-123' }));

    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [RegisterReconciliationComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({})) } },
        { provide: Router, useValue: routerSpy },
        { provide: BankingService, useValue: bankingServiceSpy },
        { provide: AccountService, useValue: {} },
        { provide: ApiService, useValue: { downloadFile: () => of(new Blob()) } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegisterReconciliationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should enable Cerrar Conciliación for a new reconciliation when difference is zero despite floating point math', () => {
    component.initialBalance = 0;
    component.movements = [
      { id: '1', amount: 0.1, transactionType: 'Ingreso' },
      { id: '2', amount: 0.2, transactionType: 'Ingreso' }
    ];
    component.selectedMovementIds = new Set(['1', '2']);
    component.reconciliation.statementBalance = 0.3;

    component.calculateTotals();
    fixture.detectChanges();

    expect(component.reconciliation.difference).toBe(0);
    expect(component.hasDifference).toBeFalse();

    const closeBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('.action-buttons-footer .btn-primary');
    expect(closeBtn).toBeTruthy();
    expect(closeBtn!.disabled).toBeFalse();
  });

  it('should disable Cerrar Conciliación for a new reconciliation when difference is non-zero', () => {
    component.initialBalance = 0;
    component.movements = [{ id: '1', amount: 10, transactionType: 'Ingreso' }];
    component.selectedMovementIds = new Set(['1']);
    component.reconciliation.statementBalance = 20;

    component.calculateTotals();
    fixture.detectChanges();

    expect(component.hasDifference).toBeTrue();
    const closeBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('.action-buttons-footer .btn-primary');
    expect(closeBtn!.disabled).toBeTrue();
  });

  it('should store reconciliationId when saving a draft and navigate to /bank-reconciliations when closing', () => {
    spyOn(window, 'alert');
    component.reconciliation.bankAccountId = 'bank-1';
    component.reconciliation.statementBalance = 0;

    component.save(false);
    expect(component.reconciliationId).toBe('recon-123');

    component.save(true);
    expect(bankingServiceSpy.updateReconciliation).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/bank-reconciliations']);
  });
});
