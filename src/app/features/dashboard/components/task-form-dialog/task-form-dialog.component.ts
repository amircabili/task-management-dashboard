import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import {
  FormField,
  form,
  maxLength,
  required,
  submit
} from '@angular/forms/signals';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  Task,
  TaskPriority,
  TaskStatus
} from '../../../../shared/models/task.model';

interface TaskFormDialogData {
  mode: 'create' | 'edit';
  task?: Task;
}

interface TaskFormModel {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
}

@Component({
  selector: 'app-task-form-dialog',
  imports: [
    FormField,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './task-form-dialog.component.html',
  styleUrl: './task-form-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskFormDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<TaskFormDialogComponent>);
  readonly data = inject<TaskFormDialogData>(MAT_DIALOG_DATA);

  readonly priorities = Object.entries(TASK_PRIORITY_LABELS) as [TaskPriority, string][];
  readonly statuses = Object.entries(TASK_STATUS_LABELS) as [TaskStatus, string][];

  readonly taskModel = signal<TaskFormModel>(this.buildInitialModel());
  readonly taskForm = form(this.taskModel, (fields) => {
    required(fields.title, { message: 'כותרת נדרשת' });
    maxLength(fields.title, 120);
    maxLength(fields.description, 500);
    required(fields.priority);
    required(fields.status);
  });

  readonly activePriority = computed(() => this.taskForm.priority().value());

  submitForm(): void {
    void submit(this.taskForm, {
      action: () => {
        this.dialogRef.close(this.taskModel());
        return Promise.resolve();
      }
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  setPriority(priority: TaskPriority): void {
    this.taskForm.priority().value.set(priority);
  }

  private buildInitialModel(): TaskFormModel {
    return {
      title: this.data.task?.title ?? '',
      description: this.data.task?.description ?? '',
      priority: this.data.task?.priority ?? 'medium',
      status: this.data.task?.status ?? 'todo'
    };
  }
}
