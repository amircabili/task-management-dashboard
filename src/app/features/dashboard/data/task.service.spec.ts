import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/api.config';
import { Task } from '../../../shared/models/task.model';
import { TaskService } from './task.service';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;

  const tasksUrl = `${API_BASE_URL}/tasks`;
  const baseTask: Task = {
    id: 1,
    userId: 1,
    title: 'Write tests',
    description: 'Cover service behavior',
    priority: 'high',
    status: 'todo'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches tasks by userId', () => {
    let tasks: Task[] = [];

    service.getTasksForUser(1).subscribe((result) => {
      tasks = result;
    });

    const request = httpMock.expectOne(`${tasksUrl}?userId=1`);
    expect(request.request.method).toBe('GET');
    request.flush([baseTask]);

    expect(tasks).toEqual([baseTask]);
  });

  it('normalizes string ids from json-server responses', () => {
    let tasks: Task[] = [];

    service.getTasksForUser(1).subscribe((result) => {
      tasks = result;
    });

    const request = httpMock.expectOne(`${tasksUrl}?userId=1`);
    request.flush([
      {
        ...baseTask,
        id: '10',
        userId: '1'
      }
    ]);

    expect(tasks[0].id).toBe('10');
    expect(tasks[0].userId).toBe(1);
  });

  it('creates a task', () => {
    const payload: Omit<Task, 'id'> = {
      userId: 1,
      title: 'New task',
      description: 'Created from dialog',
      priority: 'medium',
      status: 'todo'
    };
    let createdTask: Task | undefined;

    service.createTask(payload).subscribe((task) => {
      createdTask = task;
    });

    const request = httpMock.expectOne(tasksUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ id: 2, ...payload });

    expect(createdTask).toEqual({ id: 2, ...payload });
  });

  it('updates task status', () => {
    let updatedTask: Task | undefined;

    service.updateTask(1, { status: 'done' }).subscribe((task) => {
      updatedTask = task;
    });

    const request = httpMock.expectOne(`${tasksUrl}/1`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'done' });
    request.flush({ ...baseTask, status: 'done' });

    expect(updatedTask?.status).toBe('done');
  });

  it('deletes a task', () => {
    let completed = false;

    service.deleteTask(1).subscribe(() => {
      completed = true;
    });

    const request = httpMock.expectOne(`${tasksUrl}/1`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(completed).toBeTrue();
  });
});
