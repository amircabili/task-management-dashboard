import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorPopupService } from '../../../core/ui/error-popup.service';
import { Task } from '../../../shared/models/task.model';
import { TaskFormDialogComponent } from '../components/task-form-dialog/task-form-dialog.component';
import { TaskService } from '../data/task.service';
import { DashboardPageComponent, filterAndGroupTasks } from './dashboard-page.component';

describe('dashboard task filtering', () => {
  const tasks: Task[] = [
    {
      id: 1,
      userId: 1,
      title: 'High todo',
      priority: 'high',
      status: 'todo'
    },
    {
      id: 2,
      userId: 1,
      title: 'High progress',
      priority: 'high',
      status: 'in-progress'
    },
    {
      id: 3,
      userId: 1,
      title: 'Low done',
      priority: 'low',
      status: 'done'
    },
    {
      id: 4,
      userId: 1,
      title: 'Medium todo',
      priority: 'medium',
      status: 'todo'
    }
  ];

  it('applies the priority filter across all columns', () => {
    const result = filterAndGroupTasks(tasks, 'high', '');

    expect(result.todo.map((task) => task.id)).toEqual([1]);
    expect(result['in-progress'].map((task) => task.id)).toEqual([2]);
    expect(result.done).toEqual([]);
  });

  it('groups tasks into todo, in-progress, and done columns', () => {
    const result = filterAndGroupTasks(tasks, 'all', '');

    expect(result.todo.map((task) => task.id)).toEqual([1, 4]);
    expect(result['in-progress'].map((task) => task.id)).toEqual([2]);
    expect(result.done.map((task) => task.id)).toEqual([3]);
  });
});

describe('DashboardPageComponent actions', () => {
  let component: DashboardPageComponent;
  let authService: { session: jasmine.Spy; logout: jasmine.Spy };
  let taskService: jasmine.SpyObj<TaskService>;
  let dialog: jasmine.SpyObj<MatDialog>;

  const existingTask: Task = {
    id: 1,
    userId: 1,
    title: 'Existing task',
    description: 'Before edit',
    priority: 'medium',
    status: 'todo'
  };

  beforeEach(() => {
    authService = {
      session: jasmine
        .createSpy('session')
        .and.returnValue({ id: 1, name: 'Alice', email: 'alice@example.com', token: 'token' }),
      logout: jasmine.createSpy('logout')
    };
    taskService = jasmine.createSpyObj<TaskService>('TaskService', [
      'normalizeTasks',
      'createTask',
      'updateTask',
      'deleteTask'
    ]);
    dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);

    taskService.normalizeTasks.and.callFake((tasks) => tasks);
    taskService.createTask.and.callFake((payload) => of({ id: 10, ...payload }));
    taskService.updateTask.and.callFake((taskId, updates) =>
      of({ ...existingTask, ...updates, id: taskId })
    );
    taskService.deleteTask.and.returnValue(of(undefined));

    TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: AuthService, useValue: authService },
        { provide: TaskService, useValue: taskService },
        { provide: MatDialog, useValue: dialog },
        {
          provide: ErrorPopupService,
          useValue: jasmine.createSpyObj<ErrorPopupService>('ErrorPopupService', ['showError'])
        }
      ]
    });
    TestBed.overrideProvider(MatDialog, { useValue: dialog });

    component = TestBed.createComponent(DashboardPageComponent).componentInstance;
    spyOn(component.tasksResource, 'reload');
    component.tasks.set([existingTask]);
  });

  it('creates a task from dialog values', async () => {
    dialog.open.and.returnValue({
      afterClosed: () =>
        of({
          title: 'New task',
          description: 'From dialog',
          priority: 'high',
          status: 'todo'
        })
    } as never);

    await component.openCreateDialog();

    expect(dialog.open).toHaveBeenCalledWith(TaskFormDialogComponent, {
      data: { mode: 'create' }
    });
    expect(taskService.createTask).toHaveBeenCalledWith(
      jasmine.objectContaining({
        userId: 1,
        title: 'New task',
        description: 'From dialog',
        priority: 'high',
        status: 'todo'
      })
    );
    expect(component.tasks()[0]).toEqual(jasmine.objectContaining({ id: 10, title: 'New task' }));
    expect(component.tasksResource.reload).toHaveBeenCalled();
  });

  it('updates a task from edit dialog values', async () => {
    dialog.open.and.returnValue({
      afterClosed: () => of({ title: 'Edited task', priority: 'low', status: 'done' })
    } as never);

    await component.editTask(existingTask);

    expect(dialog.open).toHaveBeenCalledWith(TaskFormDialogComponent, {
      data: { mode: 'edit', task: existingTask }
    });
    expect(taskService.updateTask).toHaveBeenCalledWith(
      1,
      jasmine.objectContaining({ title: 'Edited task', priority: 'low', status: 'done' })
    );
    expect(component.tasks()[0]).toEqual(jasmine.objectContaining({ title: 'Edited task' }));
    expect(component.tasksResource.reload).toHaveBeenCalled();
  });

  it('updates task status from a card event', () => {
    component.onStatusChanged({ taskId: 1, status: 'in-progress' });

    expect(taskService.updateTask).toHaveBeenCalledWith(
      1,
      jasmine.objectContaining({ status: 'in-progress' })
    );
    expect(component.tasks()[0].status).toBe('in-progress');
    expect(component.tasksResource.reload).toHaveBeenCalled();
  });

  it('deletes a task from the board', () => {
    component.onDelete(1);

    expect(taskService.deleteTask).toHaveBeenCalledWith(1);
    expect(component.tasks()).toEqual([]);
    expect(component.tasksResource.reload).toHaveBeenCalled();
  });

  it('logs out through AuthService', () => {
    component.logout();

    expect(authService.logout).toHaveBeenCalled();
  });
});
