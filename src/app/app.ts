import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactForm } from './features/contact/feature';

@Component({
  selector: 'app-root',
  imports: [ContactForm],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
