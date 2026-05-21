import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ErrorPopupData {
  title: string;
  message: string;
}

@Component({
  selector: 'app-error-popup',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  templateUrl: './error-popup.component.html',
  styleUrl: './error-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorPopupComponent {
  private readonly dialogRef = inject(MatDialogRef<ErrorPopupComponent>);
  readonly data = inject<ErrorPopupData>(MAT_DIALOG_DATA);

  close(): void {
    this.dialogRef.close();
  }
}
