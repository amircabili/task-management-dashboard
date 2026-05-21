import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Task, TaskId, TaskStatus } from '../../../../shared/models/task.model';
import { TaskCardComponent } from '../task-card/task-card.component';

@Component({
  selector: 'app-task-column',
  imports: [TaskCardComponent],
  templateUrl: './task-column.component.html',
  styleUrl: './task-column.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskColumnComponent {
  readonly title = input.required<string>();
  readonly tasks = input.required<Task[]>();
  readonly statusChanged = output<{ taskId: TaskId; status: TaskStatus }>();
  readonly editClicked = output<Task>();
  readonly deleteClicked = output<TaskId>();

  onStatusChange(taskId: TaskId, status: TaskStatus): void {
    this.statusChanged.emit({ taskId, status });
  }
}
