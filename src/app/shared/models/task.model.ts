export interface Task {
  id: TaskId;
  userId: number;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type TaskId = number | string;

export type TaskStatus = 'todo' | 'in-progress' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'לביצוע',
  'in-progress': 'בתהליך',
  done: 'הושלם'
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'נמוכה',
  medium: 'בינונית',
  high: 'גבוהה'
};
