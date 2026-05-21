import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ErrorPopupComponent } from '../../shared/components/error-popup/error-popup.component';

@Injectable({
  providedIn: 'root'
})
export class ErrorPopupService {
  private readonly dialog = inject(MatDialog);

  showError(error: unknown, fallbackMessage: string): void {
    const technicalMessage = this.extractMessage(error);
    const composedMessage = technicalMessage
      ? `${fallbackMessage}\n\n${technicalMessage}`
      : fallbackMessage;

    this.dialog.open(ErrorPopupComponent, {
      data: {
        title: 'אירעה שגיאה',
        message: composedMessage
      },
      width: '460px'
    });
  }

  private extractMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return `Http failure response (0 Unknown Error): בדקו שהשרת פעיל ונגיש.\n${error.message}`;
      }
      if (typeof error.error === 'string' && error.error.trim()) {
        return `${error.error}\n${error.message}`;
      }
      return error.message;
    }

    if (error instanceof Error) {
      return error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    return '';
  }
}
