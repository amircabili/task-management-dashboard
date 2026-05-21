import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { httpResource } from '@angular/common/http';
import { finalize, firstValueFrom } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatToolbarModule } from '@angular/material/toolbar';
import { API_BASE_URL } from '../../../core/api.config';
import { AuthService } from '../../../core/auth/auth.service';
import {
  TASK_PRIORITY_LABELS,
  Task,
  TaskId,
  TaskPriority,
  TaskStatus
} from '../../../shared/models/task.model';
import { TaskColumnComponent } from '../components/task-column/task-column.component';
import { TaskFormDialogComponent } from '../components/task-form-dialog/task-form-dialog.component';
import { TaskService } from '../data/task.service';
import { ErrorPopupService } from '../../../core/ui/error-popup.service';

type PriorityFilter = 'all' | TaskPriority;

export interface TasksByColumn {
  todo: Task[];
  'in-progress': Task[];
  done: Task[];
}

export function filterAndGroupTasks(
  tasks: Task[],
  selectedPriority: PriorityFilter,
  searchText: string
): TasksByColumn {
  const normalizedSearch = searchText.trim().toLowerCase();
  const priorityFilteredTasks =
    selectedPriority === 'all'
      ? tasks
      : tasks.filter((task) => task.priority === selectedPriority);
  const filteredTasks = normalizedSearch
    ? priorityFilteredTasks.filter((task) =>
        `${task.title} ${task.description ?? ''}`.toLowerCase().includes(normalizedSearch)
      )
    : priorityFilteredTasks;

  return {
    todo: filteredTasks.filter((task) => task.status === 'todo'),
    'in-progress': filteredTasks.filter((task) => task.status === 'in-progress'),
    done: filteredTasks.filter((task) => task.status === 'done')
  };
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    TaskColumnComponent
  ],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardPageComponent {
  private readonly authService = inject(AuthService);
  private readonly taskService = inject(TaskService);
  private readonly dialog = inject(MatDialog);
  private readonly errorPopupService = inject(ErrorPopupService);
  private readonly destroyRef = inject(DestroyRef);

  readonly priorityOptions = Object.entries(TASK_PRIORITY_LABELS) as [TaskPriority, string][];
  readonly selectedPriority = signal<PriorityFilter>('all');
  readonly searchText = signal('');
  readonly columnConfigs: { key: TaskStatus; title: string }[] = [
    { key: 'todo', title: 'לביצוע' },
    { key: 'in-progress', title: 'בתהליך' },
    { key: 'done', title: 'הושלם' }
  ];

  readonly tasks = signal<Task[]>([]);
  readonly isMutating = signal(false);

  private readonly userId = computed(() => this.authService.session()?.id);

  readonly tasksResource = httpResource<Task[]>(
    () => {
      const userId = this.userId();
      if (!userId) {
        return undefined;
      }
      return {
        url: `${API_BASE_URL}/tasks`,
        params: { userId }
      };
    },
    {
      parse: (raw) => this.taskService.normalizeTasks(raw as Task[])
    }
  );

  readonly isLoading = computed(() => this.tasksResource.isLoading());
  readonly sessionName = computed(() => this.authService.session()?.name ?? '');
  readonly hasTasks = computed(() => this.tasks().length > 0);
  readonly activePriority = computed(() => this.selectedPriority());

  readonly tasksByColumn = computed(() =>
    filterAndGroupTasks(this.tasks(), this.selectedPriority(), this.searchText())
  );

  readonly totalVisibleTasks = computed(() =>
    Object.values(this.tasksByColumn()).flat().length
  );

  readonly filteredTasksLabel = computed(
    () => `${this.totalVisibleTasks()} משימות ב-3 עמודות`
  );

  constructor() {
    effect(() => {
      const value = this.tasksResource.value();
      if (value !== undefined) {
        this.tasks.set(value);
      }
    });

    effect(() => {
      const error = this.tasksResource.error();
      if (error) {
        this.errorPopupService.showError(
          error,
          'טעינת המשימות נכשלה. בדקו שהשרת פועל על פורט 3000.'
        );
      }
    });

    if (!this.userId()) {
      this.errorPopupService.showError(
        'No active user session',
        'לא נמצא משתמש מחובר. התחברו מחדש ונסו שוב.'
      );
    }
  }

  onSearchInput(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  async openCreateDialog(): Promise<void> {
    const dialogRef = this.dialog.open(TaskFormDialogComponent, {
      data: { mode: 'create' }
    });

    const value = await firstValueFrom(dialogRef.afterClosed());
    if (!value) {
      return;
    }

    const userId = this.authService.session()?.id;
    if (!userId) {
      return;
    }

    this.isMutating.set(true);
    this.taskService
      .createTask({
        userId,
        title: value.title ?? '',
        description: value.description ?? '',
        priority: (value.priority as TaskPriority) ?? 'medium',
        status: (value.status as TaskStatus) ?? 'todo',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      .pipe(
        finalize(() => this.isMutating.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (newTask) => {
          this.tasks.update((tasks) => [newTask, ...tasks]);
          this.tasksResource.reload();
        },
        error: (error: unknown) => {
          this.errorPopupService.showError(error, 'יצירת המשימה נכשלה. נסו שוב.');
        }
      });
  }

  async editTask(task: Task): Promise<void> {
    const dialogRef = this.dialog.open(TaskFormDialogComponent, {
      data: { mode: 'edit', task }
    });

    const value = await firstValueFrom(dialogRef.afterClosed());
    if (!value) {
      return;
    }
    this.updateTask(task.id, value);
  }

  onStatusChanged(event: { taskId: TaskId; status: TaskStatus }): void {
    this.updateTask(event.taskId, { status: event.status });
  }

  onDelete(taskId: TaskId): void {
    this.isMutating.set(true);
    this.taskService
      .deleteTask(taskId)
      .pipe(
        finalize(() => this.isMutating.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.tasks.update((tasks) => tasks.filter((task) => task.id !== taskId));
          this.tasksResource.reload();
        },
        error: (error: unknown) => {
          this.errorPopupService.showError(error, 'מחיקת המשימה נכשלה. נסו שוב.');
        }
      });
  }

  logout(): void {
    this.authService.logout();
  }

  setPriorityFilter(priority: PriorityFilter): void {
    this.selectedPriority.set(priority);
  }

  private updateTask(taskId: TaskId, updates: Partial<Task>): void {
    this.isMutating.set(true);
    const updatesWithTimestamp: Partial<Task> = {
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.taskService
      .updateTask(taskId, updatesWithTimestamp)
      .pipe(
        finalize(() => this.isMutating.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (updatedTask) => {
          this.tasks.update((tasks) =>
            tasks.map((task) => (task.id === taskId ? updatedTask : task))
          );
          this.tasksResource.reload();
        },
        error: (error: unknown) => {
          this.errorPopupService.showError(error, 'עדכון המשימה נכשל. נסו שוב.');
        }
      });
  }
}
