import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TaskFormDialogComponent } from './task-form-dialog.component';

describe('TaskFormDialogComponent', () => {
  let fixture: ComponentFixture<TaskFormDialogComponent>;
  let dialogRef: jasmine.SpyObj<MatDialogRef<TaskFormDialogComponent>>;

  beforeEach(async () => {
    dialogRef = jasmine.createSpyObj<MatDialogRef<TaskFormDialogComponent>>('MatDialogRef', [
      'close'
    ]);

    await TestBed.configureTestingModule({
      imports: [TaskFormDialogComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: { mode: 'create' } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TaskFormDialogComponent);
    fixture.detectChanges();
  });

  it('closes with task values from the native form submit event', async () => {
    const component = fixture.componentInstance;
    component.taskModel.set({
      title: 'New task',
      description: 'Created from the dialog',
      priority: 'high',
      status: 'todo'
    });
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(dialogRef.close).toHaveBeenCalledWith({
      title: 'New task',
      description: 'Created from the dialog',
      priority: 'high',
      status: 'todo'
    });
  });
});
