import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_BASE_URL } from '../../../core/api.config';
import { Task, TaskId, TaskPriority, TaskStatus } from '../../../shared/models/task.model';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly tasksUrl = `${API_BASE_URL}/tasks`;

  getTasksForUser(userId: number): Observable<Task[]> {
    return this.http
      .get<Task[]>(this.tasksUrl, {
        params: { userId }
      })
      .pipe(
        map((tasks) => tasks.map((task) => this.normalizeTask(task)))
      );
  }

  createTask(payload: Omit<Task, 'id'>): Observable<Task> {
    return this.http
      .post<Task>(this.tasksUrl, payload)
      .pipe(map((task) => this.normalizeTask(task)));
  }

  updateTask(taskId: TaskId, updates: Partial<Task>): Observable<Task> {
    return this.http
      .patch<Task>(`${this.tasksUrl}/${taskId}`, updates)
      .pipe(map((task) => this.normalizeTask(task)));
  }

  deleteTask(taskId: TaskId): Observable<void> {
    return this.http.delete<void>(`${this.tasksUrl}/${taskId}`);
  }

  normalizeTasks(tasks: Task[]): Task[] {
    return tasks.map((task) => this.normalizeTask(task));
  }

  private normalizeTask(task: Task): Task {
    return {
      ...task,
      userId: this.normalizeUserId(task.userId),
      priority: this.normalizePriority(task.priority),
      status: this.normalizeStatus(task.status)
    };
  }

  private normalizeUserId(userId: number | string): number {
    const normalizedUserId = Number(userId);
    if (!Number.isFinite(normalizedUserId)) {
      throw new Error('מזהה המשימה אינו תקין.');
    }
    return normalizedUserId;
  }

  private normalizeStatus(status: string): TaskStatus {
    if (status === 'in-progress' || status === 'in_progress' || status === 'inprogress') {
      return 'in-progress';
    }

    if (status === 'done') {
      return 'done';
    }

    return 'todo';
  }

  private normalizePriority(priority: string): TaskPriority {
    if (priority === 'high') {
      return 'high';
    }

    if (priority === 'low') {
      return 'low';
    }

    return 'medium';
  }
}

