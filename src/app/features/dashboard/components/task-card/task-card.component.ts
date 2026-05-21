import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  Task,
  TaskStatus
} from '../../../../shared/models/task.model';

@Component({
  selector: 'app-task-card',
  imports: [MatButtonModule, MatCardModule, MatChipsModule, MatIconModule, MatSelectModule],
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskCardComponent {
  readonly task = input.required<Task>();
  readonly statusChanged = output<TaskStatus>();
  readonly editClicked = output<void>();
  readonly deleteClicked = output<void>();
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly statusLabels = TASK_STATUS_LABELS;
  readonly statuses: TaskStatus[] = ['todo', 'in-progress', 'done'];

  onStatusChange(status: TaskStatus): void {
    this.statusChanged.emit(status);
  }

  formatDate(dateValue?: string): string {
    if (!dateValue) {
      return '---';
    }

    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) {
      return '---';
    }

    return new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(parsed);
  }
}
